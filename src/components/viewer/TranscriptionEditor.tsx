import { useCallback, useMemo } from 'react'
import { useDocumentStore } from '../../store/documentSlice'
import type { PageTranscription } from '../../types'

interface TranscriptionEditorProps {
  pageNumber: number
  transcription: PageTranscription | undefined
}

export function TranscriptionEditor({ pageNumber, transcription }: TranscriptionEditorProps) {
  const { updateTranscriptionText } = useDocumentStore()

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      updateTranscriptionText(pageNumber, e.target.value)
    },
    [pageNumber, updateTranscriptionText]
  )

  const stats = useMemo(() => {
    if (!transcription?.text) return null

    const text = transcription.text
    const wordCount = text.split(/\s+/).filter(Boolean).length
    const charCount = text.length
    const illegibleCount = (text.match(/\[illegible\]/g) || []).length
    const unclearCount = (text.match(/\[unclear:/g) || []).length
    const redactedCount = (text.match(/\[redacted\]/g) || []).length

    return { wordCount, charCount, illegibleCount, unclearCount, redactedCount }
  }, [transcription?.text])

  const highlightedPreview = useMemo(() => {
    if (!transcription?.text) return null

    return transcription.text.split(/(\[(?:illegible|redacted|unclear:[^\]]+|signature[^\]]*|stamp:[^\]]*|struck through:[^\]]*)\])/g)
      .map((part, i) => {
        if (part.match(/^\[(?:illegible|redacted)/)) {
          return <span key={i} className="marker marker-illegible">{part}</span>
        }
        if (part.match(/^\[unclear:/)) {
          return <span key={i} className="marker marker-unclear">{part}</span>
        }
        if (part.match(/^\[(?:signature|stamp:|struck through:)/)) {
          return <span key={i} className="marker marker-annotation">{part}</span>
        }
        return part
      })
  }, [transcription?.text])

  if (!transcription) {
    return (
      <div className="transcription-editor empty">
        <p>No transcription yet. Click "Transcribe Page" to start.</p>
      </div>
    )
  }

  if (transcription.status === 'transcribing') {
    return (
      <div className="transcription-editor loading">
        <div className="spinner" />
        <p>Transcribing page {pageNumber}...</p>
        <p className="hint">This may take a moment</p>
      </div>
    )
  }

  if (transcription.status === 'error') {
    return (
      <div className="transcription-editor error">
        <p className="error-message">Error: {transcription.error}</p>
        <p>Click "Transcribe Page" to try again.</p>
      </div>
    )
  }

  return (
    <div className="transcription-editor">
      <div className="editor-header">
        <h3>Transcription</h3>
        {transcription.confidence > 0 && (
          <span
            className={`confidence ${
              transcription.confidence > 0.8 ? 'high' : transcription.confidence > 0.6 ? 'medium' : 'low'
            }`}
          >
            {Math.round(transcription.confidence * 100)}% confidence
          </span>
        )}
      </div>

      <textarea
        className="transcription-textarea"
        value={transcription.text}
        onChange={handleChange}
        placeholder="Transcription will appear here..."
        spellCheck={false}
      />

      {stats && (
        <div className="editor-stats">
          <span>{stats.wordCount} words</span>
          <span>{stats.charCount} characters</span>
          {stats.illegibleCount > 0 && (
            <span className="stat-marker">{stats.illegibleCount} illegible</span>
          )}
          {stats.unclearCount > 0 && (
            <span className="stat-marker">{stats.unclearCount} unclear</span>
          )}
          {stats.redactedCount > 0 && (
            <span className="stat-marker">{stats.redactedCount} redacted</span>
          )}
        </div>
      )}

      {highlightedPreview && (
        <details className="preview-section">
          <summary>Preview with highlights</summary>
          <div className="highlighted-preview">{highlightedPreview}</div>
        </details>
      )}
    </div>
  )
}
