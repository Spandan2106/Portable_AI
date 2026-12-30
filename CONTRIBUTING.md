# 🤝 Contributing to Portable_AI (Pocket-AI)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE.md) [![Python 3.10+](https://img.shields.io/badge/Python-3.10%2B-blue.svg)](#) [![Offline First](https://img.shields.io/badge/Architecture-Offline%20First-brightgreen.svg)](#) [![Zero Footprint](https://img.shields.io/badge/Host%20Footprint-0%25-orange.svg)](#)

Thank you for your interest in contributing to **Portable_AI (Pocket-AI)**! Because this project is engineered for **100% air-gapped environments** and **0% host footprint**, all contributions must preserve portability, offline reliability, and clean repository hygiene.

---

## 📋 Table of Contents

- [Core Principles](#-core-principles)
- [Development Setup](#-development-setup)
- [Strict Git Hygiene Rules](#-strict-git-hygiene-rules)
- [Coding & Architecture Standards](#-coding--architecture-standards)
- [Running Tests](#-running-tests)
- [Submitting a Pull Request](#-submitting-a-pull-request)

---

## 🛡️ Core Principles

Before writing code, ensure your changes align with Pocket-AI's core guarantees:

1. **Zero Cloud Dependencies:** Never introduce runtime calls to external APIs, telemetry services, or remote CDNs in `backend/` or `frontend/`.
2. **0% Host Footprint:** Do not write configuration files, caches, or logs to global OS directories (e.g., `~/.config`, `%APPDATA%`, `/tmp`). All runtime artifacts must stay strictly inside the portable workspace directory.
3. **Cross-Platform Parity:** Changes to startup scripts or path handling must work seamlessly across **Windows**, **Linux**, and **macOS**, including relative paths when running from a removable USB drive.

---

## 🛠️ Development Setup

### 1. Fork & Clone

```bash
git clone https://github.com/<your-username>/Portable_AI.git
cd Portable_AI
```

### 2. Create a Virtual Environment

```bash
python -m venv .venv

# Windows (PowerShell)
.\.venv\Scripts\Activate.ps1

# Linux / macOS
source .venv/bin/activate
```

### 3. Install Dependencies & Stage Local Assets

```bash
pip install -r backend/requirements.txt
```

> **Note:** Populate `bin/` with your platform's `llama-server` binary and `models/` with a `.gguf` model and ONNX embedding weights (`BAAI/bge-small-en-v1.5`) before testing locally.

---

## 🚫 Strict Git Hygiene Rules

Because Pocket-AI bundles large binaries, weights, and user study files locally, **never commit runtime or personal data** to version control.

| Directory / File | Status | Reason |
| --- | --- | --- |
| `backend/`, `frontend/`, `tests/` | ✅ **Commit** | Core application source code and test suites |
| `start_windows.bat`, `start_linux.sh`, `start_mac.command` | ✅ **Commit** | Cross-platform one-click launchers |
| `bin/` | ❌ **Do Not Commit** | Platform-specific `llama.cpp` and embeddable Python binaries |
| `models/` | ❌ **Do Not Commit** | Multi-gigabyte `.gguf` LLM weights and ONNX files |
| `study_materials/` | ❌ **Do Not Commit** | Personal user PDFs, Markdown, and text documents |
| `vector_store/` | ❌ **Do Not Commit** | Generated local FAISS indices and chunk metadata |
| `data/` | ❌ **Do Not Commit** | Local chat histories, response caches, and runtime logs |

Verify `git status` before every commit to ensure `.gitignore` is respected and no binary weights or personal documents are staged.

---

## 📐 Coding & Architecture Standards

- **Backend (`backend/`):**
  - Follow **PEP 8** guidelines and use Python type hints (`typing`) for all FastAPI routes, hardware profilers, and RAG pipeline functions.
  - Keep endpoints documented so FastAPI's offline `/docs` OpenAPI schema stays accurate.

- **Frontend (`frontend/`):**
  - Keep the UI lightweight using vanilla **HTML, CSS, and JavaScript**. Avoid heavy frontend build toolchains or external font/icon CDNs that break offline functionality.

- **RAG & Citation Integrity:**
  - Any modifications to chunking, hybrid retrieval (`FastEmbed ONNX + BM25 + FAISS`), or **Strict Compliance Mode** must preserve accurate `[Source, p. X]` inline citations and refusal gates.

---

## 🧪 Running Tests

All pull requests must pass the existing unit test suite and include new tests for added features or bug fixes.

```bash
python -m unittest discover -s tests -v
```

Ensure tests cover:

- Hardware tier detection and model routing fallbacks.
- Cross-platform binary resolution (`bin/`).
- RAG retrieval accuracy and Strict Compliance refusal behavior.

---

## 🚀 Submitting a Pull Request

1. Create a descriptive branch from `main`:

```bash
git checkout -b feat/your-feature-name
```

Or:

```bash
git checkout -b fix/issue-description
```

2. Make your changes and verify `python -m unittest discover -s tests -v` passes with zero errors.

3. Run `git status` to double-check that no runtime folders (`bin/`, `models/`, `vector_store/`, `data/`, `study_materials/`) are tracked.

4. Push your branch and open a **Pull Request** against `main` with a clear summary of:

   - **What changed** and **why**
   - **OS/Hardware tested** (e.g., Windows 11 / Ubuntu 24.04 / macOS, CPU/VRAM tier)
   - **Screenshots or API output** (if modifying `frontend/` or `backend/` endpoints)

---

**Thank you for helping make Portable_AI (Pocket-AI) better!**
