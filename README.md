# PDF Transcriber

A native macOS desktop application that transcribes scanned PDF documents using OpenAI's GPT-4o vision model and generates Word documents with Chicago-style citations.

## Features

- **Drag & Drop PDF Upload** - Simply drag a PDF onto the app or use the file picker
- **High-Quality Conversion** - PDFs are converted to 300 DPI PNG images for optimal OCR
- **AI-Powered Transcription** - Uses GPT-4o vision to accurately transcribe handwritten and typed documents
- **Smart Markers** - Automatically marks `[illegible]`, `[redacted]`, `[unclear]`, `[signature]`, and `[stamp]` sections
- **Side-by-Side Viewer** - View the original image alongside the transcription with zoom controls
- **Editable Transcriptions** - Edit and refine AI-generated transcriptions
- **Chicago Citations** - Enter metadata and generate proper footnote and bibliography citations
- **Word Export** - Export to .docx with formatted content and citations

## Screenshots

The app features a dark theme with:
- Welcome screen for API key setup
- Upload view with drag-drop zone
- Three-tab interface: Transcribe | Citation | Export
- Page thumbnails with completion status indicators

## Requirements

- macOS 10.15 (Catalina) or later
- Node.js 18+
- GraphicsMagick and Ghostscript (for PDF processing)
- OpenAI API key with GPT-4o access

## Installation

### 1. Install System Dependencies

```bash
brew install graphicsmagick ghostscript
```

### 2. Clone and Install

```bash
git clone git@github.com:jacobbrass75-commits/ai-pdf-transcribe.git
cd ai-pdf-transcribe
npm install
```

### 3. Run in Development Mode

```bash
npm run dev
```

### 4. Build for Distribution

```bash
npm run build:mac
```

The built application will be in the `release/` directory.

## Usage

1. **First Launch** - Enter your OpenAI API key (stored securely on your device)
2. **Upload PDF** - Drag a PDF file or click "Browse Files"
3. **Transcribe** - Click "Transcribe Page" or "Transcribe All" to process pages
4. **Edit** - Review and edit transcriptions in the side-by-side viewer
5. **Add Citation** - Fill in document metadata (author, title, date, collection, etc.)
6. **Export** - Generate a Word document with transcriptions and Chicago citations

## Tech Stack

- **Electron 28** - Desktop application framework
- **React 18** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool (via electron-vite)
- **Zustand** - State management
- **OpenAI GPT-4o** - Vision AI for transcription
- **pdf2pic** - PDF to image conversion
- **docx** - Word document generation
- **electron-store** - Secure settings storage

## Project Structure

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed documentation of the codebase.

## License

MIT

## Contributing

Contributions welcome! Please read the architecture documentation before making changes.
