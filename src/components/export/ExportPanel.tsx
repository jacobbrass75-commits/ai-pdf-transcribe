import { useState, useCallback, useMemo } from 'react'
import { useDocumentStore } from '../../store/documentSlice'

export function ExportPanel() {
  const { pages, transcriptions, citation } = useDocumentStore()
  const [isExporting, setIsExporting] = useState(false)
  const [exportResult, setExportResult] = useState<{ success: boolean; message: string } | null>(null)

  const completedPages = useMemo(() => {
    return pages.filter((page) => {
      const trans = transcriptions.get(page.pageNumber)
      return trans?.status === 'completed' && trans.text.trim().length > 0
    })
  }, [pages, transcriptions])

  const canExport = completedPages.length > 0

  const handleExport = useCallback(async () => {
    if (!canExport || isExporting) return

    setIsExporting(true)
    setExportResult(null)

    try {
      const exportData = {
        pages: completedPages.map((page) => ({
          pageNumber: page.pageNumber,
          transcription: transcriptions.get(page.pageNumber)!.text
        })),
        citation
      }

      const result = await window.electronAPI.exportDocx(exportData)

      if (result.success && result.data) {
        setExportResult({
          success: true,
          message: `Document saved to: ${result.data.filePath}`
        })
      } else {
        setExportResult({
          success: false,
          message: result.error || 'Export failed'
        })
      }
    } catch (error) {
      setExportResult({
        success: false,
        message: String(error)
      })
    } finally {
      setIsExporting(false)
    }
  }, [canExport, isExporting, completedPages, transcriptions, citation])

  return (
    <div className="export-panel">
      <h2>Export Document</h2>

      <div className="export-summary">
        <div className="summary-item">
          <span className="label">Total Pages:</span>
          <span className="value">{pages.length}</span>
        </div>
        <div className="summary-item">
          <span className="label">Transcribed:</span>
          <span className="value">{completedPages.length}</span>
        </div>
        <div className="summary-item">
          <span className="label">Pending:</span>
          <span className="value">{pages.length - completedPages.length}</span>
        </div>
      </div>

      {pages.length > completedPages.length && (
        <div className="export-warning">
          Note: {pages.length - completedPages.length} page(s) have not been transcribed
          and will not be included in the export.
        </div>
      )}

      <div className="export-actions">
        <button
          className="export-button"
          onClick={handleExport}
          disabled={!canExport || isExporting}
        >
          {isExporting ? 'Exporting...' : 'Export as .docx'}
        </button>
      </div>

      {exportResult && (
        <div className={`export-result ${exportResult.success ? 'success' : 'error'}`}>
          {exportResult.message}
        </div>
      )}

      <div className="export-info">
        <h3>Export includes:</h3>
        <ul>
          <li>Document header with title and metadata</li>
          <li>Transcribed content for each page</li>
          <li>Chicago-style citations (footnote and bibliography)</li>
          <li>Special markers highlighted in gray italic</li>
        </ul>
      </div>
    </div>
  )
}
