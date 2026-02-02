import { contextBridge, ipcRenderer } from 'electron'

// Type definitions for the exposed API
export interface PageData {
  pageNumber: number
  imagePath: string
  width: number
  height: number
}

export interface ConversionResult {
  totalPages: number
  pages: PageData[]
  outputDir: string
}

export interface TranscriptionResult {
  text: string
  confidence: number
}

export interface Citation {
  author: string
  title: string
  date: string
  collection: string
  boxFolder: string
  repository: string
  location: string
}

export interface ExportData {
  pages: Array<{ pageNumber: number; transcription: string }>
  citation: Citation
}

export interface ApiResult<T> {
  success: boolean
  data?: T
  error?: string
}

// Expose protected methods that allow the renderer process to use
// ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // PDF Operations
  convertPdf: (pdfPath: string): Promise<ApiResult<ConversionResult>> =>
    ipcRenderer.invoke('pdf:convert', pdfPath),

  onConvertProgress: (callback: (progress: number) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, progress: number) => callback(progress)
    ipcRenderer.on('pdf:convert-progress', handler)
    return () => ipcRenderer.removeListener('pdf:convert-progress', handler)
  },

  // AI Transcription
  transcribePage: (imagePath: string, pageNumber: number): Promise<ApiResult<TranscriptionResult>> =>
    ipcRenderer.invoke('ai:transcribe', imagePath, pageNumber),

  onTranscribeProgress: (callback: (data: { pageNumber: number; progress: number }) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, data: { pageNumber: number; progress: number }) => callback(data)
    ipcRenderer.on('ai:transcribe-progress', handler)
    return () => ipcRenderer.removeListener('ai:transcribe-progress', handler)
  },

  // Document Export
  exportDocx: (data: ExportData): Promise<ApiResult<{ filePath: string }>> =>
    ipcRenderer.invoke('docx:export', data),

  // File Dialog
  openPdfDialog: (): Promise<string | null> =>
    ipcRenderer.invoke('dialog:openPdf'),

  // API Key Management
  hasApiKey: (): Promise<boolean> =>
    ipcRenderer.invoke('apiKey:get'),

  setApiKey: (key: string): Promise<ApiResult<void>> =>
    ipcRenderer.invoke('apiKey:set', key),

  clearApiKey: (): Promise<ApiResult<void>> =>
    ipcRenderer.invoke('apiKey:clear')
})

// Type declaration for renderer
declare global {
  interface Window {
    electronAPI: {
      convertPdf: (pdfPath: string) => Promise<ApiResult<ConversionResult>>
      onConvertProgress: (callback: (progress: number) => void) => () => void
      transcribePage: (imagePath: string, pageNumber: number) => Promise<ApiResult<TranscriptionResult>>
      onTranscribeProgress: (callback: (data: { pageNumber: number; progress: number }) => void) => () => void
      exportDocx: (data: ExportData) => Promise<ApiResult<{ filePath: string }>>
      openPdfDialog: () => Promise<string | null>
      hasApiKey: () => Promise<boolean>
      setApiKey: (key: string) => Promise<ApiResult<void>>
      clearApiKey: () => Promise<ApiResult<void>>
    }
  }
}
