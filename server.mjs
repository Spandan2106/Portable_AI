import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3000;
const HOST = "0.0.0.0";

const FRONTEND_DIR = path.join(__dirname, "frontend");
const STUDY_DIR = path.join(__dirname, "study_materials");
const CHATS_DIR = path.join(__dirname, "data", "chats");
const MODELS_DIR = path.join(__dirname, "models");
const VECTOR_DIR = path.join(__dirname, "vector_store");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

const SUPPORTED_EXTENSIONS = new Set([".pdf", ".txt", ".md"]);
const ZERO_HALLUCINATION_FALLBACK =
  "I cannot find the answer to this in your uploaded books/PDFs. Please upload the relevant chapter or check another document.";

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "are", "was", "were",
  "have", "has", "had", "not", "but", "what", "when", "where", "which", "who",
  "why", "how", "can", "could", "should", "would", "about", "into", "your",
  "their", "there", "been", "being", "will", "just", "than", "then", "also",
  "its", "our", "you", "they", "them", "these", "those", "all", "any", "each",
]);

// --- Load real read-only repository data ---
function readJsonSafe(filePath, fallback) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

const diskManifest = readJsonSafe(path.join(VECTOR_DIR, "manifest.json"), {});
const diskChunks = readJsonSafe(path.join(VECTOR_DIR, "chunks.json"), []);

// In-memory state overlay so preview interactions work without mutating repo files
const extraDocs = new Map(); // filename -> { size_bytes, extension, pages, chunks, indexed_at, indexed }
const deletedDocs = new Set();
const extraChunks = [];

const chatsStore = new Map();
const deletedChats = new Set();

function loadDiskChats() {
  if (!fs.existsSync(CHATS_DIR)) return;
  for (const name of fs.readdirSync(CHATS_DIR)) {
    if (!name.endsWith(".json")) continue;
    const data = readJsonSafe(path.join(CHATS_DIR, name), null);
    if (data && data.chat_id) {
      chatsStore.set(data.chat_id, data);
    }
  }
}
loadDiskChats();

// --- Hardware & Model Catalog (real host metrics via Node `os`) ---
function getHardwareProfile() {
  const cpus = os.cpus() || [];
  const totalGb = Number((os.totalmem() / 1024 ** 3).toFixed(2));
  const availGb = Number((os.freemem() / 1024 ** 3).toFixed(2));
  const arch = os.arch();
  const sys = os.platform();
  const osName = sys === "darwin" ? "macOS" : sys === "win32" ? "Windows" : "Linux";
  const platformTag =
    sys === "darwin"
      ? arch === "arm64" ? "macos-arm64" : "macos-x64"
      : sys === "win32"
        ? arch === "arm64" ? "win-arm64" : "win-x64"
        : arch === "arm64" ? "linux-arm64" : "linux-x64";

  const tier = totalGb >= 20 ? "high" : totalGb >= 8 ? "mid" : "low";
  return {
    os_name: osName,
    arch,
    platform_tag: platformTag,
    cpu_model: cpus[0]?.model?.trim() || "CPU",
    physical_cores: Math.max(1, Math.floor(cpus.length / 2) || 1),
    logical_cores: Math.max(1, cpus.length),
    avx2: arch === "x64",
    avx512: false,
    fma: arch === "x64",
    neon: arch === "arm64",
    ram_total_gb: totalGb,
    ram_available_gb: availGb,
    gpus: [],
    primary_backend: "cpu",
    effective_vram_gb: 0,
    tier,
    tier_reason: `Preview mode detected ${totalGb} GB RAM (${tier.toUpperCase()} tier). Running Node.js preview server; Python FastAPI backend is preserved untouched.`,
  };
}

function getModelCatalog(hw) {
  const manifest = readJsonSafe(path.join(MODELS_DIR, "models_manifest.json"), {});
  const rec = manifest.recommended_models || {};
  const list = [];

  for (const tierName of ["low", "mid", "high"]) {
    for (const m of rec[tierName] || []) {
      const fits = hw.ram_total_gb >= (m.min_ram_gb || 2);
      list.push({
        filename: m.name,
        path: `models/${m.name}`,
        size_gb: m.approx_size_gb || 1.0,
        tier: tierName,
        display_name: m.name.replace(/\.gguf$/i, ""),
        description: `${m.notes || "Local quantized model"} (manifest entry; add .gguf file for live inference)`,
        estimated_ram_gb: Number(((m.approx_size_gb || 1) * 1.25).toFixed(2)),
        recommended_ctx: tierName === "low" ? 4096 : tierName === "mid" ? 8192 : 16384,
        recommended_gpu_layers: 0,
        fits_hardware: fits,
        is_recommended: tierName === hw.tier && list.filter((x) => x.tier === hw.tier).length === 0,
      });
    }
  }
  return list;
}

