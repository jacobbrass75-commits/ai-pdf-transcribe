# PDF Transcriber - Architecture Reference

This document provides a comprehensive reference for the entire codebase. It is designed to help AI assistants and developers understand the application structure, data flow, and implementation details.

---

## Table of Contents

1. [Overview](#overview)
2. [Technology Stack](#technology-stack)
3. [Directory Structure](#directory-structure)
4. [Electron Main Process](#electron-main-process)
5. [Electron Preload (IPC Bridge)](#electron-preload-ipc-bridge)
6. [Backend Services](#backend-services)
7. [React Frontend](#react-frontend)
8. [State Management](#state-management)
9. [Data Flow](#data-flow)
10. [Security Model](#security-model)
11. [Build Configuration](#build-configuration)

---

## Overview

PDF Transcriber is a native macOS Electron application that:
1. Accepts PDF files via drag-drop or file picker
2. Converts PDF pages to high-resolution PNG images (300 DPI)
3. Sends images to OpenAI GPT-4o vision API for transcription
4. Allows users to edit transcriptions and add citation metadata
5. Exports Word documents (.docx) with Chicago-style citations

The app follows Electron's security best practices with context isolation, disabled Node integration in the renderer, and a secure IPC bridge via preload scripts.

---

## Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| Desktop Framework | Electron 28 | Native app shell, file system access, native dialogs |
| Build Tool | electron-vite 2 | Fast HMR development, optimized production builds |
| UI Library | React 18 | Component-based UI |
| Language | TypeScript 5 | Type safety across main/renderer processes |
| State | Zustand 4 | Lightweight, hook-based state management |
| PDF Processing | pdf2pic 3 | Converts PDF pages to images (requires GraphicsMagick + Ghostscript) |
| AI | OpenAI GPT-4o | Vision model for document transcription |
| Document Export | docx 9 | Generates Microsoft Word documents |
| Settings Storage | electron-store 8 | Encrypted local storage for API keys |

---

## Directory Structure

```
pdf-transcription-app/
├── electron/                    # Main process code (Node.js)
│   ├── main.ts                  # Electron entry point, window creation, IPC handlers
│   ├── preload.ts               # Secure IPC bridge exposed to renderer
│   └── services/                # Backend services (run in main process)
│       ├── api-key-store.ts     # Encrypted API key storage
│       ├── pdf-converter.ts     # PDF → PNG conversion
│       ├── openai-service.ts    # GPT-4o vision API integration
│       └── docx-generator.ts    # Word document generation
├── src/                         # Renderer process code (React)
│   ├── main.tsx                 # React entry point
│   ├── App.tsx                  # Root component with routing/tabs
│   ├── App.css                  # Global styles (dark theme)
│   ├── vite-env.d.ts            # Vite type declarations
│   ├── types/                   # TypeScript interfaces
│   │   └── index.ts             # Shared type definitions
│   ├── store/                   # State management
│   │   └── documentSlice.ts     # Zustand store for document state
│   └── components/              # React components
│       ├── ApiKeySetup.tsx      # First-run API key input screen
│       ├── upload/
│       │   └── DropZone.tsx     # Drag-drop PDF upload
│       ├── viewer/
│       │   ├── SideBySideViewer.tsx    # Main viewer with image + editor
│       │   └── TranscriptionEditor.tsx # Editable transcription textarea
│       ├── metadata/
│       │   └── CitationEditor.tsx      # Chicago citation form
│       └── export/
│           └── ExportPanel.tsx         # Export summary and button
├── build/                       # Build resources
│   └── entitlements.mac.plist   # macOS code signing entitlements
├── index.html                   # HTML entry point for renderer
├── package.json                 # Dependencies and scripts
├── electron.vite.config.ts      # Vite configuration for Electron
├── tsconfig.json                # TypeScript config (renderer)
└── tsconfig.node.json           # TypeScript config (main/vite)
```

---

## Electron Main Process

### `electron/main.ts`

**Purpose**: Entry point for the Electron application. Creates the browser window and registers all IPC handlers.

**Key Functions**:

```typescript
createWindow()
```
- Creates the main BrowserWindow with:
  - Size: 1400x900 (min 1000x700)
  - `contextIsolation: true` - Security: separates preload from renderer
  - `nodeIntegration: false` - Security: no Node.js in renderer
  - `sandbox: false` - Required for file system operations in services
  - macOS styling: `titleBarStyle: 'hiddenInset'`, vibrancy effects
- In dev mode: loads `http://localhost:5173` and opens DevTools
- In production: loads `out/renderer/index.html`

**IPC Handlers**:

| Channel | Direction | Purpose |
|---------|-----------|---------|
| `pdf:convert` | Renderer → Main | Convert PDF to images |
| `pdf:convert-progress` | Main → Renderer | Progress updates (0-100%) |
| `ai:transcribe` | Renderer → Main | Transcribe a page image |
| `ai:transcribe-progress` | Main → Renderer | Transcription progress |
| `docx:export` | Renderer → Main | Generate Word document |
| `dialog:openPdf` | Renderer → Main | Open native file picker |
| `apiKey:get` | Renderer → Main | Check if API key exists |
| `apiKey:set` | Renderer → Main | Store API key |
| `apiKey:clear` | Renderer → Main | Remove API key |

---

## Electron Preload (IPC Bridge)

### `electron/preload.ts`

**Purpose**: Securely exposes main process functionality to the renderer via `contextBridge`. This is the ONLY way the renderer can communicate with the main process.

**Exposed API** (`window.electronAPI`):

```typescript
interface ElectronAPI {
  // PDF Operations
  convertPdf(pdfPath: string): Promise<ApiResult<ConversionResult>>
  onConvertProgress(callback: (progress: number) => void): () => void

  // AI Transcription
  transcribePage(imagePath: string, pageNumber: number): Promise<ApiResult<TranscriptionResult>>
  onTranscribeProgress(callback: (data: { pageNumber: number; progress: number }) => void): () => void

  // Document Export
  exportDocx(data: ExportData): Promise<ApiResult<{ filePath: string }>>

  // File Dialog
  openPdfDialog(): Promise<string | null>

  // API Key Management
  hasApiKey(): Promise<boolean>
  setApiKey(key: string): Promise<ApiResult<void>>
  clearApiKey(): Promise<ApiResult<void>>
}
```

**Security Pattern**:
- Uses `ipcRenderer.invoke()` for request/response (async, returns Promise)
- Uses `ipcRenderer.on()` for progress events with cleanup functions
- Never exposes raw `ipcRenderer` to renderer process

---

## Backend Services

### `electron/services/api-key-store.ts`

**Purpose**: Securely stores the OpenAI API key using electron-store with encryption.

```typescript
getApiKey(): string      // Returns stored key or empty string
setApiKey(key: string)   // Stores (or clears if empty) the key
hasApiKey(): boolean     // Quick check if key exists
```

**Storage**:
- File: `~/Library/Application Support/pdf-transcriber-config/config.json`
- Encrypted with hardcoded key (basic obfuscation, not military-grade)

---

### `electron/services/pdf-converter.ts`

**Purpose**: Converts PDF files to PNG images at 300 DPI.

```typescript
convertPdfToImages(
  pdfPath: string,
  onProgress?: (progress: number) => void
): Promise<ConversionResult>
```

**Process**:
1. Creates temp directory: `/tmp/pdf-transcriber/{filename}-{timestamp}/`
2. Uses `pdf2pic` library with options:
   - `density: 300` (300 DPI for high quality)
   - `format: 'png'`
   - `width: 2550, height: 3300` (8.5"x11" at 300 DPI)
3. Converts all pages in bulk
4. Returns array of page data with file paths

**Output Type**:
```typescript
interface ConversionResult {
  totalPages: number
  pages: Array<{
    pageNumber: number
    imagePath: string  // Absolute path to PNG file
    width: number
    height: number
  }>
  outputDir: string
}
```

**Dependencies**: Requires `graphicsmagick` and `ghostscript` installed via Homebrew.

---

### `electron/services/openai-service.ts`

**Purpose**: Sends page images to GPT-4o vision API for transcription.

```typescript
transcribePage(
  imagePath: string,
  apiKey: string,
  onProgress?: (progress: number) => void
): Promise<TranscriptionResult>
```

**Process**:
1. Reads image file and converts to base64
2. Sends to GPT-4o with detailed transcription prompt
3. Implements exponential backoff for rate limits (3 retries)
4. Calculates confidence score based on marker frequency

**Transcription Prompt Instructions**:
- Preserve formatting (line breaks, headers, indentation)
- Mark unclear content: `[illegible]`, `[redacted]`, `[unclear: guess]`
- Include annotations: `[signature]`, `[stamp: text]`, `[struck through: text]`
- Maintain original spelling, abbreviations, capitalization
- Preserve table structures

**Output Type**:
```typescript
interface TranscriptionResult {
  text: string       // The transcribed text
  confidence: number // 0-1 based on marker frequency
}
```

---

### `electron/services/docx-generator.ts`

**Purpose**: Generates Word documents with transcribed content and Chicago citations.

```typescript
generateDocx(
  pages: PageContent[],
  citation: Citation,
  outputPath: string
): Promise<void>
```

**Document Structure**:
1. **Header**: Title (centered, H1), author/date, source info
2. **Separator**: Gray horizontal line
3. **Page Content**: For each page:
   - "Page N" heading (H2)
   - Transcription paragraphs
   - Special markers styled in gray italic
   - Page break between pages
4. **Citations Section**:
   - "Footnote Format" with Chicago footnote citation
   - "Bibliography Format" with Chicago bibliography citation (hanging indent)

**Chicago Citation Formats**:

Footnote:
```
Author, "Title", Date, Collection, Box/Folder, Repository, Location.
```

Bibliography:
```
LastName, FirstName. "Title." Date. Collection. Box/Folder. Repository, Location.
```

---

## React Frontend

### `src/main.tsx`

**Purpose**: React entry point. Renders `<App />` into `#root` element.

---

### `src/App.tsx`

**Purpose**: Root component managing app state and navigation.

**States**:
- `hasApiKey: boolean | null` - null while loading, then true/false
- `activeTab: 'transcribe' | 'citation' | 'export'`

**Render Logic**:
1. `hasApiKey === null` → Loading spinner
2. `hasApiKey === false` → `<ApiKeySetup />` screen
3. `pages.length === 0` → `<DropZone />` upload screen
4. Otherwise → Tab-based UI with header navigation

**Header Actions**:
- Tab buttons: Transcribe | Citation | Export
- "New Document" button: Resets state
- Settings gear (in upload view): Clears API key

---

### `src/components/ApiKeySetup.tsx`

**Purpose**: First-run screen for entering OpenAI API key.

**Validation**:
- Key must not be empty
- Key must start with "sk-"

**On Success**: Calls `onComplete()` prop to update parent state.

---

### `src/components/upload/DropZone.tsx`

**Purpose**: Drag-drop zone and file picker for PDF upload.

**Features**:
- Uses `react-dropzone` for drag-drop handling
- Accepts only `.pdf` files
- Shows upload icon and "Browse Files" button
- On file select: Calls `window.electronAPI.convertPdf()`
- Shows progress bar during conversion

**Note**: In Electron, dropped files have a `.path` property with the absolute file path.

---

### `src/components/viewer/SideBySideViewer.tsx`

**Purpose**: Main viewer with image preview and transcription editor side-by-side.

**Layout**:
```
┌─────────────────────────────────────────────────┐
│ Toolbar: [← Page N of M →] [- 100% +] [Transcribe] │
├────────────────────┬────────────────────────────┤
│                    │                            │
│   Image Preview    │   Transcription Editor     │
│   (with zoom)      │   (editable textarea)      │
│                    │                            │
├────────────────────┴────────────────────────────┤
│ Page Thumbnails: [1] [2] [3] [4✓] [5!] ...      │
└─────────────────────────────────────────────────┘
```

**Controls**:
- Page navigation: Previous/Next buttons
- Zoom: -/Reset/+ buttons (0.25x to 3x)
- "Transcribe Page": Process current page
- "Transcribe All": Process all pending pages

**Thumbnail Indicators**:
- Blue border: Current page
- Green checkmark: Completed
- Red exclamation: Error

---

### `src/components/viewer/TranscriptionEditor.tsx`

**Purpose**: Displays and edits transcription for a single page.

**States Handled**:
- `undefined` → "No transcription yet" message
- `status: 'transcribing'` → Loading spinner
- `status: 'error'` → Error message
- `status: 'completed'` → Editable textarea

**Features**:
- Confidence badge (high/medium/low with color coding)
- Statistics: word count, character count, marker counts
- Collapsible "Preview with highlights" showing styled markers

**Marker Styling**:
- `[illegible]`, `[redacted]` → Red background
- `[unclear: ...]` → Orange background
- `[signature]`, `[stamp:]`, `[struck through:]` → Blue background

---

### `src/components/metadata/CitationEditor.tsx`

**Purpose**: Form for entering document metadata for Chicago citations.

**Fields**:
- Author (e.g., "John Smith")
- Document Title (e.g., "Letter to Jane Doe")
- Date (e.g., "March 15, 1923")
- Collection (e.g., "Smith Family Papers")
- Box/Folder (e.g., "Box 3, Folder 12")
- Repository (e.g., "State Historical Society")
- Location (e.g., "Madison, Wisconsin")

**Live Preview**: Shows footnote and bibliography formats updating in real-time as user types.

---

### `src/components/export/ExportPanel.tsx`

**Purpose**: Summary of document and export button.

**Displays**:
- Total pages count
- Transcribed pages count
- Pending pages count
- Warning if some pages not transcribed

**Export**:
- Opens native save dialog
- Generates .docx file
- Shows success/error message with file path

---

## State Management

### `src/store/documentSlice.ts`

**Purpose**: Zustand store managing all document state.

**State Shape**:
```typescript
interface DocumentState {
  // PDF Data
  pdfPath: string | null
  pages: PageData[]
  totalPages: number
  outputDir: string | null

  // Transcription Data
  transcriptions: Map<number, PageTranscription>

  // UI State
  currentPage: number
  isLoading: boolean
  loadingMessage: string
  conversionProgress: number

  // Citation Metadata
  citation: Citation
}
```

**Actions**:
| Action | Purpose |
|--------|---------|
| `setPdfPath(path)` | Store path to original PDF |
| `setPages(pages, total, dir)` | Initialize pages after conversion |
| `setCurrentPage(n)` | Navigate to page N |
| `setTranscription(page, data)` | Update transcription for a page |
| `updateTranscriptionText(page, text)` | Edit transcription text |
| `setCitation(partial)` | Update citation fields |
| `setLoading(bool, msg)` | Show/hide loading overlay |
| `setConversionProgress(n)` | Update progress bar (0-100) |
| `reset()` | Clear all state for new document |

---

## Data Flow

### PDF Upload Flow
```
User drops PDF
    ↓
DropZone.onDrop() extracts file.path
    ↓
window.electronAPI.convertPdf(path)
    ↓
IPC: 'pdf:convert' → main process
    ↓
pdf-converter.ts converts pages
    ↓
Progress events sent via 'pdf:convert-progress'
    ↓
Returns ConversionResult with image paths
    ↓
Store: setPages() initializes state
    ↓
UI shows SideBySideViewer
```

### Transcription Flow
```
User clicks "Transcribe Page"
    ↓
SideBySideViewer.handleTranscribe()
    ↓
Store: setTranscription(page, {status: 'transcribing'})
    ↓
window.electronAPI.transcribePage(imagePath, pageNum)
    ↓
IPC: 'ai:transcribe' → main process
    ↓
openai-service.ts calls GPT-4o API
    ↓
Returns TranscriptionResult
    ↓
Store: setTranscription(page, {text, confidence, status: 'completed'})
    ↓
TranscriptionEditor updates with text
```

### Export Flow
```
User clicks "Export as .docx"
    ↓
ExportPanel.handleExport()
    ↓
Collects completed transcriptions + citation
    ↓
window.electronAPI.exportDocx(data)
    ↓
IPC: 'docx:export' → main process
    ↓
Native save dialog opens
    ↓
docx-generator.ts creates document
    ↓
File written to selected path
    ↓
Success message shown with file path
```

---

## Security Model

### Electron Security Best Practices

1. **Context Isolation** (`contextIsolation: true`)
   - Preload script runs in isolated context
   - Renderer cannot access Electron/Node APIs directly

2. **No Node Integration** (`nodeIntegration: false`)
   - Renderer is pure browser environment
   - Cannot require Node modules

3. **Secure IPC Bridge**
   - Only whitelisted methods exposed via `contextBridge`
   - No raw `ipcRenderer` access
   - All IPC uses invoke/handle pattern (not send/on for requests)

4. **Content Security Policy** (in index.html)
   ```
   default-src 'self';
   script-src 'self';
   style-src 'self' 'unsafe-inline';
   img-src 'self' data: file:;
   ```

5. **API Key Storage**
   - Stored locally with electron-store
   - Basic encryption (not plaintext)
   - Never sent to any server except OpenAI

### Trust Boundaries

```
┌─────────────────────────────────────────────────────────┐
│ MAIN PROCESS (Trusted)                                  │
│ - Full Node.js access                                   │
│ - File system operations                                │
│ - API key storage                                       │
│ - OpenAI API calls                                      │
└────────────────────────┬────────────────────────────────┘
                         │ contextBridge (IPC)
                         │ (whitelisted methods only)
┌────────────────────────┴────────────────────────────────┐
│ RENDERER PROCESS (Untrusted)                            │
│ - React UI                                              │
│ - Can only call window.electronAPI methods              │
│ - Cannot access file system directly                    │
│ - Cannot access API keys                                │
└─────────────────────────────────────────────────────────┘
```

---

## Build Configuration

### `package.json` Scripts

| Script | Command | Purpose |
|--------|---------|---------|
| `dev` | `electron-vite dev` | Development mode with HMR |
| `build` | `electron-vite build` | Production build |
| `preview` | `electron-vite preview` | Preview production build |
| `build:mac` | `electron-vite build && electron-builder --mac` | Build macOS DMG |

### `electron.vite.config.ts`

Configures three separate Vite builds:
- **main**: `electron/main.ts` → `out/main/index.js`
- **preload**: `electron/preload.ts` → `out/preload/index.js`
- **renderer**: `src/` + `index.html` → `out/renderer/`

### electron-builder Configuration (in package.json)

```json
{
  "build": {
    "appId": "com.pdfscribe.app",
    "productName": "PDF Transcriber",
    "mac": {
      "category": "public.app-category.productivity",
      "target": [{"target": "dmg", "arch": ["universal"]}],
      "hardenedRuntime": true,
      "entitlements": "build/entitlements.mac.plist"
    }
  }
}
```

### macOS Entitlements

Required for Electron apps with hardened runtime:
- `com.apple.security.cs.allow-unsigned-executable-memory`
- `com.apple.security.cs.allow-jit`
- `com.apple.security.cs.disable-library-validation`
- `com.apple.security.files.user-selected.read-write`

---

## Future Enhancement Points

1. **Batch Processing** - Queue multiple PDFs
2. **Template System** - Save/load citation templates
3. **Export Formats** - Add PDF, Markdown, plain text export
4. **Cloud Sync** - Optional sync of transcriptions
5. **Local OCR** - Tesseract fallback when offline
6. **Multi-language** - Support non-English documents
7. **Keyboard Shortcuts** - Power user navigation
8. **Search** - Find text across all pages
9. **Undo/Redo** - Edit history for transcriptions
10. **Auto-save** - Persist work in progress

---

*This document was generated as an architectural reference for AI assistants and developers working on the PDF Transcriber application.*
