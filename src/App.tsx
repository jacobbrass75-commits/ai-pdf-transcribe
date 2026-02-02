import { useState, useEffect, useCallback } from 'react'
import { useDocumentStore } from './store/documentSlice'
import { DropZone } from './components/upload/DropZone'
import { SideBySideViewer } from './components/viewer/SideBySideViewer'
import { CitationEditor } from './components/metadata/CitationEditor'
import { ExportPanel } from './components/export/ExportPanel'
import { ApiKeySetup } from './components/ApiKeySetup'
import './App.css'

type Tab = 'transcribe' | 'citation' | 'export'

function App() {
  const { pages, isLoading, loadingMessage, conversionProgress, reset } = useDocumentStore()
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null)
  const [activeTab, setActiveTab] = useState<Tab>('transcribe')

  useEffect(() => {
    window.electronAPI.hasApiKey().then(setHasApiKey)
  }, [])

  const handleApiKeyComplete = useCallback(() => {
    setHasApiKey(true)
  }, [])

  const handleNewDocument = useCallback(() => {
    reset()
  }, [reset])

  const handleClearApiKey = useCallback(async () => {
    await window.electronAPI.clearApiKey()
    setHasApiKey(false)
    reset()
  }, [reset])

  // Loading state check
  if (hasApiKey === null) {
    return (
      <div className="app loading-screen">
        <div className="spinner" />
        <p>Loading...</p>
      </div>
    )
  }

  // API Key Setup
  if (!hasApiKey) {
    return <ApiKeySetup onComplete={handleApiKeyComplete} />
  }

  // No document loaded
  if (pages.length === 0) {
    return (
      <div className="app">
        <header className="app-header">
          <h1>PDF Transcriber</h1>
          <button className="settings-button" onClick={handleClearApiKey} title="Change API Key">
            ⚙
          </button>
        </header>
        <main className="app-main upload-view">
          {isLoading ? (
            <div className="loading-overlay">
              <div className="spinner" />
              <p>{loadingMessage}</p>
              {conversionProgress > 0 && (
                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{ width: `${conversionProgress}%` }}
                  />
                </div>
              )}
            </div>
          ) : (
            <DropZone />
          )}
        </main>
      </div>
    )
  }

  // Document loaded - main view
  return (
    <div className="app">
      <header className="app-header">
        <h1>PDF Transcriber</h1>
        <nav className="app-tabs">
          <button
            className={activeTab === 'transcribe' ? 'active' : ''}
            onClick={() => setActiveTab('transcribe')}
          >
            Transcribe
          </button>
          <button
            className={activeTab === 'citation' ? 'active' : ''}
            onClick={() => setActiveTab('citation')}
          >
            Citation
          </button>
          <button
            className={activeTab === 'export' ? 'active' : ''}
            onClick={() => setActiveTab('export')}
          >
            Export
          </button>
        </nav>
        <div className="header-actions">
          <button className="new-doc-button" onClick={handleNewDocument}>
            New Document
          </button>
        </div>
      </header>

      <main className="app-main">
        {isLoading && (
          <div className="loading-overlay">
            <div className="spinner" />
            <p>{loadingMessage}</p>
          </div>
        )}

        {activeTab === 'transcribe' && <SideBySideViewer />}
        {activeTab === 'citation' && <CitationEditor />}
        {activeTab === 'export' && <ExportPanel />}
      </main>
    </div>
  )
}

export default App