let activeModelFilename = null;
function getActiveModel(hw, models) {
  if (activeModelFilename) {
    const found = models.find((m) => m.filename === activeModelFilename);
    if (found) return found;
  }
  const recommended = models.find((m) => m.is_recommended) || models[0] || null;
  if (recommended) activeModelFilename = recommended.filename;
  return recommended;
}

function getHardwareStatus() {
  const hw = getHardwareProfile();
  const models = getModelCatalog(hw);
  const active = getActiveModel(hw, models);
  return {
    running: false,
    binary_found: false,
    binary_path: null,
    llm_url: "http://127.0.0.1:8080",
    active_model: active,
    last_error:
      "Frontend preview active (Node.js). Start the preserved Python FastAPI backend with a local llama-server binary and .gguf model for full offline LLM inference.",
    last_command: null,
    hardware: hw,
    available_models: models,
  };
}

// --- Documents & Simple Offline Keyword Retrieval ---
function getAllDocuments() {
  const docs = new Map();
  if (fs.existsSync(STUDY_DIR)) {
    for (const name of fs.readdirSync(STUDY_DIR).sort()) {
      const ext = path.extname(name).toLowerCase();
      if (!SUPPORTED_EXTENSIONS.has(ext) || deletedDocs.has(name)) continue;
      const stat = fs.statSync(path.join(STUDY_DIR, name));
      if (!stat.isFile()) continue;
      const meta = diskManifest[name];
      docs.set(name, {
        filename: name,
        size_bytes: stat.size,
        extension: ext,
        indexed: Boolean(meta),
        pages: meta?.pages || 0,
        chunks: meta?.chunks || 0,
        indexed_at: meta?.indexed_at || null,
      });
    }
  }
  for (const [name, doc] of extraDocs.entries()) {
    if (!deletedDocs.has(name)) {
      docs.set(name, doc);
    }
  }
  return Array.from(docs.values()).sort((a, b) => a.filename.localeCompare(b.filename));
}

function getAllChunks() {
  return [...diskChunks, ...extraChunks].filter((c) => !deletedDocs.has(c.source));
}

function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

function retrieveChunks(query, topK = 6, selectedSources = null) {
  const sourceSet =
    Array.isArray(selectedSources) && selectedSources.length ? new Set(selectedSources) : null;
  const qTokens = tokenize(query);
  if (!qTokens.length) return [];

  const candidates = getAllChunks().filter((c) => !sourceSet || sourceSet.has(c.source));
  const scored = [];

  for (const c of candidates) {
    const textLower = String(c.text || "").toLowerCase();
    let hits = 0;
    for (const tok of qTokens) {
      if (textLower.includes(tok)) hits++;
    }
    if (hits > 0) {
      const score = Number((hits / qTokens.length).toFixed(4));
      scored.push({ chunk: c, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK).map((item, idx) => {
    const snippet = String(item.chunk.text || "").trim().replace(/\s+/g, " ");
    return {
      rank: idx + 1,
      chunk_id: item.chunk.chunk_id,
      source: item.chunk.source,
      chapter: item.chunk.chapter || "",
      page: item.chunk.page || 1,
      score: item.score,
      dense_score: 0,
      bm25_score: item.score,
      snippet: snippet.length > 260 ? snippet.slice(0, 257).trimEnd() + "..." : snippet,
      full_text: item.chunk.text || "",
    };
  });
}

// --- HTTP Helpers ---
function sendJson(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(data));
}

function readBody(req, maxBytes = 12 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function parseMultipartFile(buffer, contentType) {
  const match = /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(contentType || "");
  if (!match) return null;
  const boundary = "--" + (match[1] || match[2]);
  const raw = buffer.toString("latin1");
  const parts = raw.split(boundary);

  for (const part of parts) {
    const headerEnd = part.indexOf("\r\n\r\n");
    if (headerEnd === -1) continue;
    const header = part.slice(0, headerEnd);
    const fnMatch = /filename="([^"]+)"/i.exec(header);
    if (!fnMatch) continue;
    const filename = path.basename(fnMatch[1]);
    let content = part.slice(headerEnd + 4);
    if (content.endsWith("\r\n")) content = content.slice(0, -2);
    return { filename, buffer: Buffer.from(content, "latin1") };
  }
  return null;
}

function sendSse(res, event, payload) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
}

function serveStaticFile(res, filePath) {
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(path.resolve(FRONTEND_DIR))) {
    sendJson(res, 403, { detail: "Forbidden" });
    return;
  }
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
    sendJson(res, 404, { detail: "Not found" });
    return;
  }
  const ext = path.extname(resolved).toLowerCase();
  res.writeHead(200, {
    "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
    "Cache-Control": "no-store",
  });
  fs.createReadStream(resolved).pipe(res);
}

