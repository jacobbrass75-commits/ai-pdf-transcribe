import { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { useDocumentStore } from '../../store/documentSlice'

export function DropZone() {
  const { setLoading, setPages, setPdfPath, setConversionProgress } = useDocumentStore()

  const handlePdfConversion = useCallback(async (filePath: string) => {
    setLoading(true, 'Converting PDF to images...')
    setPdfPath(filePath)
    setConversionProgress(0)

    const unsubscribe = window.electronAPI.onConvertProgress((progress) => {
      setConversionProgress(progress)
    })

    try {
      const result = await window.electronAPI.convertPdf(filePath)

      if (result.success && result.data) {
        setPages(result.data.pages, result.data.totalPages, result.data.outputDir)
      } else {
        alert(`Failed to convert PDF: ${result.error}`)
      }
    } catch (error) {
      alert(`Error converting PDF: ${error}`)
    } finally {
      unsubscribe()
      setLoading(false)
      setConversionProgress(0)
    }
  }, [setLoading, setPages, setPdfPath, setConversionProgress])

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (file && file.type === 'application/pdf') {
      // For drag-drop, we need the file path which Electron provides
      // In Electron, dropped files have a 'path' property
      const filePath = (file as File & { path?: string }).path
      if (filePath) {
        await handlePdfConversion(filePath)
      }
    }
  }, [handlePdfConversion])

  const handleBrowse = useCallback(async () => {
    const filePath = await window.electronAPI.openPdfDialog()
    if (filePath) {
      await handlePdfConversion(filePath)
    }
  }, [handlePdfConversion])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    multiple: false,
    noClick: true
  })

  return (
    <div
      {...getRootProps()}
      className={`drop-zone ${isDragActive ? 'drag-active' : ''}`}
    >
      <input {...getInputProps()} />
      <div className="drop-zone-content">
        <svg
          className="drop-zone-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path d="M7 18a4.6 4.4 0 0 1 0-9 5 4.5 0 0 1 11 2h1a3.5 3.5 0 0 1 0 7h-1" />
          <path d="M12 13v9" />
          <path d="m9 16 3-3 3 3" />
        </svg>
        <h2>Drop PDF Here</h2>
        <p>or</p>
        <button className="browse-button" onClick={handleBrowse}>
          Browse Files
        </button>
        <p className="hint">Supports scanned PDF documents</p>
      </div>
    </div>
  )
}
