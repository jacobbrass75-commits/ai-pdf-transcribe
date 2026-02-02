import { create } from 'zustand'
import type { DocumentState, PageData, PageTranscription, Citation } from '../types'

const initialCitation: Citation = {
  author: '',
  title: '',
  date: '',
  collection: '',
  boxFolder: '',
  repository: '',
  location: ''
}

export const useDocumentStore = create<DocumentState>((set, get) => ({
  // Initial State
  pdfPath: null,
  pages: [],
  totalPages: 0,
  outputDir: null,
  transcriptions: new Map(),
  currentPage: 1,
  isLoading: false,
  loadingMessage: '',
  conversionProgress: 0,
  citation: { ...initialCitation },

  // Actions
  setPdfPath: (path) => set({ pdfPath: path }),

  setPages: (pages, totalPages, outputDir) => {
    const transcriptions = new Map<number, PageTranscription>()
    pages.forEach((page) => {
      transcriptions.set(page.pageNumber, {
        pageNumber: page.pageNumber,
        text: '',
        confidence: 0,
        status: 'pending'
      })
    })
    set({ pages, totalPages, outputDir, transcriptions, currentPage: 1 })
  },

  setCurrentPage: (page) => {
    const { totalPages } = get()
    if (page >= 1 && page <= totalPages) {
      set({ currentPage: page })
    }
  },

  setTranscription: (pageNumber, transcription) => {
    const { transcriptions } = get()
    const existing = transcriptions.get(pageNumber)
    const updated = new Map(transcriptions)
    updated.set(pageNumber, {
      pageNumber,
      text: '',
      confidence: 0,
      status: 'pending',
      ...existing,
      ...transcription
    })
    set({ transcriptions: updated })
  },

  updateTranscriptionText: (pageNumber, text) => {
    const { transcriptions } = get()
    const existing = transcriptions.get(pageNumber)
    if (existing) {
      const updated = new Map(transcriptions)
      updated.set(pageNumber, { ...existing, text })
      set({ transcriptions: updated })
    }
  },

  setCitation: (citation) =>
    set((state) => ({
      citation: { ...state.citation, ...citation }
    })),

  setLoading: (isLoading, message = '') =>
    set({ isLoading, loadingMessage: message }),

  setConversionProgress: (progress) => set({ conversionProgress: progress }),

  reset: () =>
    set({
      pdfPath: null,
      pages: [],
      totalPages: 0,
      outputDir: null,
      transcriptions: new Map(),
      currentPage: 1,
      isLoading: false,
      loadingMessage: '',
      conversionProgress: 0,
      citation: { ...initialCitation }
    })
}))