// --- Server ---
const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    const pathname = decodeURIComponent(reqUrl.pathname);
    const method = req.method || "GET";

    // Frontend index & static assets (matches FastAPI mount at /static)
    if (method === "GET" && (pathname === "/" || pathname === "/index.html")) {
      serveStaticFile(res, path.join(FRONTEND_DIR, "index.html"));
      return;
    }
    if (method === "GET" && pathname.startsWith("/static/")) {
      const rel = pathname.slice("/static/".length);
      serveStaticFile(res, path.join(FRONTEND_DIR, rel));
      return;
    }

    // API routes matching backend/main.py
    if (method === "GET" && pathname === "/api/health") {
      const status = getHardwareStatus();
      sendJson(res, 200, {
        status: "ok",
        usb_root: __dirname,
        llm_running: status.running,
        active_model: status.active_model,
        last_error: status.last_error,
        indexed_documents: getAllDocuments().length,
        indexed_chunks: getAllChunks().length,
        vector_backend: "preview-bm25",
        embed_backend: "offline-preview",
      });
      return;
    }

    if (method === "GET" && pathname === "/api/hardware") {
      sendJson(res, 200, getHardwareStatus());
      return;
    }

    if (method === "GET" && pathname === "/api/models") {
      const hw = getHardwareProfile();
      const models = getModelCatalog(hw);
      const active = getActiveModel(hw, models);
      sendJson(res, 200, {
        active_model: active,
        running: false,
        last_error: null,
        hardware_tier: hw.tier,
        models,
      });
      return;
    }

    if (method === "POST" && pathname === "/api/models/switch") {
      const body = JSON.parse((await readBody(req)).toString("utf8") || "{}");
      const hw = getHardwareProfile();
      const models = getModelCatalog(hw);
      const target = models.find((m) => m.filename === body.filename);
      if (!target) {
        sendJson(res, 404, { detail: `Model '${body.filename}' not found in manifest.` });
        return;
      }
      activeModelFilename = target.filename;
      sendJson(res, 200, { started: true, active_model: target });
      return;
    }

    if (method === "GET" && pathname === "/api/documents") {
      sendJson(res, 200, {
        study_dir: STUDY_DIR,
        documents: getAllDocuments(),
        total_chunks: getAllChunks().length,
        vector_backend: "faiss",
        embed_backend: "bge-small-en-v1.5",
      });
      return;
    }

    if (method === "POST" && pathname === "/api/documents/upload") {
      const raw = await readBody(req);
      const parsed = parseMultipartFile(raw, req.headers["content-type"]);
      if (!parsed || !parsed.filename) {
        sendJson(res, 400, { detail: "Missing uploaded file" });
        return;
      }
      const ext = path.extname(parsed.filename).toLowerCase();
      if (!SUPPORTED_EXTENSIONS.has(ext)) {
        sendJson(res, 400, {
          detail: `Unsupported file type '${ext}'. Allowed: .pdf, .txt, .md`,
        });
        return;
      }
      deletedDocs.delete(parsed.filename);
      let chunkCount = 1;
      if (ext === ".txt" || ext === ".md") {
        const text = parsed.buffer.toString("utf8");
        const paragraphs = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
        const usable = paragraphs.length ? paragraphs : [text.trim() || "(Empty document)"];
        chunkCount = usable.length;
        usable.slice(0, 50).forEach((p, idx) => {
          extraChunks.push({
            chunk_id: crypto.randomBytes(8).toString("hex"),
            source: parsed.filename,
            chapter: "Uploaded note",
            page: Math.floor(idx / 3) + 1,
            chunk_index: idx,
            text: p,
          });
        });
      }
      extraDocs.set(parsed.filename, {
        filename: parsed.filename,
        size_bytes: parsed.buffer.length,
        extension: ext,
        indexed: true,
        pages: Math.max(1, Math.ceil(chunkCount / 3)),
        chunks: chunkCount,
        indexed_at: Math.floor(Date.now() / 1000),
      });
      sendJson(res, 200, {
        uploaded: parsed.filename,
        sync: { added: 1, removed: 0, preview: true },
        documents: getAllDocuments(),
      });
      return;
    }

    if (method === "POST" && pathname === "/api/documents/reindex") {
      sendJson(res, 200, {
        sync: { added: 0, removed: 0, preview: true },
        documents: getAllDocuments(),
      });
      return;
    }

    if (method === "DELETE" && pathname.startsWith("/api/documents/")) {
      const filename = path.basename(pathname.slice("/api/documents/".length));
      const existing = getAllDocuments().find((d) => d.filename === filename);
      if (!existing) {
        sendJson(res, 404, { detail: `Document '${filename}' not found` });
        return;
      }
      deletedDocs.add(filename);
      extraDocs.delete(filename);
      sendJson(res, 200, { deleted: filename, documents: getAllDocuments() });
      return;
    }

    if (method === "GET" && pathname === "/api/chats") {
      const items = [];
      for (const [id, data] of chatsStore.entries()) {
        if (deletedChats.has(id)) continue;
        items.push({
          chat_id: data.chat_id || id,
          title: data.title || "Audit & Query",
          updated_at: data.updated_at || 0,
          message_count: Array.isArray(data.messages) ? data.messages.length : 0,
        });
      }
      items.sort((a, b) => b.updated_at - a.updated_at);
      sendJson(res, 200, { chats: items });
      return;
    }

    if (method === "GET" && pathname.startsWith("/api/chats/")) {
      const id = pathname.slice("/api/chats/".length).replace(/[^a-zA-Z0-9_\-]/g, "");
      if (!chatsStore.has(id) || deletedChats.has(id)) {
        sendJson(res, 404, { detail: "Chat session not found" });
        return;
      }
      sendJson(res, 200, chatsStore.get(id));
      return;
    }

    if (method === "DELETE" && pathname.startsWith("/api/chats/")) {
      const id = pathname.slice("/api/chats/".length).replace(/[^a-zA-Z0-9_\-]/g, "");
      deletedChats.add(id);
      chatsStore.delete(id);
      sendJson(res, 200, { deleted: id });
      return;
    }

    if (method === "POST" && pathname === "/api/chat") {
      const reqBody = JSON.parse((await readBody(req)).toString("utf8") || "{}");
      const query = String(reqBody.query || "").trim();
      if (!query) {
        sendJson(res, 400, { detail: "Query is required" });
        return;
      }

      const chatId = reqBody.chat_id || crypto.randomBytes(6).toString("hex");
      const studyMode = reqBody.study_mode !== false;
      const now = Math.floor(Date.now() / 1000);
      const chatData = chatsStore.get(chatId) || {
        chat_id: chatId,
        title: query.slice(0, 52) + (query.length > 52 ? "..." : ""),
        created_at: now,
        updated_at: now,
        messages: [],
      };

      const retrieved = retrieveChunks(query, reqBody.top_k || 6, reqBody.selected_sources || null);
      const citations = retrieved.map(({ full_text, ...rest }) => rest);

      res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      });

      sendSse(res, "meta", {
        chat_id: chatId,
        study_mode: studyMode,
        has_evidence: retrieved.length > 0,
        citations,
      });

      let reply;
      if (studyMode && (!getAllChunks().length || retrieved.length === 0)) {
        reply = ZERO_HALLUCINATION_FALLBACK;
      } else if (retrieved.length > 0) {
        const bullets = retrieved
          .slice(0, 3)
          .map((r) => `- ${r.snippet} [${r.source}, Page ${r.page}]`)
          .join("\n");
        reply =
          `<think>Matched ${retrieved.length} indexed excerpt(s) from the local knowledge base. Formatting citation-backed preview response.</think>\n` +
          `## Matching document excerpts\n\n` +
          `${bullets}\n\n` +
          `> **Preview mode:** This response is retrieved directly from your repository's indexed chunks (\`vector_store/chunks.json\`). Launch the preserved Python FastAPI backend with \`llama-server\` and a local \`.gguf\` model for full generative reasoning.`;
      } else {
        reply =
          `This workspace is currently running in the Node.js preview runtime without a local \`llama-server\` GGUF model attached. ` +
          `No indexed document excerpts matched your query. Upload a \`.txt\`/\`.md\` note or ask about your indexed PDF (for example, *vending machine*) to test retrieval and page citations.`;
      }

      const pieces = reply.match(/.{1,18}/gs) || [reply];
      for (const piece of pieces) {
        sendSse(res, "token", { text: piece });
        await new Promise((r) => setTimeout(r, 12));
      }

      chatData.updated_at = Math.floor(Date.now() / 1000);
      chatData.messages.push({ role: "user", content: query });
      chatData.messages.push({ role: "assistant", content: reply, citations });
      chatsStore.set(chatId, chatData);
      deletedChats.delete(chatId);

      sendSse(res, "done", { chat_id: chatId, grounded: studyMode });
      res.end();
      return;
    }

    sendJson(res, 404, { detail: `Not found: ${pathname}` });
  } catch (err) {
    console.error("[Pocket AI preview]", err);
    if (!res.headersSent) {
      sendJson(res, 500, { detail: err.message || "Internal server error" });
    } else {
      res.end();
    }
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Pocket AI preview server listening at http://${HOST}:${PORT}`);
});
