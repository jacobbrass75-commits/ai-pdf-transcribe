import { useState, useCallback } from 'react'
import { useDocumentStore } from '../../store/documentSlice'
import { TranscriptionEditor } from './TranscriptionEditor'

export function SideBySideViewer() {
  const {
    pages,
    currentPage,
    totalPages,
    setCurrentPage,
    transcriptions,
    setTranscription,
    setLoading
  } = useDocumentStore()

  const [zoom, setZoom] = useState(1)
  const [isTranscribing, setIsTranscribing] = useState(false)

  const currentPageData = pages.find((p) => p.pageNumber === currentPage)
  const currentTranscription = transcriptions.get(currentPage)

  const handleTranscribe = useCallback(async () => {
    if (!currentPageData || isTranscribing) return

    setIsTranscribing(true)
    setTranscription(currentPage, { status: 'transcribing' })

    try {
      const result = await window.electronAPI.transcribePage(
        currentPageData.imagePath,
        currentPage
      )

      if (result.success && result.data) {
        setTranscription(currentPage, {
          text: result.data.text,
          confidence: result.data.confidence,
          status: 'completed'
        })
      } else {
        setTranscription(currentPage, {
          status: 'error',
          error: result.error
        })
      }
    } catch (error) {
      setTranscription(currentPage, {
        status: 'error',
        error: String(error)
      })
    } finally {
      setIsTranscribing(false)
    }
  }, [currentPageData, currentPage, isTranscribing, setTranscription])

  const handleTranscribeAll = useCallback(async () => {
    setLoading(true, 'Transcribing all pages...')

    for (const page of pages) {
      const transcription = transcriptions.get(page.pageNumber)
      if (transcription?.status === 'completed') continue

      setTranscription(page.pageNumber, { status: 'transcribing' })

      try {
        const result = await window.electronAPI.transcribePage(
          page.imagePath,
          page.pageNumber
        )

        if (result.success && result.data) {
          setTranscription(page.pageNumber, {
            text: result.data.text,
            confidence: result.data.confidence,
            status: 'completed'
          })
        } else {
          setTranscription(page.pageNumber, {
            status: 'error',
            error: result.error
          })
        }
      } catch (error) {
        setTranscription(page.pageNumber, {
          status: 'error',
          error: String(error)
        })
      }
    }

    setLoading(false)
  }, [pages, transcriptions, setTranscription, setLoading])

  const handlePrevPage = () => setCurrentPage(currentPage - 1)
  const handleNextPage = () => setCurrentPage(currentPage + 1)

  const handleZoomIn = () => setZoom((z) => Math.min(z + 0.25, 3))
  const handleZoomOut = () => setZoom((z) => Math.max(z - 0.25, 0.25))
  const handleZoomReset = () => setZoom(1)

  if (!currentPageData) {
    return <div className="viewer-empty">No page selected</div>
  }

  return (
    <div className="side-by-side-viewer">
      {/* Toolbar */}
      <div className="viewer-toolbar">
        <div className="toolbar-section">
          <button
            onClick={handlePrevPage}
            disabled={currentPage <= 1}
            title="Previous Page"
          >
            ←
          </button>
          <span className="page-indicator">
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={handleNextPage}
            disabled={currentPage >= totalPages}
            title="Next Page"
          >
            →
          </button>
        </div>

        <div className="toolbar-section">
          <button onClick={handleZoomOut} title="Zoom Out">−</button>
          <button onClick={handleZoomReset} title="Reset Zoom">
            {Math.round(zoom * 100)}%
          </button>
          <button onClick={handleZoomIn} title="Zoom In">+</button>
        </div>

        <div className="toolbar-section">
          <button
            className="transcribe-button"
            onClick={handleTranscribe}
            disabled={isTranscribing || currentTranscription?.status === 'transcribing'}
          >
            {currentTranscription?.status === 'transcribing'
              ? 'Transcribing...'
              : currentTranscription?.status === 'completed'
              ? 'Re-transcribe Page'
              : 'Transcribe Page'}
          </button>
          <button
            className="transcribe-all-button"
            onClick={handleTranscribeAll}
          >
            Transcribe All
          </button>
        </div>
      </div>

      {/* Split View */}
      <div className="viewer-content">
        {/* Image Panel */}
        <div className="image-panel">
          <div className="image-container" style={{ transform: `scale(${zoom})` }}>
            <img
              src={`file://${currentPageData.imagePath}`}
              alt={`Page ${currentPage}`}
              draggable={false}
            />
          </div>
        </div>

        {/* Transcription Panel */}
        <div className="transcription-panel">
          <TranscriptionEditor
            pageNumber={currentPage}
            transcription={currentTranscription}
          />
        </div>
      </div>

      {/* Page Thumbnails */}
      <div className="page-thumbnails">
        {pages.map((page) => {
          const trans = transcriptions.get(page.pageNumber)
          return (
            <div
              key={page.pageNumber}
              className={`thumbnail ${page.pageNumber === currentPage ? 'active' : ''} ${trans?.status || ''}`}
              onClick={() => setCurrentPage(page.pageNumber)}
            >
              <img
                src={`file://${page.imagePath}`}
                alt={`Thumbnail ${page.pageNumber}`}
              />
              <span className="thumbnail-number">{page.pageNumber}</span>
              {trans?.status === 'completed' && <span className="thumbnail-check">✓</span>}
              {trans?.status === 'error' && <span className="thumbnail-error">!</span>}
            </div>
          )
        })}
      </div>
    </div>
  )
}
