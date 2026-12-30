

 <div align="center">

# 🧠 Portable_AI (Pocket-AI)

### **Offline Local AI Tutor & Air-Gapped Knowledge Workspace with 0% Host Footprint**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE.md)
[![Python 3.10+](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Inference: llama.cpp](https://img.shields.io/badge/Inference-llama.cpp-orange?style=for-the-badge)](https://github.com/ggml-org/llama.cpp)
[![Offline First](https://img.shields.io/badge/Network-100%25%20Air--Gapped-success?style=for-the-badge)](#-key-features)
[![Zero Footprint](https://img.shields.io/badge/Host%20Footprint-0%25%20Portable-blueviolet?style=for-the-badge)](#-architecture--directory-layout)

[Key Features](#-key-features) • [Architecture](#-architecture--directory-layout) • [Quick Start](#-quick-start) • [Usage & Modes](#-usage--modes) • [API Reference](#-api-reference) • [Contributing](CONTRIBUTING.md)

</div>

---

## 📖 Overview

**Portable_AI (Pocket-AI)** is a self-contained, offline-first AI assistant and study companion engineered to run directly from a local folder or removable USB drive across **Windows, Linux, and macOS** without installing system-wide dependencies or leaving artifacts on the host machine.

By pairing hardware-aware local LLM inference (`llama.cpp`) with a local hybrid retrieval engine (**FastEmbed ONNX + BM25 + FAISS**), Pocket-AI delivers citation-grounded answers over your PDFs, lecture notes, and internal manuals—even in zero-internet environments.

## Demo : https://youtu.be/0z099LOco-c
## Customer Feedback : https://youtu.be/1-_Bza9AS-c


---

## ✨ Key Features

| Feature | Description |
| :--- | :--- |
| **🔌 100% Offline & Air-Gapped** | Zero cloud API calls. Models, ONNX embeddings, vector indices, and chat histories stay strictly inside the portable workspace. |
| **🎒 0% Host Footprint** | Bundles its own runtime structure so you can plug a USB drive into any workstation, launch, and unplug cleanly. |
| **⚙️ Hardware-Aware Model Routing** | Automatically profiles host CPU cores, system RAM, and GPU VRAM to select and configure the optimal GGUF model tier. |
| **🔍 Hybrid Citation-Backed RAG** | Combines dense semantic search (`BAAI/bge-small-en-v1.5`) with lexical BM25 ranking and page-level source attribution. |
| **🛡️ Strict Compliance Mode** | Enforces inline `[Source, p. X]` citations and triggers an explicit refusal gate when answers cannot be verified in indexed documents. |
| **🖥️ Cross-Platform One-Click Launch** | Includes dedicated launchers for Windows (`.bat`), Linux (`.sh`), and macOS (`.command`) serving a clean web UI on `localhost:8420`. |

---

## 🏗️ Architecture & Directory Layout

```text
Portable_AI/
├── backend/                  # FastAPI server, hardware profiler, RAG pipeline & llama-server manager
├── frontend/                 # Lightweight offline web interface (HTML/CSS/JS)
├── tests/                    # Unit test suite for routing, fallbacks, and refusal gates
├── bin/                      # [Runtime] Platform-specific llama.cpp binaries & embeddable Python
├── models/                   # [Runtime] Local .gguf LLM weights & ONNX embedding models
├── study_materials/          # [User Data] Drop PDFs, TXT, and Markdown files here for indexing
├── vector_store/             # [Runtime] Generated FAISS vector indices & chunk metadata
├── data/                     # [Runtime] Local chat sessions, response cache, and runtime logs
├── LICENSE.md                # MIT License
├── CONTRIBUTING.md           # Contributor setup & Git hygiene rules
└── BUSINESSSCOPE.md          # Enterprise use cases & value proposition
```

> **Note:** Runtime folders (`bin/`, `models/`, `vector_store/`, `data/`) and personal `study_materials/` remain local to your drive and should never be committed to version control.

---

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/Spandan2106/Portable_AI.git
cd Portable_AI
```

### 2. Stage Dependencies & Models (One-Time Online Setup)

Install Python packages and download the GGUF model weights + local embedding assets before going offline:

```bash
python -m venv .venv

# Windows (PowerShell)
.\.venv\Scripts\Activate.ps1

# Linux / macOS
source .venv/bin/activate

pip install -r backend/requirements.txt
```

*Run your setup/staging script to populate `bin/` with `llama-server` and `models/` with your chosen `.gguf` weights.*

### 3. Launch Pocket-AI

| Operating System | Launch Command / Action | Default URL |
| --- | --- | --- |
| **Windows** | Double-click `start_windows.bat` (or run from terminal) | `http://127.0.0.1:8420` |
| **Linux** | `chmod +x start_linux.sh && ./start_linux.sh` | `http://127.0.0.1:8420` |
| **macOS** | Double-click `start_mac.command` (or `./start_mac.command`) | `http://127.0.0.1:8420` |

---

## 🎯 Usage & Modes

1. **Add Documents:** Place `.pdf`, `.md`, or `.txt` files into `study_materials/` or upload them directly through the web interface.
2. **Build / Refresh Index:** Click **Re-index Materials** in the UI to chunk documents and update the local FAISS + BM25 store.
3. **Choose Answering Mode:**
   - **Standard Tutor Mode:** Blends indexed study materials with general reasoning for explanations, summaries, and practice questions.
   - **Strict Compliance Mode:** Answers *exclusively* from indexed documents with inline page citations and refuses unsupported queries.

---

## 🔌 API Reference

The local FastAPI backend runs on `http://127.0.0.1:8420` and exposes interactive docs at `/docs`:

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Check backend status, active GGUF model, and detected hardware tier |
| `POST` | `/api/chat` | Submit a prompt with optional RAG grounding and compliance flags |
| `POST` | `/api/ingest` | Trigger document parsing and FAISS/BM25 index rebuild |
| `GET` | `/api/documents` | List all indexed files inside `study_materials/` |

---

## 🧪 Running Tests

Verify hardware routing, binary resolution, and RAG refusal behavior using Python's built-in test runner:

```bash
python -m unittest discover -s tests -v
```

---

## 🤝 Contributing & Governance

- **Contributing:** Read `CONTRIBUTING.md` for development setup and strict Git hygiene rules.
- **Business Scope:** See `BUSINESSSCOPE.md` for air-gapped enterprise, education, and field-operations use cases.
- **License:** Distributed under the **MIT License**. See [LICENSE.md](LICENSE.md) for full details.
