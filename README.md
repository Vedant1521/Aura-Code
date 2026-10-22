# Aura Code (Tab Completion)

[![VS Code Extension](https://img.shields.io/badge/VS%20Code-Extension-007ACC?logo=visual-studio-code&logoColor=white)](https://marketplace.visualstudio.com/)
[![Language: TypeScript](https://img.shields.io/badge/Language-TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tree-Sitter WASM](https://img.shields.io/badge/AST%20Engine-Tree--Sitter%20WASM-4A90E2)](https://github.com/tree-sitter/tree-sitter)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**Aura Code** is a high-performance, context-aware AI inline code completion engine for Visual Studio Code. Unlike conventional auto-completion tools that merely insert text at the cursor boundary, Aura Code performs **intelligent replacement-style editing**—capable of fixing typos, completing partial expressions, refactoring statement heads, and rewriting code blocks in-place.

Powered by WebAssembly-based AST parsing, language server protocol (LSP) indexing, real-time developer intent tracking, and sub-millisecond deduplication, Aura Code delivers fast, accurate, and non-redundant completions directly inside your workflow.

---

## ⚡ Key Highlights & Architecture

```
                                  [ User Keystroke ]
                                           │
                                           ▼
                            [ 1. Continuation Prediction ] ──── (Match?) ───► [ Local Ghost Text ]
                                           │ (No)
                                           ▼
                              [ 2. Cache Validation ]     ──── (Hit?)   ───► [ Replay Cached Edit ]
                                (Hash + Intent State)
                                           │ (Miss)
                                           ▼
 ┌──────────────────────────────── 3. Context Gathering ────────────────────────────────┐
 │                                                                                      │
 │  ┌──────────────────────┐  ┌──────────────────────┐  ┌────────────────────────────┐  │
 │  │ Tree-Sitter AST WASM │  │ Cross-File LSP Index │  │   Real-Time Intent Stream  │  │
 │  │ • Statement Boundary │  │ • Symbol Resolution  │  │ • Keystrokes & Edits (35)  │  │
 │  │ • Scoped Prefix (AST)│  │ • Type Signatures    │  │ • Acceptance / Rejections  │  │
 │  │ • Suffix Anchors     │  │ • Import Scopes      │  │ • MD5 Context Hash         │  │
 │  └──────────────────────┘  └──────────────────────┘  └────────────────────────────┘  │
 └─────────────────────────────────────────┬────────────────────────────────────────────┘
                                           │
                                           ▼
                           [ 4. Prompt & Budget Engine ]
                             (15k-Token Window Manager)
                                           │
                                           ▼
                         [ 5. LLM Streaming Generation ]
                       (OpenRouter / Groq / Fireworks AI)
                                           │
                                           ▼
                         [ 6. Multi-Stage Deduplication ]
                        • Lookbehind History Overlap Check
                        • Structural Lookahead Levenshtein
                        • Trailing Syntax / Bracket Match
                                           │
                                           ▼
                       [ 7. Minimal Diff & Replacement ]
                        • Compute Precise Character Delta
                        • Red Strikethrough Deletion UI
                        • Non-Blocking Ghost Text Render
                                           │
                                           ▼
                                    [ Tab / Escape ]
```

---

## 🚀 Features

- **Replacement-Style In-Line Edits**: Computes a minimal character diff between existing code and the generated suggestion. Any obsolete characters are highlighted with a red strikethrough decoration before being replaced upon acceptance.
- **Tree-Sitter AST Analysis via WebAssembly**: Native WASM grammars provide near-instant syntax boundary identification, enclosing scope extraction, and declaration queries without thread locking.
- **Cross-File Context via LSP**: Automatically indexes workspace symbols, tracks import paths, resolves aliases, and extracts interface/type signatures to enrich prompt context across files.
- **Real-Time Developer Intent Tracking**: Monitors recent edits, typing cadence, paste events, and recent acceptance/rejection actions (retaining up to 35 past operations) so the AI anticipates your intended trajectory.
- **Three-Tier Deduplication Pipeline**: Eliminates redundant suggestions using lookbehind suppression, structural Levenshtein overlap filtering, and trailing delimiter matching in under **9.6 microseconds**.
- **Continuation Prediction**: When you keep typing characters that match a pending suggestion, Aura Code instantly shifts and updates the ghost text locally without triggering redundant API calls.
- **Frequency-Age Bounded Caching**: Employs a custom LFU-like eviction score (`score = accessCount / age`) to maintain an optimal 82%+ cache hit-rate under Zipfian access distributions while strictly enforcing memory bounds.
- **15k Token Budget Allocation**: Rigorously portions context windows across system prompts (1,000 tokens), file context (6,000 tokens), imported signatures (3,000 tokens), intent history (1,500 tokens), and generation space (3,000 tokens).
- **Multi-Provider LLM Streaming**: Native support for OpenRouter, Groq, and Fireworks AI with automatic fallback and configurable model backends.

---

## 📊 Measured Benchmark Metrics

All performance metrics below are **physically benchmarked and verified** within the `benchmarks/` test suite on standard consumer hardware:

| Subsystem | Metric | Measured Value | Benchmark Script | Architectural Significance |
| :--- | :--- | :--- | :--- | :--- |
| **AST Parser** | Steady-State Throughput | **131,699 lines/sec** | [`benchmarks/ast.js`](file:///C:/Projects%20Placements/tab-completion/tab_completion/benchmarks/ast.js) | Native WASM parsing amortizes cross-boundary overhead; symbol extraction takes < 1.9 ms for 1,000 declarations. |
| **Deduplication Engine** | Verification Latency | **9.525 μs / check** | [`benchmarks/deduplication.js`](file:///C:/Projects%20Placements/tab-completion/tab_completion/benchmarks/deduplication.js) | Three-stage check catches 100% of duplicate suggestions with zero perceptible latency on the UI thread. |
| **Import Analyzer** | Multi-Language Parsing | **287,948 lines/sec** | [`benchmarks/imports.js`](file:///C:/Projects%20Placements/tab-completion/tab_completion/benchmarks/imports.js) | Fast regex-based parser extracts local aliases, destructured imports, and scopes across 5 distinct grammar families. |
| **Bounded Cache** | Hit-Rate & Retrieval | **82.02% hit rate** (5.9 μs) | [`benchmarks/cache.js`](file:///C:/Projects%20Placements/tab-completion/tab_completion/benchmarks/cache.js) | Frequency-age score preserves hot keys under power-law access patterns while enforcing a strict memory footprint. |

---

## 🌐 Supported Languages

Aura Code includes built-in WASM Tree-Sitter grammars and specialized import/signature analyzers for:

| Language | AST Parsing | Import Scoping | Signature Extraction |
| :--- | :---: | :---: | :---: |
| **TypeScript (`.ts`)** | ✅ | ✅ | ✅ |
| **TypeScript React (`.tsx`)** | ✅ | ✅ | ✅ |
| **JavaScript (`.js`, `.jsx`)** | ✅ | ✅ | ✅ |
| **Python (`.py`)** | ✅ | ✅ | ✅ |
| **Rust (`.rs`)** | ✅ | ✅ | ✅ |
| **Go (`.go`)** | ✅ | ✅ | ✅ |
| **Java (`.java`)** | ✅ | ✅ | ✅ |
| **C (`.c`, `.h`)** | ✅ | ✅ | ✅ |
| **C++ (`.cpp`, `.hpp`, `.cc`)** | ✅ | ✅ | ✅ |

---

## ⌨️ Keybindings

| Shortcut | Command | Action |
| :--- | :--- | :--- |
| <kbd>Tab</kbd> | `tab-completion.acceptCompletion` | Accepts the current suggestion, replaces obsolete text in the replacement region, and advances cursor. *(Falls back to standard indentation if no suggestion is active).* |
| <kbd>Esc</kbd> | `tab-completion.rejectCompletion` | Rejects the suggestion, clears deletion decorations, and logs rejection to the intent tracker. |

---

## ⚙️ Configuration Reference

Configure Aura Code through VS Code Settings (`Ctrl+,` or `Cmd+,`) or via `.vscode/settings.json`:

| Setting Key | Default | Description |
| :--- | :--- | :--- |
| `tab-completion.openrouterApiKey` | `""` | OpenRouter API key *(Default provider if provided)*. |
| `tab-completion.groqApiKey` | `""` | Groq API key *(Ultra-fast inference provider)*. |
| `tab-completion.fireworksApiKey` | `""` | Fireworks AI API key. |
| `tab-completion.model` | `"qwen/qwen3-32"` | AI completion model identifier. |
| `tab-completion.maxTokens` | `500` | Max tokens generated per completion request (50–5,000). |
| `tab-completion.completionCacheMaxEntries` | `100` | Maximum number of cached completion edits (10–1,000). |
| `tab-completion.completionCacheTtlMs` | `30000` | Time-to-live for cached completions in milliseconds (5,000–120,000). |
| `tab-completion.lspCacheMaxEntries` | `100` | Maximum number of cached cross-file LSP symbol entries. |

---

## 📦 Getting Started

### Prerequisites

- **VS Code**: Version `^1.109.0` or higher
- **Node.js**: `v20.x` or `v22.x`
- **npm**: `v10.x` or higher
- An API key for **OpenRouter**, **Groq**, or **Fireworks AI**

### Installation & Local Setup

1. **Clone the Repository**:
   ```bash
   git clone https://github.com/Vedant1521/Aura-Code.git
   cd Aura-Code
   ```

2. **Install Dependencies & Fetch WASM Grammars**:
   ```bash
   npm install
   ```
   *(The `postinstall` script automatically fetches and packages the pre-built WebAssembly grammar binaries into `grammars/`)*.

3. **Compile Source Code**:
   ```bash
   npm run compile
   ```

4. **Launch Extension**:
   - Open the directory in VS Code: `code .`
   - Press <kbd>F5</kbd> to launch the **Extension Development Host**.

5. **Configure API Key**:
   - In the Extension Development Host window, open VS Code Settings.
   - Search for `tab-completion` and paste your API key (e.g., `tab-completion.openrouterApiKey` or `tab-completion.groqApiKey`).
   - Open any file in a supported language and start typing!

---

## 🛠️ Repository Structure

```
.
├── benchmarks/                     # Micro-benchmark test suite & validation reports
│   ├── ast.js                      # Tree-Sitter WASM parsing & declaration throughput
│   ├── cache.js                    # BoundedCache eviction policy & hit-rate benchmark
│   ├── deduplication.js            # 3-tier deduplication latency & suppression accuracy
│   ├── imports.js                  # Multi-language import parsing benchmark
│   └── docs/                       # Physical benchmark documentation
├── grammars/                       # Precompiled WebAssembly grammar files (.wasm)
├── scripts/
│   └── download-grammar.js         # Grammar extraction & setup script
├── src/
│   ├── extension.ts                # Extension activation, lifecycle & command registry
│   ├── api/
│   │   └── apiClient.ts            # Multi-provider streaming HTTP client
│   ├── cache/
│   │   ├── boundedCache.ts         # Generic frequency-age eviction cache
│   │   └── completionCache.ts      # Position- & context-keyed completion cache
│   ├── providers/
│   │   └── inlineCompletionProvider.ts # VS Code InlineCompletionItemProvider
│   ├── services/
│   │   ├── astAnalysis.ts          # AST statement traversal & signature discovery
│   │   ├── astService.ts           # Web-Tree-Sitter runtime lifecycle manager
│   │   ├── configurationService.ts # Dynamic VS Code configuration subscriber
│   │   ├── contextGatherer.ts      # Multi-stage context aggregator
│   │   ├── deduplicationService.ts # 3-stage redundancy suppression pipeline
│   │   ├── intentTracker.ts        # Keystroke, edit & intent trajectory recorder
│   │   ├── lspService.ts           # Workspace symbol indexer via LSP queries
│   │   ├── promptBuilder.ts        # 15k token budget allocator & prompt builder
│   │   ├── contextStages/
│   │   │   ├── localDependencyResolver.ts # Same-file identifier & symbol resolution
│   │   │   ├── prefixStage.ts      # Scoped prefix synthesis (imports + signatures)
│   │   │   ├── replacementRegionStage.ts # AST statement replacement boundary computation
│   │   │   └── suffixStage.ts      # Structural suffix extraction
│   │   └── crossFile/
│   │       ├── crossFileService.ts # Cross-file symbol orchestrator
│   │       ├── referenceExtractor.ts # Unresolved identifier scanner
│   │       ├── signatureProvider.ts# AST-based cross-file signature cache
│   │       └── symbolIndex.ts      # Workspace symbol index
│   ├── ui/
│   │   └── deletionDecoration.ts   # Red strikethrough replacement UI decoration
│   └── utils/
│       ├── importAnalysis.ts       # Multi-language regex import scanner
│       ├── languageUtils.ts        # Levenshtein distance & syntax helpers
│       └── types.ts                # TypeScript domain models & interfaces
├── package.json
└── tsconfig.json
```

---

## 🧪 Development & Testing

```bash
# Compile TypeScript to JavaScript
npm run compile

# Run compilation in watch mode
npm run watch

# Run ESLint validation
npm run lint

# Run the benchmark test suite
node benchmarks/ast.js
node benchmarks/deduplication.js
node benchmarks/imports.js
node benchmarks/cache.js
```

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
