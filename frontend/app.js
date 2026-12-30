(() => {
  "use strict";

  const STORAGE_KEYS = {
    theme: "pocketai_theme",
    profile: "pocketai_profile",
    sidebarCollapsed: "pocketai_sidebar_collapsed",
  };

  function safeStorageGet(key, fallback = null) {
    try {
      const val = localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch {
      return fallback;
    }
  }

  function safeStorageSet(key, val) {
    try {
      localStorage.setItem(key, val);
    } catch {
      // Ignore storage errors (private mode / restricted context)
    }
  }

  const state = {
    chatId: null,
    studyMode: true,
    workspaceProfile: safeStorageGet(STORAGE_KEYS.profile, "enterprise") === "academic" ? "academic" : "enterprise",
    selectedSources: new Set(),
    streaming: false,
    hardwareData: null,
    modelData: null,
    documentsData: { documents: [], total_chunks: 0, vector_backend: "", embed_backend: "" },
    allChats: [],
    chatSearch: "",
    kbSearch: "",
    switchingModel: false,
    bannerDismissedFor: null,
  };

  const els = {
    appShell: document.getElementById("appShell"),
    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebarBackdrop"),
    collapseSidebarBtn: document.getElementById("collapseSidebarBtn"),
    openSidebarBtn: document.getElementById("openSidebarBtn"),
    brandLink: document.getElementById("brandLink"),

    newChatBtn: document.getElementById("newChatBtn"),
    newChatLabel: document.getElementById("newChatLabel"),
    chatSearchInput: document.getElementById("chatSearchInput"),
    clearSearchBtn: document.getElementById("clearSearchBtn"),
    savedSessionsLabel: document.getElementById("savedSessionsLabel"),
    chatCountBadge: document.getElementById("chatCountBadge"),
    chatList: document.getElementById("chatList"),

    kbAccordionBtn: document.getElementById("kbAccordionBtn"),
    kbPanelBody: document.getElementById("kbPanelBody"),
    materialsSectionLabel: document.getElementById("materialsSectionLabel"),
    docCountBadge: document.getElementById("docCountBadge"),
    reindexBtn: document.getElementById("reindexBtn"),
    openKbModalBtn: document.getElementById("openKbModalBtn"),
    dropZone: document.getElementById("dropZone"),
    fileUploadInput: document.getElementById("fileUploadInput"),
    indexStats: document.getElementById("indexStats"),
    docList: document.getElementById("docList"),

    openSettingsBtn: document.getElementById("openSettingsBtn"),
    topSettingsBtn: document.getElementById("topSettingsBtn"),

    mainArea: document.getElementById("mainArea"),
    modelDropdown: document.getElementById("modelDropdown"),
    modelDropdownBtn: document.getElementById("modelDropdownBtn"),
    modelDropdownMenu: document.getElementById("modelDropdownMenu"),
    activeModelName: document.getElementById("activeModelName"),
    activeModelMeta: document.getElementById("activeModelMeta"),
    modelSelect: document.getElementById("modelSelect"),

    profilePills: document.querySelectorAll(".profile-pill"),
    profilePillsModal: document.querySelectorAll(".profile-pill-modal"),
    studyModeToggle: document.getElementById("studyModeToggle"),
    studyModeLabel: document.getElementById("studyModeLabel"),

    hwBadge: document.getElementById("hwBadge"),
    llmDot: document.getElementById("llmDot"),
    hwSummary: document.getElementById("hwSummary"),
    hwDrawer: document.getElementById("hwDrawer"),
    hwRuntimeSubtitle: document.getElementById("hwRuntimeSubtitle"),
    refreshHwBtn: document.getElementById("refreshHwBtn"),
    closeHwDrawer: document.getElementById("closeHwDrawer"),
    hwDetailsGrid: document.getElementById("hwDetailsGrid"),
    openDiagnosticsTabBtn: document.getElementById("openDiagnosticsTabBtn"),

    themeToggle: document.getElementById("themeToggle"),
    themeLightBtn: document.getElementById("themeLightBtn"),
    themeDarkBtn: document.getElementById("themeDarkBtn"),

    statusBanner: document.getElementById("statusBanner"),
    statusBannerText: document.getElementById("statusBannerText"),
    dismissBannerBtn: document.getElementById("dismissBannerBtn"),

    messagesContainer: document.getElementById("messagesContainer"),
    emptyState: document.getElementById("emptyState"),
    heroSubtitle: document.getElementById("heroSubtitle"),
    scrollBottomBtn: document.getElementById("scrollBottomBtn"),

    scopeBar: document.getElementById("scopeBar"),
    chatForm: document.getElementById("chatForm"),
    queryInput: document.getElementById("queryInput"),
    composerAttachBtn: document.getElementById("composerAttachBtn"),
    composerModeShortcut: document.getElementById("composerModeShortcut"),
    composerModeLabel: document.getElementById("composerModeLabel"),
    composerSourceHint: document.getElementById("composerSourceHint"),
    sendBtn: document.getElementById("sendBtn"),
    starterGrid: document.getElementById("starterGrid"),

    settingsModal: document.getElementById("settingsModal"),
    closeSettingsBtn: document.getElementById("closeSettingsBtn"),
    modalTabs: document.querySelectorAll(".modal-tab"),
    tabPanels: document.querySelectorAll(".tab-panel"),
    settingsModeDesc: document.getElementById("settingsModeDesc"),
    settingsStrictToggle: document.getElementById("settingsStrictToggle"),
    settingsModelList: document.getElementById("settingsModelList"),

    kbModalStats: document.getElementById("kbModalStats"),
    kbModalSyncBtn: document.getElementById("kbModalSyncBtn"),
    kbModalForceReindexBtn: document.getElementById("kbModalForceReindexBtn"),
    kbSearchInput: document.getElementById("kbSearchInput"),
    kbSelectAllBtn: document.getElementById("kbSelectAllBtn"),
    kbClearSourcesBtn: document.getElementById("kbClearSourcesBtn"),
    kbModalDocList: document.getElementById("kbModalDocList"),

    diagRefreshBtn: document.getElementById("diagRefreshBtn"),
    diagDetailsGrid: document.getElementById("diagDetailsGrid"),
    diagCommandWrap: document.getElementById("diagCommandWrap"),
    diagCommandText: document.getElementById("diagCommandText"),

    confirmModal: document.getElementById("confirmModal"),
    confirmTitle: document.getElementById("confirmTitle"),
    confirmMessage: document.getElementById("confirmMessage"),
    confirmCancelBtn: document.getElementById("confirmCancelBtn"),
    confirmOkBtn: document.getElementById("confirmOkBtn"),

    toastContainer: document.getElementById("toastContainer"),
  };

  // Inline SVG icons
  const ICONS = {
    check: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
    copy: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>',
    close: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    file: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
    alert: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
  };

  const workspaceProfiles = {
    academic: {
      strictLabel: "Strict study",
      newChatLabel: "New study session",
      materialsLabel: "Study materials",
      savedLabel: "Study sessions",
      heroSubtitle: "Academic workspace · Answers in Strict mode cite exact pages from your uploaded textbooks and notes.",
      strictDesc: "Answers stay grounded in your uploaded textbooks and notes with exact page citations, and refuse to guess.",
      generalDesc: "General mode allows broader explanations alongside any relevant excerpts from your study materials.",
      evidenceLabel: "Retrieved study evidence",
      savedTitle: "Study Session",
      placeholder: "Ask a question about your notes, readings, or concepts...",
      starters: [
        [
          "Summarize key concepts",
          "Structured overview with page references",
          "Summarize the key concepts from my uploaded materials with exact page numbers.",
        ],
        [
          "Exam practice quiz",
          "Citation-backed review questions",
          "Create 5 exam-style practice questions based strictly on my study materials, and cite where each answer appears.",
        ],
        [
          "Core definitions",
          "Build a glossary from lecture notes",
          "List and define the core terminology found in my lecture notes with page references.",
        ],
      ],
    },
    enterprise: {
      strictLabel: "Strict compliance",
      newChatLabel: "New query",
      materialsLabel: "Knowledge base",
      savedLabel: "Recent",
      heroSubtitle: "Professional workspace · Grounded answers for SOPs, manuals, and confidential files with page citations.",
      strictDesc: "Answers are strictly grounded in your uploaded documents with page citations and refuse to speculate.",
      generalDesc: "General mode enables broader assistance while still referencing relevant excerpts from your documents.",
      evidenceLabel: "Retrieved compliance evidence",
      savedTitle: "Audit & Query",
      placeholder: "Ask about SOPs, manuals, compliance, or field procedures...",
      starters: [
        [
          "Summarize SOP & actions",
          "Extract procedures with page citations",
          "Summarize the relevant SOP and extract the key action items from my uploaded documents, with page-level citations.",
        ],
        [
          "Compliance check",
          "Identify rules, limits & key clauses",
          "Review the uploaded documents and identify compliance requirements, limits, and critical clauses with exact page citations.",
        ],
        [
          "Troubleshooting guide",
          "Step-by-step manual diagnostics",
          "Create a step-by-step field troubleshooting guide based strictly on the uploaded manuals, with citations for every procedure.",
        ],
      ],
    },
  };

  /* ========================================================================
     Utilities
     ======================================================================== */

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(message, type = "info", duration = 3600) {
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    els.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 0.2s ease";
      setTimeout(() => toast.remove(), 220);
    }, duration);
  }

  function confirmDialog({ title = "Confirm action", message = "", confirmLabel = "Delete" }) {
    return new Promise((resolve) => {
      els.confirmTitle.textContent = title;
      els.confirmMessage.textContent = message;
      els.confirmOkBtn.textContent = confirmLabel;
      els.confirmModal.classList.remove("hidden");
      els.confirmCancelBtn.focus();

      const cleanup = (result) => {
        els.confirmModal.classList.add("hidden");
        els.confirmOkBtn.removeEventListener("click", onOk);
        els.confirmCancelBtn.removeEventListener("click", onCancel);
        els.confirmModal.removeEventListener("click", onBackdrop);
        document.removeEventListener("keydown", onKey);
        resolve(result);
      };

      const onOk = () => cleanup(true);
      const onCancel = () => cleanup(false);
      const onBackdrop = (e) => {
        if (e.target === els.confirmModal) cleanup(false);
      };
      const onKey = (e) => {
        if (e.key === "Escape") cleanup(false);
      };

      els.confirmOkBtn.addEventListener("click", onOk);
      els.confirmCancelBtn.addEventListener("click", onCancel);
      els.confirmModal.addEventListener("click", onBackdrop);
      document.addEventListener("keydown", onKey);
    });
  }

  async function copyToClipboard(text, buttonEl, labelWhenCopied = "Copied") {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    if (buttonEl) {
      const original = buttonEl.innerHTML;
      buttonEl.innerHTML = `${ICONS.check}<span>${escapeHtml(labelWhenCopied)}</span>`;
      setTimeout(() => {
        buttonEl.innerHTML = original;
      }, 1500);
    }
  }

  async function fetchJson(url, options = {}) {
    const res = await fetch(url, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `Request failed (${res.status})`);
    }
    return data;
  }

  function formatSize(bytes) {
    if (!bytes || bytes < 1024) return `${bytes || 0} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function formatRelativeDate(unixSec) {
    if (!unixSec) return "";
    const date = new Date(unixSec * 1000);
    return date.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function getDateGroupLabel(unixSec) {
    if (!unixSec) return "Earlier";
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() / 1000;
    const yesterdayStart = todayStart - 86400;
    const weekStart = todayStart - 7 * 86400;
    if (unixSec >= todayStart) return "Today";
    if (unixSec >= yesterdayStart) return "Yesterday";
    if (unixSec >= weekStart) return "Previous 7 days";
    return "Earlier";
  }

  /* ========================================================================
     Offline Syntax Highlighting & Markdown Renderer (Zero External Deps)
     ======================================================================== */

  const CODE_KEYWORDS = new Set([
    "const", "let", "var", "function", "return", "if", "else", "for", "while", "do",
    "switch", "case", "break", "continue", "class", "extends", "new", "try", "catch",
    "finally", "throw", "async", "await", "import", "export", "from", "default",
    "true", "false", "null", "undefined", "def", "elif", "lambda", "with", "as",
    "pass", "yield", "and", "or", "not", "in", "is", "None", "True", "False",
    "self", "SELECT", "FROM", "WHERE", "INSERT", "UPDATE", "DELETE", "CREATE",
    "TABLE", "JOIN", "ORDER", "GROUP", "BY", "LIMIT", "AS", "AND", "OR", "NOT",
    "fn", "pub", "mut", "struct", "enum", "impl", "match", "use", "mod", "func",
    "package", "type", "interface", "int", "float", "str", "bool", "void", "echo",
  ]);

  function highlightCode(escapedCode, lang) {
    const l = (lang || "").toLowerCase();
    if (!escapedCode) return "";

    // Tokenize safely on already-HTML-escaped string
    const pattern = new RegExp(
      [
        `(\\/\\/[^\\n]*)`,                         // line comment //
        `(#[^\\n]*)`,                              // hash comment (py/sh)
        `(\\/\\*[\\s\\S]*?\\*\\/)`,                // block comment /* */
        `(&quot;(?:\\\\.|[^&]|&(?!quot;))*?&quot;)`, // double-quoted string
        `(&#39;(?:\\\\.|[^&]|&(?!#39;))*?&#39;)`,    // single-quoted string
        `(&[a-zA-Z0-9#]+;)`,                       // HTML entity passthrough
        `(\\b\\d+(?:\\.\\d+)?\\b)`,                // numbers
        `(\\b[A-Za-z_][A-Za-z0-9_]*\\b)(?=\\s*\\()`, // function call
        `(\\b[A-Za-z_][A-Za-z0-9_]*\\b)`,          // identifiers / keywords
      ].join("|"),
      "g"
    );

    const allowHashComment = ["py", "python", "sh", "bash", "shell", "zsh", "yaml", "yml", "toml", "r", "ruby", ""].includes(l);

    return escapedCode.replace(pattern, (match, slComment, hashComment, blkComment, dStr, sStr, entity, num, fnCall, ident) => {
      if (entity) return match;
      if (slComment || blkComment) return `<span class="tok-comment">${match}</span>`;
      if (hashComment && allowHashComment) return `<span class="tok-comment">${match}</span>`;
      if (dStr || sStr) return `<span class="tok-string">${match}</span>`;
      if (num) return `<span class="tok-number">${match}</span>`;
      if (fnCall) {
        return CODE_KEYWORDS.has(fnCall)
          ? `<span class="tok-keyword">${match}</span>`
          : `<span class="tok-fn">${match}</span>`;
      }
      if (ident && CODE_KEYWORDS.has(ident)) {
        return `<span class="tok-keyword">${match}</span>`;
      }
      return match;
    });
  }

  function formatInlineMarkdown(escapedText, codePlaceholders) {
    let html = escapedText;

    // Protect inline code spans
    html = html.replace(/`([^`\n]+)`/g, (_, code) => {
      const idx = codePlaceholders.length;
      codePlaceholders.push(`<code>${code}</code>`);
      return `\u0000CODE${idx}\u0000`;
    });

    // Markdown links [text](url) — safe schemes only
    html = html.replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (m, label, url) => {
      if (/^(https?:\/\/|mailto:)/i.test(url)) {
        return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
      }
      return m;
    });

    // Inline page citations [Book.pdf, Page 12], [Book.pdf, p. 12], or [EXCERPT ... | Page: 12]
    html = html.replace(
      /\[([^\]\n]+?(?:,|\|)\s*(?:p\.|page:?)\s*(\d+)[^\]\n]*)\]/gi,
      '<button type="button" class="cite-badge" data-cite-page="$2" title="Jump to cited excerpt">$1</button>'
    );

    // Bold, italic, strikethrough
    html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/__([^_]+)__/g, "<strong>$1</strong>");
    html = html.replace(/~~([^~]+)~~/g, "<del>$1</del>");
    html = html.replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "<em>$1</em>");

    // Restore inline code
    html = html.replace(/\u0000CODE(\d+)\u0000/g, (_, i) => codePlaceholders[Number(i)]);
    return html;
  }

  function parseTable(lines) {
    const splitRow = (line) =>
      line
        .trim()
        .replace(/^\|/, "")
        .replace(/\|$/, "")
        .split("|")
        .map((c) => c.trim());

    const headers = splitRow(lines[0]);
    const bodyRows = lines.slice(2).map(splitRow);
    const codePH = [];

    const thead = `<thead><tr>${headers
      .map((h) => `<th>${formatInlineMarkdown(escapeHtml(h), codePH)}</th>`)
      .join("")}</tr></thead>`;
    const tbody = `<tbody>${bodyRows
      .map(
        (row) =>
          `<tr>${row
            .map((cell) => `<td>${formatInlineMarkdown(escapeHtml(cell), codePH)}</td>`)
            .join("")}</tr>`
      )
      .join("")}</tbody>`;
    return `<div class="table-wrap"><table>${thead}${tbody}</table></div>`;
  }

  function renderMarkdown(text) {
    if (!text) return "";

    // Extract complete or streaming <think>...</think> blocks
    let thinkHtml = "";
    let bodyText = String(text);

    const closedThink = bodyText.match(/<think>([\s\S]*?)<\/think>/i);
    if (closedThink) {
      const thought = escapeHtml(closedThink[1].trim());
      thinkHtml = `<details class="think-box"><summary>Model reasoning</summary><div class="think-body">${thought}</div></details>`;
      bodyText = bodyText.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
    } else if (/<think>/i.test(bodyText)) {
      const idx = bodyText.search(/<think>/i);
      const partial = escapeHtml(bodyText.slice(idx + 7).trim());
      thinkHtml = `<details class="think-box" open><summary>Reasoning...</summary><div class="think-body">${partial}</div></details>`;
      bodyText = bodyText.slice(0, idx).trim();
    }

    // Extract fenced code blocks before line-by-line parsing
    const codeBlocks = [];
    bodyText = bodyText.replace(/```([A-Za-z0-9_+-]*)[ \t]*\r?\n([\s\S]*?)(?:```|$)/g, (_, lang, code) => {
      const idx = codeBlocks.length;
      const cleanLang = (lang || "code").toLowerCase();
      const rawCode = code.replace(/\n$/, "");
      const escaped = escapeHtml(rawCode);
      const highlighted = highlightCode(escaped, cleanLang);
      codeBlocks.push(
        `<div class="code-block" data-code-raw="${escapeHtml(rawCode)}">` +
          `<div class="code-block-header">` +
            `<span class="code-lang">${escapeHtml(cleanLang)}</span>` +
            `<button type="button" class="code-copy-btn">${ICONS.copy}<span>Copy</span></button>` +
          `</div>` +
          `<pre><code>${highlighted}</code></pre>` +
        `</div>`
      );
      return `\n\u0000BLOCK${idx}\u0000\n`;
    });

    const lines = bodyText.split(/\r?\n/);
    const out = [];
    let i = 0;

    while (i < lines.length) {
      const rawLine = lines[i];
      const trimmed = rawLine.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      // Fenced code placeholder
      const blkMatch = trimmed.match(/^\u0000BLOCK(\d+)\u0000$/);
      if (blkMatch) {
        out.push(codeBlocks[Number(blkMatch[1])]);
        i++;
        continue;
      }

      // Horizontal rule
      if (/^(?:---+|\*\*\*+|___+)$/.test(trimmed)) {
        out.push("<hr />");
        i++;
        continue;
      }

      // Heading (# to ######)
      const hMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
      if (hMatch) {
        const level = hMatch[1].length;
        out.push(`<h${level}>${formatInlineMarkdown(escapeHtml(hMatch[2]), [])}</h${level}>`);
        i++;
        continue;
      }

      // GFM Table
      if (
        trimmed.includes("|") &&
        i + 1 < lines.length &&
        /^\|?[\s:|\-]+\|?$/.test(lines[i + 1].trim()) &&
        lines[i + 1].includes("-")
      ) {
        const tableLines = [rawLine, lines[i + 1]];
        i += 2;
        while (i < lines.length && lines[i].trim().includes("|") && !lines[i].trim().startsWith("\u0000BLOCK")) {
          tableLines.push(lines[i]);
          i++;
        }
        out.push(parseTable(tableLines));
        continue;
      }

      // Blockquote
      if (trimmed.startsWith(">")) {
        const qLines = [];
        while (i < lines.length && lines[i].trim().startsWith(">")) {
          qLines.push(lines[i].trim().replace(/^>\s?/, ""));
          i++;
        }
        out.push(`<blockquote>${formatInlineMarkdown(escapeHtml(qLines.join(" ")), [])}</blockquote>`);
        continue;
      }

      // Unordered list
      if (/^[-*+]\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*[-*+]\s+/, ""));
          i++;
        }
        out.push(
          `<ul>${items.map((item) => `<li>${formatInlineMarkdown(escapeHtml(item), [])}</li>`).join("")}</ul>`
        );
        continue;
      }

      // Ordered list
      if (/^\d+\.\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
          i++;
        }
        out.push(
          `<ol>${items.map((item) => `<li>${formatInlineMarkdown(escapeHtml(item), [])}</li>`).join("")}</ol>`
        );
        continue;
      }

      // Paragraph (consume contiguous plain text lines)
      const pLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^(#{1,6}\s+|[-*+]\s+|\d+\.\s+|>\s?|---+|\*\*\*+|___+|\u0000BLOCK\d+\u0000$)/.test(lines[i].trim()) &&
        !(
          lines[i].includes("|") &&
          i + 1 < lines.length &&
          /^\|?[\s:|\-]+\|?$/.test(lines[i + 1].trim()) &&
          lines[i + 1].includes("-")
        )
      ) {
        pLines.push(lines[i]);
        i++;
      }
      if (pLines.length) {
        const content = pLines.map((l) => formatInlineMarkdown(escapeHtml(l), [])).join("<br />");
        out.push(`<p>${content}</p>`);
      }
    }

    return thinkHtml + out.join("");
  }

  /* ========================================================================
     Theme, Sidebar & Profile Rendering
     ======================================================================== */

  function applyTheme(theme) {
    const clean = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", clean);
    safeStorageSet(STORAGE_KEYS.theme, clean);
    els.themeLightBtn.classList.toggle("active", clean === "light");
    els.themeDarkBtn.classList.toggle("active", clean === "dark");
  }

  function isMobile() {
    return window.innerWidth <= 860;
  }

  function toggleMobileSidebar(open) {
    els.sidebar.classList.toggle("open", open);
    els.sidebarBackdrop.classList.toggle("hidden", !open);
  }

  function setDesktopSidebarCollapsed(collapsed) {
    els.appShell.classList.toggle("sidebar-collapsed", collapsed);
    safeStorageSet(STORAGE_KEYS.sidebarCollapsed, collapsed ? "1" : "0");
  }

  function syncModeUI() {
    const config = workspaceProfiles[state.workspaceProfile];
    const label = state.studyMode ? config.strictLabel : "General mode";

    els.studyModeToggle.classList.toggle("active", state.studyMode);
    els.studyModeToggle.setAttribute("aria-pressed", String(state.studyMode));
    els.studyModeLabel.textContent = label;

    els.composerModeShortcut.classList.toggle("active", state.studyMode);
    els.composerModeLabel.textContent = label;

    els.settingsStrictToggle.classList.toggle("active", state.studyMode);
    els.settingsStrictToggle.setAttribute("aria-checked", String(state.studyMode));
    els.settingsModeDesc.textContent = state.studyMode ? config.strictDesc : config.generalDesc;
  }

  function renderWorkspaceProfile(profile) {
    state.workspaceProfile = profile === "academic" ? "academic" : "enterprise";
    safeStorageSet(STORAGE_KEYS.profile, state.workspaceProfile);
    const config = workspaceProfiles[state.workspaceProfile];

    els.profilePills.forEach((p) => p.classList.toggle("active", p.dataset.profile === state.workspaceProfile));
    els.profilePillsModal.forEach((p) => p.classList.toggle("active", p.dataset.profile === state.workspaceProfile));

    els.materialsSectionLabel.textContent = config.materialsLabel;
    els.savedSessionsLabel.textContent = config.savedLabel;
    els.newChatLabel.textContent = config.newChatLabel;
    els.heroSubtitle.textContent = config.heroSubtitle;
    els.queryInput.placeholder = config.placeholder;

    syncModeUI();

    els.starterGrid.innerHTML = config.starters
      .map(
        ([title, desc, prompt]) => `
        <button class="starter-card" type="button" data-prompt="${escapeHtml(prompt)}">
          <strong>${escapeHtml(title)}</strong>
          <span>${escapeHtml(desc)}</span>
        </button>`
      )
      .join("");
  }

  function closePopovers(except = null) {
    if (except !== "model") {
      els.modelDropdownMenu.classList.add("hidden");
      els.modelDropdownBtn.setAttribute("aria-expanded", "false");
    }
    if (except !== "hw") {
      els.hwDrawer.classList.add("hidden");
      els.hwBadge.setAttribute("aria-expanded", "false");
    }
  }

  function openSettingsModal(tabName = "general") {
    closePopovers();
    els.settingsModal.classList.remove("hidden");
    switchModalTab(tabName);
    if (tabName === "knowledge") renderKbModalDocuments();
    if (tabName === "diagnostics") renderDiagnosticsPanels();
  }

  function closeSettingsModal() {
    els.settingsModal.classList.add("hidden");
  }

  function switchModalTab(tabName) {
    els.modalTabs.forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    els.tabPanels.forEach((panel) => {
      panel.classList.toggle("active", panel.id === `tab-${tabName}`);
    });
  }

  /* ========================================================================
     Hardware Diagnostics & Model Management
     ======================================================================== */

  function buildHardwareFields(hwStatus) {
    const hw = hwStatus.hardware || {};
    const gpus = Array.isArray(hw.gpus) ? hw.gpus : [];
    const simd = [
      hw.avx2 ? "AVX2" : null,
      hw.avx512 ? "AVX-512" : null,
      hw.fma ? "FMA" : null,
      hw.neon ? "NEON" : null,
    ]
      .filter(Boolean)
      .join(", ") || "Basic x86";

    const gpuText = gpus.length
      ? gpus
          .map((g) => `${g.name}${g.vram_total_gb ? ` (${g.vram_total_gb} GB VRAM)` : ""}${g.unified_memory ? " · Unified" : ""}`)
          .join("; ")
      : "CPU only";

    const totalRam = Number(hw.ram_total_gb) || 0;
    const availRam = Number(hw.ram_available_gb) || 0;
    const usedPct = totalRam > 0 ? Math.min(100, Math.max(0, Math.round(((totalRam - availRam) / totalRam) * 100))) : 0;

    const activeModel = hwStatus.active_model;
    const modelSummary = activeModel
      ? `${activeModel.display_name} (${activeModel.size_gb} GB · ctx ${activeModel.recommended_ctx} · ${activeModel.recommended_gpu_layers} GPU layers)`
      : "None loaded";

    return {
      hw,
      simd,
      gpuText,
      usedPct,
      modelSummary,
      runtimeLabel: hwStatus.running ? "Running" : "Stopped",
      binaryLabel: hwStatus.binary_path ? hwStatus.binary_path : "Not found in /bin",
    };
  }

  function renderDiagnosticsPanels() {
    if (!state.hardwareData) {
      els.hwDetailsGrid.innerHTML = `<div class="hw-item full"><div class="hw-item-val">Hardware diagnostics unavailable.</div></div>`;
      els.diagDetailsGrid.innerHTML = `<div class="diag-card full"><div class="diag-card-val">Hardware diagnostics unavailable.</div></div>`;
      return;
    }

    const hwStatus = state.hardwareData;
    const f = buildHardwareFields(hwStatus);
    const hw = f.hw;

    els.hwRuntimeSubtitle.textContent = `${f.runtimeLabel} · ${(hw.primary_backend || "cpu").toUpperCase()} backend · ${(hw.tier || "low").toUpperCase()} tier`;

    const popoverHtml = `
      <div class="hw-item">
        <div class="hw-item-label">Runtime status</div>
        <div class="hw-item-val">${escapeHtml(f.runtimeLabel)}</div>
      </div>
      <div class="hw-item">
        <div class="hw-item-label">Hardware tier</div>
        <div class="hw-item-val">${escapeHtml((hw.tier || "unknown").toUpperCase())} · ${escapeHtml((hw.primary_backend || "cpu").toUpperCase())}</div>
      </div>
      <div class="hw-item full">
        <div class="hw-item-label">Memory</div>
        <div class="hw-item-val">${hw.ram_available_gb ?? "?"} GB free of ${hw.ram_total_gb ?? "?"} GB (${f.usedPct}% used)</div>
        <div class="ram-bar"><div class="ram-bar-fill" style="width:${f.usedPct}%"></div></div>
      </div>
      <div class="hw-item full">
        <div class="hw-item-label">Processor</div>
        <div class="hw-item-val">${escapeHtml(hw.cpu_model || "Unknown CPU")} · ${hw.physical_cores ?? "?"}C/${hw.logical_cores ?? "?"}T (${escapeHtml(f.simd)})</div>
      </div>
      <div class="hw-item full">
        <div class="hw-item-label">GPU / accelerator</div>
        <div class="hw-item-val">${escapeHtml(f.gpuText)}</div>
      </div>
      <div class="hw-item full">
        <div class="hw-item-label">Routing decision</div>
        <div class="hw-item-val">${escapeHtml(hw.tier_reason || "Automatic")}</div>
      </div>
      <div class="hw-item full">
        <div class="hw-item-label">Inference binary</div>
        <div class="hw-item-val mono">${escapeHtml(f.binaryLabel)}</div>
      </div>
    `;
    els.hwDetailsGrid.innerHTML = popoverHtml;

    els.diagDetailsGrid.innerHTML = `
      <div class="diag-card">
        <div class="diag-card-label">Runtime status</div>
        <div class="diag-card-val">${escapeHtml(f.runtimeLabel)}${hwStatus.llm_url ? ` · ${escapeHtml(hwStatus.llm_url)}` : ""}</div>
      </div>
      <div class="diag-card">
        <div class="diag-card-label">Host OS &amp; architecture</div>
        <div class="diag-card-val">${escapeHtml(hw.os_name || "Unknown")} (${escapeHtml(hw.platform_tag || hw.arch || "?")})</div>
      </div>
      <div class="diag-card full">
        <div class="diag-card-label">Processor &amp; SIMD</div>
        <div class="diag-card-val">${escapeHtml(hw.cpu_model || "Unknown CPU")} · ${hw.physical_cores ?? "?"} cores / ${hw.logical_cores ?? "?"} threads · ${escapeHtml(f.simd)}</div>
      </div>
      <div class="diag-card">
        <div class="diag-card-label">Memory</div>
        <div class="diag-card-val">${hw.ram_available_gb ?? "?"} GB free / ${hw.ram_total_gb ?? "?"} GB total</div>
        <div class="ram-bar"><div class="ram-bar-fill" style="width:${f.usedPct}%"></div></div>
      </div>
      <div class="diag-card">
        <div class="diag-card-label">GPU / accelerator</div>
        <div class="diag-card-val">${escapeHtml(f.gpuText)}</div>
      </div>
      <div class="diag-card">
        <div class="diag-card-label">Hardware tier &amp; backend</div>
        <div class="diag-card-val">${escapeHtml((hw.tier || "unknown").toUpperCase())} tier · ${escapeHtml((hw.primary_backend || "cpu").toUpperCase())}</div>
      </div>
      <div class="diag-card">
        <div class="diag-card-label">Binary available</div>
        <div class="diag-card-val">${hwStatus.binary_found ? "Yes" : "No"}</div>
      </div>
      <div class="diag-card full">
        <div class="diag-card-label">Active model</div>
        <div class="diag-card-val">${escapeHtml(f.modelSummary)}</div>
      </div>
      <div class="diag-card full">
        <div class="diag-card-label">Router decision</div>
        <div class="diag-card-val">${escapeHtml(hw.tier_reason || "Automatic")}</div>
      </div>
      <div class="diag-card full">
        <div class="diag-card-label">Inference binary path</div>
        <div class="diag-card-val mono">${escapeHtml(f.binaryLabel)}</div>
      </div>
      ${
        hwStatus.last_error
          ? `<div class="diag-card full"><div class="diag-card-label">Last runtime notice</div><div class="diag-card-val" style="color:var(--status-danger)">${escapeHtml(hwStatus.last_error)}</div></div>`
          : ""
      }
    `;

    if (hwStatus.last_command) {
      els.diagCommandWrap.classList.remove("hidden");
      els.diagCommandText.textContent = Array.isArray(hwStatus.last_command)
        ? hwStatus.last_command.join(" ")
        : String(hwStatus.last_command);
    } else {
      els.diagCommandWrap.classList.add("hidden");
    }
  }

  function renderModelsUI(modelData) {
    state.modelData = modelData;
    const models = modelData?.models || [];
    const active = modelData?.active_model || null;

    // Update topbar trigger
    if (state.switchingModel) {
      // Keep switching message until switch completes
    } else if (active) {
      els.activeModelName.textContent = active.display_name || active.filename;
      els.activeModelMeta.textContent = `${active.size_gb} GB`;
    } else if (models.length) {
      els.activeModelName.textContent = models[0].display_name || models[0].filename;
      els.activeModelMeta.textContent = `${models[0].size_gb} GB`;
    } else {
      els.activeModelName.textContent = "No models found";
      els.activeModelMeta.textContent = "";
    }

    // Sync accessible native select
    els.modelSelect.innerHTML = "";
    if (!models.length) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "No .gguf models in /models";
      els.modelSelect.appendChild(opt);
    } else {
      for (const m of models) {
        const opt = document.createElement("option");
        opt.value = m.filename;
        opt.textContent = `${m.display_name} (${m.size_gb} GB)`;
        if (active && active.filename === m.filename) opt.selected = true;
        els.modelSelect.appendChild(opt);
      }
    }

    // Render custom dropdown menu
    if (!models.length) {
      els.modelDropdownMenu.innerHTML = `<div class="model-empty-msg">No <code>.gguf</code> models detected in <code>/models</code>. Place a quantized model file on your drive and refresh diagnostics.</div>`;
      els.settingsModelList.innerHTML = `<div class="model-empty-msg">No <code>.gguf</code> models found in <code>/models</code>.</div>`;
      return;
    }

    const renderOptionHtml = (m, isCard) => {
      const isActive = active && active.filename === m.filename;
      const metaParts = [
        `${m.size_gb} GB`,
        `${(m.tier || "").toUpperCase()} tier`,
        m.is_recommended ? "Recommended" : null,
        !m.fits_hardware ? "May be heavy" : "Compatible",
      ]
        .filter(Boolean)
        .join(" · ");

      if (isCard) {
        return `
          <button type="button" class="settings-model-card${isActive ? " active" : ""}" data-model-file="${escapeHtml(m.filename)}">
            <div>
              <strong>${escapeHtml(m.display_name || m.filename)}</strong>
              <div class="meta">${escapeHtml(metaParts)}</div>
              ${m.description ? `<div class="desc">${escapeHtml(m.description)}</div>` : ""}
            </div>
            ${isActive ? `<span class="model-option-check">${ICONS.check}</span>` : ""}
          </button>`;
      }

      return `
        <button type="button" class="model-option${isActive ? " active" : ""}" role="option" aria-selected="${String(Boolean(isActive))}" data-model-file="${escapeHtml(m.filename)}">
          <div class="model-option-main">
            <div class="model-option-title">${escapeHtml(m.display_name || m.filename)}</div>
            <div class="model-option-meta">${escapeHtml(metaParts)}</div>
            ${m.description ? `<div class="model-option-desc">${escapeHtml(m.description)}</div>` : ""}
          </div>
          ${isActive ? `<span class="model-option-check">${ICONS.check}</span>` : ""}
        </button>`;
    };

    els.modelDropdownMenu.innerHTML = models.map((m) => renderOptionHtml(m, false)).join("");
    els.settingsModelList.innerHTML = models.map((m) => renderOptionHtml(m, true)).join("");
  }

  async function switchModel(filename) {
    if (!filename || state.switchingModel) return;
    if (state.modelData?.active_model?.filename === filename) {
      closePopovers();
      return;
    }

    state.switchingModel = true;
    closePopovers();
    els.llmDot.className = "status-dot";
    els.activeModelName.textContent = "Switching model...";
    els.activeModelMeta.textContent = "";
    els.hwSummary.textContent = "Loading...";

    try {
      await fetchJson("/api/models/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename }),
      });
      showToast(`Switched model to ${filename}`, "success");
    } catch (err) {
      showToast(`Model switch failed: ${err.message}`, "error", 5000);
    } finally {
      state.switchingModel = false;
      await refreshHardwareAndModels();
    }
  }

  async function refreshHardwareAndModels() {
    try {
      const [hwStatus, modelData] = await Promise.all([
        fetchJson("/api/hardware"),
        fetchJson("/api/models"),
      ]);
      state.hardwareData = hwStatus;
      const hw = hwStatus.hardware || {};

      els.llmDot.className = `status-dot ${hwStatus.running ? "online" : "offline"}`;
      const tier = (hw.tier || "low").toUpperCase();
      const backend = (hw.primary_backend || "cpu").toUpperCase();
      els.hwSummary.textContent = hwStatus.running ? `${tier} · ${hw.ram_total_gb} GB · ${backend}` : "Offline";

      renderDiagnosticsPanels();
      renderModelsUI(modelData);

      if (hwStatus.last_error && state.bannerDismissedFor !== hwStatus.last_error) {
        els.statusBannerText.textContent = hwStatus.last_error;
        els.statusBanner.classList.remove("hidden");
      } else if (!hwStatus.last_error) {
        state.bannerDismissedFor = null;
        els.statusBanner.classList.add("hidden");
      }
    } catch (err) {
      els.llmDot.className = "status-dot offline";
      els.hwSummary.textContent = "Unavailable";
      els.activeModelName.textContent = "Backend unreachable";
      els.activeModelMeta.textContent = "";
      els.statusBannerText.textContent = err.message;
      els.statusBanner.classList.remove("hidden");
    }
  }

  /* ========================================================================
     Knowledge Base & Document Source Filtering
     ======================================================================== */

  function updateScopeBar() {
    const selected = Array.from(state.selectedSources);
    if (!selected.length) {
      els.scopeBar.classList.add("hidden");
      els.scopeBar.innerHTML = "";
      els.composerSourceHint.classList.add("hidden");
      els.composerSourceHint.textContent = "";
      return;
    }

    els.scopeBar.classList.remove("hidden");
    els.scopeBar.innerHTML =
      `<span class="scope-label">Searching in:</span>` +
      selected
        .map(
          (name) => `
          <span class="scope-chip" title="${escapeHtml(name)}">
            <span class="scope-chip-name">${escapeHtml(name)}</span>
            <button type="button" class="scope-chip-remove" data-remove-source="${escapeHtml(name)}" aria-label="Remove ${escapeHtml(name)} filter">${ICONS.close}</button>
          </span>`
        )
        .join("") +
      (selected.length > 1
        ? `<button type="button" class="text-link-btn" id="clearAllScopesBtn">Clear</button>`
        : "");

    els.composerSourceHint.classList.remove("hidden");
    els.composerSourceHint.textContent = `${selected.length} ${selected.length === 1 ? "source" : "sources"}`;
  }

  function renderSidebarDocuments() {
    const docs = state.documentsData.documents || [];
    const totalChunks = state.documentsData.total_chunks || 0;
    const vector = (state.documentsData.vector_backend || "").toUpperCase();
    const embed = state.documentsData.embed_backend || "";

    els.docCountBadge.textContent = docs.length ? String(docs.length) : "";
    els.indexStats.textContent = docs.length
      ? `${docs.length} ${docs.length === 1 ? "file" : "files"} · ${totalChunks} chunks${vector ? ` · ${vector} + BM25` : ""}${embed ? ` (${embed})` : ""}`
      : "No documents indexed yet.";

    els.docList.innerHTML = "";
    if (!docs.length) return;

    for (const doc of docs) {
      const checked = state.selectedSources.has(doc.filename);
      const row = document.createElement("div");
      row.className = `doc-item${checked ? " selected" : ""}`;
      row.setAttribute("role", "listitem");

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = checked;
      cb.title = "Limit answers to this document";
      cb.setAttribute("aria-label", `Select ${doc.filename} as source`);
      cb.addEventListener("change", () => {
        if (cb.checked) state.selectedSources.add(doc.filename);
        else state.selectedSources.delete(doc.filename);
        updateScopeBar();
        renderSidebarDocuments();
        renderKbModalDocuments();
      });

      const info = document.createElement("div");
      info.className = "doc-item-info";
      info.innerHTML = `
        <div class="doc-name" title="${escapeHtml(doc.filename)}">${escapeHtml(doc.filename)}</div>
        <div class="doc-meta">${doc.pages}p · ${doc.chunks} chunks · ${formatSize(doc.size_bytes)}${doc.indexed === false ? " · Pending" : ""}</div>
      `;

      const delBtn = document.createElement("button");
      delBtn.className = "doc-del-btn";
      delBtn.type = "button";
      delBtn.title = "Remove document";
      delBtn.setAttribute("aria-label", `Delete ${doc.filename}`);
      delBtn.innerHTML = ICONS.trash;
      delBtn.addEventListener("click", () => deleteDocument(doc.filename));

      row.append(cb, info, delBtn);
      els.docList.appendChild(row);
    }
  }

  function renderKbModalDocuments() {
    const allDocs = state.documentsData.documents || [];
    const totalChunks = state.documentsData.total_chunks || 0;
    const vector = (state.documentsData.vector_backend || "").toUpperCase();
    const embed = state.documentsData.embed_backend || "";
    const filter = state.kbSearch.trim().toLowerCase();
    const docs = filter ? allDocs.filter((d) => d.filename.toLowerCase().includes(filter)) : allDocs;

    els.kbModalStats.textContent = `${allDocs.length} ${allDocs.length === 1 ? "document" : "documents"} · ${totalChunks} chunks${vector ? ` · ${vector} + BM25` : ""}${embed ? ` · ${embed}` : ""}`;

    if (!docs.length) {
      els.kbModalDocList.innerHTML = `<div class="sidebar-empty">${
        filter ? "No documents match your filter." : "Upload PDF, TXT, or Markdown files to build your local knowledge base."
      }</div>`;
      return;
    }

    els.kbModalDocList.innerHTML = "";
    for (const doc of docs) {
      const checked = state.selectedSources.has(doc.filename);
      const row = document.createElement("div");
      row.className = "kb-doc-row";

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = checked;
      cb.addEventListener("change", () => {
        if (cb.checked) state.selectedSources.add(doc.filename);
        else state.selectedSources.delete(doc.filename);
        updateScopeBar();
        renderSidebarDocuments();
      });

      const info = document.createElement("div");
      info.className = "kb-doc-info";
      const indexedText = doc.indexed ? "Indexed" : "Pending sync";
      const extText = (doc.extension || "").replace(".", "").toUpperCase();
      info.innerHTML = `
        <div class="kb-doc-name" title="${escapeHtml(doc.filename)}">${escapeHtml(doc.filename)}</div>
        <div class="kb-doc-meta">${escapeHtml(extText)} · ${doc.pages} pages · ${doc.chunks} chunks · ${formatSize(doc.size_bytes)} · ${indexedText}</div>
      `;

      const delBtn = document.createElement("button");
      delBtn.className = "icon-btn icon-btn-xs";
      delBtn.type = "button";
      delBtn.title = "Delete document";
      delBtn.setAttribute("aria-label", `Delete ${doc.filename}`);
      delBtn.innerHTML = ICONS.trash;
      delBtn.addEventListener("click", () => deleteDocument(doc.filename));

      row.append(cb, info, delBtn);
      els.kbModalDocList.appendChild(row);
    }
  }

  async function refreshDocuments() {
    try {
      const data = await fetchJson("/api/documents");
      state.documentsData = data;
      // Clean up selectedSources if any deleted externally
      const validNames = new Set((data.documents || []).map((d) => d.filename));
      for (const name of Array.from(state.selectedSources)) {
        if (!validNames.has(name)) state.selectedSources.delete(name);
      }
      updateScopeBar();
      renderSidebarDocuments();
      renderKbModalDocuments();
    } catch (err) {
      els.indexStats.textContent = `Error: ${err.message}`;
    }
  }

  async function deleteDocument(filename) {
    const ok = await confirmDialog({
      title: "Delete document",
      message: `Remove "${filename}" from your local knowledge base?`,
      confirmLabel: "Delete",
    });
    if (!ok) return;

    try {
      await fetchJson(`/api/documents/${encodeURIComponent(filename)}`, { method: "DELETE" });
      state.selectedSources.delete(filename);
      updateScopeBar();
      showToast(`Removed ${filename}`, "success");
      await refreshDocuments();
    } catch (err) {
      showToast(`Delete failed: ${err.message}`, "error", 5000);
    }
  }

  async function reindexDocuments(force = false) {
    els.indexStats.textContent = force ? "Re-indexing all documents..." : "Syncing documents...";
    els.kbModalStats.textContent = force ? "Re-indexing all documents..." : "Syncing documents...";
    try {
      await fetchJson("/api/documents/reindex", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ force }),
      });
      showToast(force ? "Full re-index complete" : "Knowledge base synced", "success");
    } catch (err) {
      showToast(`Sync failed: ${err.message}`, "error", 5000);
    } finally {
      await refreshDocuments();
    }
  }

  async function handleFilesUpload(fileList) {
    if (!fileList || !fileList.length) return;
    const files = Array.from(fileList);
    els.indexStats.textContent = `Uploading ${files.length} ${files.length === 1 ? "file" : "files"}...`;

    let uploadedCount = 0;
    for (const file of files) {
      const fd = new FormData();
      fd.append("file", file);
      try {
        await fetchJson("/api/documents/upload", { method: "POST", body: fd });
        uploadedCount++;
      } catch (err) {
        showToast(`Upload failed for ${file.name}: ${err.message}`, "error", 5000);
      }
    }
    if (uploadedCount > 0) {
      showToast(`Indexed ${uploadedCount} ${uploadedCount === 1 ? "document" : "documents"}`, "success");
    }
    await refreshDocuments();
  }

  /* ========================================================================
     Conversations & History
     ======================================================================== */

  function renderChatList() {
    const query = state.chatSearch.trim().toLowerCase();
    const chats = query
      ? state.allChats.filter((c) => (c.title || "").toLowerCase().includes(query))
      : state.allChats;

    els.chatCountBadge.textContent = state.allChats.length ? String(state.allChats.length) : "";
    els.chatList.innerHTML = "";

    if (!chats.length) {
      els.chatList.innerHTML = `<div class="sidebar-empty">${
        query ? "No matching conversations." : "No saved conversations yet."
      }</div>`;
      return;
    }

    const fallbackTitle = workspaceProfiles[state.workspaceProfile].savedTitle;
    let currentGroup = null;

    for (const c of chats) {
      const group = getDateGroupLabel(c.updated_at);
      if (group !== currentGroup) {
        currentGroup = group;
        const label = document.createElement("div");
        label.className = "chat-group-label";
        label.textContent = group;
        els.chatList.appendChild(label);
      }

      const row = document.createElement("div");
      row.className = `chat-item${c.chat_id === state.chatId ? " active" : ""}`;
      row.setAttribute("role", "listitem");

      const titleBtn = document.createElement("button");
      titleBtn.className = "chat-title-btn";
      titleBtn.type = "button";
      titleBtn.textContent = c.title || fallbackTitle;
      const metaTip = [
        c.title || fallbackTitle,
        c.message_count ? `${c.message_count} messages` : null,
        formatRelativeDate(c.updated_at),
      ]
        .filter(Boolean)
        .join(" · ");
      titleBtn.title = metaTip;
      titleBtn.addEventListener("click", () => loadChat(c.chat_id));

      const delBtn = document.createElement("button");
      delBtn.className = "chat-del-btn";
      delBtn.type = "button";
      delBtn.title = "Delete conversation";
      delBtn.setAttribute("aria-label", `Delete conversation ${c.title || ""}`);
      delBtn.innerHTML = ICONS.trash;
      delBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const ok = await confirmDialog({
          title: "Delete conversation",
          message: `Delete "${c.title || fallbackTitle}" permanently?`,
          confirmLabel: "Delete",
        });
        if (!ok) return;
        try {
          await fetchJson(`/api/chats/${encodeURIComponent(c.chat_id)}`, { method: "DELETE" });
          showToast("Conversation deleted", "info", 2200);
          if (state.chatId === c.chat_id) startNewChat();
          else await refreshChatList();
        } catch (err) {
          showToast(`Failed to delete: ${err.message}`, "error");
        }
      });

      row.append(titleBtn, delBtn);
      els.chatList.appendChild(row);
    }
  }

  async function refreshChatList() {
    try {
      const data = await fetchJson("/api/chats");
      state.allChats = data.chats || [];
      renderChatList();
    } catch {
      // Keep previous list on transient error
    }
  }

  function setWelcomeMode(isWelcome) {
    els.mainArea.classList.toggle("is-welcome", isWelcome);
    els.emptyState.classList.toggle("hidden", !isWelcome);
    if (isWelcome) {
      els.scrollBottomBtn.classList.add("hidden");
    }
  }

  function startNewChat() {
    state.chatId = null;
    els.messagesContainer.innerHTML = "";
    els.messagesContainer.appendChild(els.emptyState);
    setWelcomeMode(true);
    renderChatList();
    if (isMobile()) toggleMobileSidebar(false);
    els.queryInput.focus();
  }

  async function loadChat(chatId) {
    if (state.streaming) return;
    try {
      const data = await fetchJson(`/api/chats/${encodeURIComponent(chatId)}`);
      state.chatId = data.chat_id;
      els.messagesContainer.innerHTML = "";
      setWelcomeMode(false);
      for (const m of data.messages || []) {
        appendMessage(m.role, m.content, m.citations || []);
      }
      renderChatList();
      if (isMobile()) toggleMobileSidebar(false);
      scrollToBottom(false);
    } catch (err) {
      showToast(err.message, "error", 5000);
    }
  }

  /* ========================================================================
     Message Rendering & Streaming
     ======================================================================== */

  function isNearBottom() {
    const el = els.messagesContainer;
    return el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  }

  function scrollToBottom(smooth = true) {
    els.messagesContainer.scrollTo({
      top: els.messagesContainer.scrollHeight,
      behavior: smooth ? "smooth" : "auto",
    });
  }

  function buildCitationsElement(citations) {
    const details = document.createElement("details");
    details.className = "citations-box";
    const summary = document.createElement("summary");
    const label = workspaceProfiles[state.workspaceProfile].evidenceLabel;
    summary.innerHTML = `${ICONS.file}<span>${escapeHtml(label)} · ${citations.length} ${citations.length === 1 ? "excerpt" : "excerpts"}</span>`;
    details.appendChild(summary);

    const list = document.createElement("div");
    list.className = "citations-list";

    for (const c of citations) {
      const card = document.createElement("div");
      card.className = "citation-card";
      card.dataset.page = String(c.page);
      card.innerHTML = `
        <div class="citation-meta">
          <span class="citation-rank">[${c.rank}]</span>
          <span>${escapeHtml(c.source)}</span>
          <span class="citation-sub">${escapeHtml(c.chapter || "")}${c.chapter ? " · " : ""}Page ${c.page} · Score ${c.score}</span>
        </div>
        <div class="citation-snippet">${escapeHtml(c.snippet)}</div>
      `;
      list.appendChild(card);
    }

    details.appendChild(list);
    return details;
  }

  function attachMessageActions(row, getRawText) {
    const bar = document.createElement("div");
    bar.className = "msg-actions";

    const copyBtn = document.createElement("button");
    copyBtn.className = "msg-action-btn";
    copyBtn.type = "button";
    copyBtn.title = "Copy response";
    copyBtn.innerHTML = `${ICONS.copy}<span>Copy</span>`;
    copyBtn.addEventListener("click", () => copyToClipboard(getRawText(), copyBtn));

    bar.appendChild(copyBtn);
    row.appendChild(bar);
  }

  function appendMessage(role, content, citations = []) {
    setWelcomeMode(false);
    const row = document.createElement("div");
    row.className = `msg-row ${role}`;

    const body = document.createElement("div");
    body.className = "msg-content";

    if (role === "user") {
      body.textContent = content;
    } else {
      body.innerHTML = content === null
        ? `<div class="thinking-indicator" aria-label="Generating response"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></div>`
        : renderMarkdown(content);
    }

    row.appendChild(body);

    if (role === "assistant" && content !== null) {
      if (citations.length) {
        row.appendChild(buildCitationsElement(citations));
      }
      attachMessageActions(row, () => content);
    }

    els.messagesContainer.appendChild(row);
    scrollToBottom(false);
    return { row, body };
  }

  function setStreamingUI(active) {
    state.streaming = active;
    els.sendBtn.disabled = active;
    els.sendBtn.querySelector(".send-icon").classList.toggle("hidden", active);
    els.sendBtn.querySelector(".send-spinner").classList.toggle("hidden", !active);
  }

  async function sendQuery(queryText) {
    if (state.streaming || !queryText.trim()) return;
    setStreamingUI(true);

    appendMessage("user", queryText);
    const { row, body } = appendMessage("assistant", null);
    let rawAnswer = "";
    let latestCitations = [];
    let errored = false;

    try {
      const resp = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: queryText,
          chat_id: state.chatId,
          study_mode: state.studyMode,
          workspace_profile: state.workspaceProfile,
          selected_sources: state.selectedSources.size ? Array.from(state.selectedSources) : null,
        }),
      });

      if (!resp.ok || !resp.body) {
        throw new Error(`Server returned ${resp.status}`);
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let currentEvent = "message";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("event:")) {
            currentEvent = line.slice(6).trim();
          } else if (line.startsWith("data:")) {
            const payload = JSON.parse(line.slice(5).trim());
            if (currentEvent === "meta") {
              state.chatId = payload.chat_id;
              latestCitations = payload.citations || [];
            } else if (currentEvent === "token") {
              const stick = isNearBottom();
              rawAnswer += payload.text || "";
              body.innerHTML = renderMarkdown(rawAnswer);
              if (stick) scrollToBottom(false);
            } else if (currentEvent === "error") {
              errored = true;
              body.innerHTML = `<div class="msg-error">${ICONS.alert}<span>${escapeHtml(payload.message)}</span></div>`;
            }
          }
        }
      }

      if (!errored && !rawAnswer) {
        body.innerHTML = `<p style="color:var(--text-muted)">No response was returned.</p>`;
      }

      if (latestCitations.length && !errored) {
        row.appendChild(buildCitationsElement(latestCitations));
      }
      if (!errored && rawAnswer) {
        attachMessageActions(row, () => rawAnswer);
      }

      await refreshChatList();
    } catch (err) {
      errored = true;
      body.innerHTML = `<div class="msg-error">${ICONS.alert}<span>${escapeHtml(err.message)}</span></div>`;
    } finally {
      setStreamingUI(false);
      els.queryInput.focus();
    }
  }

  /* ========================================================================
     Event Listeners
     ======================================================================== */

  // Sidebar controls
  els.collapseSidebarBtn.addEventListener("click", () => {
    if (isMobile()) toggleMobileSidebar(false);
    else setDesktopSidebarCollapsed(true);
  });

  els.openSidebarBtn.addEventListener("click", () => {
    if (isMobile()) toggleMobileSidebar(true);
    else setDesktopSidebarCollapsed(false);
  });

  els.sidebarBackdrop.addEventListener("click", () => toggleMobileSidebar(false));
  els.newChatBtn.addEventListener("click", startNewChat);
  els.brandLink.addEventListener("click", (e) => {
    e.preventDefault();
    startNewChat();
  });

  // Conversation search
  els.chatSearchInput.addEventListener("input", () => {
    state.chatSearch = els.chatSearchInput.value;
    els.clearSearchBtn.classList.toggle("hidden", !state.chatSearch);
    renderChatList();
  });

  els.clearSearchBtn.addEventListener("click", () => {
    state.chatSearch = "";
    els.chatSearchInput.value = "";
    els.clearSearchBtn.classList.add("hidden");
    renderChatList();
    els.chatSearchInput.focus();
  });

  // Knowledge base accordion in sidebar
  els.kbAccordionBtn.addEventListener("click", () => {
    const expanded = els.kbAccordionBtn.getAttribute("aria-expanded") === "true";
    els.kbAccordionBtn.setAttribute("aria-expanded", String(!expanded));
    els.kbPanelBody.classList.toggle("hidden", expanded);
  });

  els.reindexBtn.addEventListener("click", () => reindexDocuments(false));
  els.openKbModalBtn.addEventListener("click", () => openSettingsModal("knowledge"));
  els.openSettingsBtn.addEventListener("click", () => openSettingsModal("general"));
  els.topSettingsBtn.addEventListener("click", () => openSettingsModal("general"));
  els.openDiagnosticsTabBtn.addEventListener("click", () => openSettingsModal("diagnostics"));

  // File upload controls
  els.composerAttachBtn.addEventListener("click", () => els.fileUploadInput.click());
  els.fileUploadInput.addEventListener("change", () => {
    handleFilesUpload(els.fileUploadInput.files);
    els.fileUploadInput.value = "";
  });

  els.dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    els.dropZone.classList.add("dragover");
  });
  els.dropZone.addEventListener("dragleave", () => els.dropZone.classList.remove("dragover"));
  els.dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    els.dropZone.classList.remove("dragover");
    handleFilesUpload(e.dataTransfer.files);
  });

  // Scope bar chip removal
  els.scopeBar.addEventListener("click", (e) => {
    if (e.target.closest("#clearAllScopesBtn")) {
      state.selectedSources.clear();
      updateScopeBar();
      renderSidebarDocuments();
      renderKbModalDocuments();
      return;
    }
    const removeBtn = e.target.closest("[data-remove-source]");
    if (removeBtn) {
      state.selectedSources.delete(removeBtn.getAttribute("data-remove-source"));
      updateScopeBar();
      renderSidebarDocuments();
      renderKbModalDocuments();
    }
  });

  // Model dropdown
  els.modelDropdownBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isHidden = els.modelDropdownMenu.classList.contains("hidden");
    closePopovers("model");
    els.modelDropdownMenu.classList.toggle("hidden", !isHidden);
    els.modelDropdownBtn.setAttribute("aria-expanded", String(isHidden));
  });

  els.modelDropdownMenu.addEventListener("click", (e) => {
    const opt = e.target.closest("[data-model-file]");
    if (opt) switchModel(opt.getAttribute("data-model-file"));
  });

  els.settingsModelList.addEventListener("click", (e) => {
    const card = e.target.closest("[data-model-file]");
    if (card) switchModel(card.getAttribute("data-model-file"));
  });

  els.modelSelect.addEventListener("change", () => {
    if (els.modelSelect.value) switchModel(els.modelSelect.value);
  });

  // Hardware diagnostics popover
  els.hwBadge.addEventListener("click", (e) => {
    e.stopPropagation();
    const isHidden = els.hwDrawer.classList.contains("hidden");
    closePopovers("hw");
    els.hwDrawer.classList.toggle("hidden", !isHidden);
    els.hwBadge.setAttribute("aria-expanded", String(isHidden));
  });
  els.closeHwDrawer.addEventListener("click", () => closePopovers());
  els.refreshHwBtn.addEventListener("click", () => refreshHardwareAndModels());
  els.diagRefreshBtn.addEventListener("click", () => refreshHardwareAndModels());

  // Workspace profile & Answering mode
  els.profilePills.forEach((pill) => {
    pill.addEventListener("click", () => renderWorkspaceProfile(pill.dataset.profile));
  });
  els.profilePillsModal.forEach((pill) => {
    pill.addEventListener("click", () => renderWorkspaceProfile(pill.dataset.profile));
  });

  const toggleStrictMode = () => {
    state.studyMode = !state.studyMode;
    syncModeUI();
  };
  els.studyModeToggle.addEventListener("click", toggleStrictMode);
  els.composerModeShortcut.addEventListener("click", toggleStrictMode);
  els.settingsStrictToggle.addEventListener("click", toggleStrictMode);

  // Theme controls
  els.themeToggle.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme") || "light";
    applyTheme(cur === "dark" ? "light" : "dark");
  });
  els.themeLightBtn.addEventListener("click", () => applyTheme("light"));
  els.themeDarkBtn.addEventListener("click", () => applyTheme("dark"));

  // Runtime banner dismiss
  els.dismissBannerBtn.addEventListener("click", () => {
    state.bannerDismissedFor = state.hardwareData?.last_error || "dismissed";
    els.statusBanner.classList.add("hidden");
  });

  // Settings modal controls
  els.closeSettingsBtn.addEventListener("click", closeSettingsModal);
  els.settingsModal.addEventListener("click", (e) => {
    if (e.target === els.settingsModal) closeSettingsModal();
  });
  els.modalTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      switchModalTab(tab.dataset.tab);
      if (tab.dataset.tab === "knowledge") renderKbModalDocuments();
      if (tab.dataset.tab === "diagnostics") renderDiagnosticsPanels();
    });
  });

  // Knowledge base modal controls
  els.kbModalSyncBtn.addEventListener("click", () => reindexDocuments(false));
  els.kbModalForceReindexBtn.addEventListener("click", () => reindexDocuments(true));
  els.kbSearchInput.addEventListener("input", () => {
    state.kbSearch = els.kbSearchInput.value;
    renderKbModalDocuments();
  });
  els.kbSelectAllBtn.addEventListener("click", () => {
    for (const d of state.documentsData.documents || []) {
      state.selectedSources.add(d.filename);
    }
    updateScopeBar();
    renderSidebarDocuments();
    renderKbModalDocuments();
  });
  els.kbClearSourcesBtn.addEventListener("click", () => {
    state.selectedSources.clear();
    updateScopeBar();
    renderSidebarDocuments();
    renderKbModalDocuments();
  });

  // Delegated clicks inside messages (copy code block, jump to citation)
  els.messagesContainer.addEventListener("click", (e) => {
    const copyCodeBtn = e.target.closest(".code-copy-btn");
    if (copyCodeBtn) {
      const block = copyCodeBtn.closest(".code-block");
      const raw = block?.getAttribute("data-code-raw") || block?.querySelector("code")?.textContent || "";
      copyToClipboard(raw, copyCodeBtn);
      return;
    }

    const citeBtn = e.target.closest(".cite-badge");
    if (citeBtn) {
      const page = citeBtn.getAttribute("data-cite-page");
      const row = citeBtn.closest(".msg-row");
      const box = row?.querySelector(".citations-box");
      if (box) {
        box.open = true;
        box.querySelectorAll(".citation-card.highlighted").forEach((el) => el.classList.remove("highlighted"));
        const target = box.querySelector(`.citation-card[data-page="${CSS.escape(page)}"]`);
        if (target) {
          target.classList.add("highlighted");
          target.scrollIntoView({ behavior: "smooth", block: "nearest" });
          setTimeout(() => target.classList.remove("highlighted"), 2400);
        }
      }
    }
  });

  // Scroll tracking & jump to bottom
  els.messagesContainer.addEventListener("scroll", () => {
    if (els.mainArea.classList.contains("is-welcome")) return;
    els.scrollBottomBtn.classList.toggle("hidden", isNearBottom());
  });
  els.scrollBottomBtn.addEventListener("click", () => scrollToBottom(true));

  // Starter prompt cards
  els.starterGrid.addEventListener("click", (e) => {
    const card = e.target.closest(".starter-card");
    if (!card) return;
    const prompt = card.getAttribute("data-prompt") || "";
    sendQuery(prompt);
  });

  // Composer auto-resize & submit
  els.queryInput.addEventListener("input", () => {
    els.queryInput.style.height = "auto";
    els.queryInput.style.height = `${Math.min(els.queryInput.scrollHeight, 200)}px`;
  });

  els.queryInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      els.chatForm.requestSubmit();
    }
  });

  els.chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = els.queryInput.value.trim();
    if (!q || state.streaming) return;
    els.queryInput.value = "";
    els.queryInput.style.height = "auto";
    sendQuery(q);
  });

  // Global click-outside & Escape handler
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#modelDropdown")) closePopovers("hw");
    if (!e.target.closest(".hw-control-wrap")) closePopovers("model");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closePopovers();
      if (!els.settingsModal.classList.contains("hidden")) closeSettingsModal();
    }
  });

  /* ========================================================================
     Boot
     ======================================================================== */

  const initialTheme = document.documentElement.getAttribute("data-theme") || "light";
  applyTheme(initialTheme);

  if (!isMobile() && safeStorageGet(STORAGE_KEYS.sidebarCollapsed, "0") === "1") {
    els.appShell.classList.add("sidebar-collapsed");
  }

  renderWorkspaceProfile(state.workspaceProfile);
  Promise.all([refreshHardwareAndModels(), refreshDocuments(), refreshChatList()]);
})();
