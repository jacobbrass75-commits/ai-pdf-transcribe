export interface PageData {
  pageNumber: number
  imagePath: string
  width: number
  height: number
}

export interface PageTranscription {
  pageNumber: number
  text: string
  confidence: number
  status: 'pending' | 'transcribing' | 'completed' | 'error'
  error?: string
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

export interface DocumentState {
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

  // Citation
  citation: Citation

  // Actions
  setPdfPath: (path: string) => void
  setPages: (pages: PageData[], totalPages: number, outputDir: string) => void
  setCurrentPage: (page: number) => void
  setTranscription: (pageNumber: number, transcription: Partial<PageTranscription>) => void
  updateTranscriptionText: (pageNumber: number, text: string) => void
  setCitation: (citation: Partial<Citation>) => void
  setLoading: (isLoading: boolean, message?: string) => void
  setConversionProgress: (progress: number) => void
  reset: () => void
}
