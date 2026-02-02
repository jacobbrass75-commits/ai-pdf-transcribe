import { useState, useCallback } from 'react'

interface ApiKeySetupProps {
  onComplete: () => void
}

export function ApiKeySetup({ onComplete }: ApiKeySetupProps) {
  const [apiKey, setApiKey] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault()

    if (!apiKey.trim()) {
      setError('Please enter an API key')
      return
    }

    if (!apiKey.startsWith('sk-')) {
      setError('Invalid API key format. OpenAI keys start with "sk-"')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const result = await window.electronAPI.setApiKey(apiKey.trim())

      if (result.success) {
        onComplete()
      } else {
        setError(result.error || 'Failed to save API key')
      }
    } catch (err) {
      setError(String(err))
    } finally {
      setIsLoading(false)
    }
  }, [apiKey, onComplete])

  return (
    <div className="api-key-setup">
      <div className="setup-card">
        <h1>Welcome to PDF Transcriber</h1>
        <p>
          This app uses OpenAI's GPT-4o vision model to transcribe scanned documents.
          Please enter your OpenAI API key to get started.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="apiKey">OpenAI API Key</label>
            <input
              id="apiKey"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-..."
              autoFocus
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <button type="submit" disabled={isLoading}>
            {isLoading ? 'Saving...' : 'Get Started'}
          </button>
        </form>

        <div className="setup-info">
          <h3>How to get an API key:</h3>
          <ol>
            <li>Go to platform.openai.com</li>
            <li>Sign in or create an account</li>
            <li>Navigate to API Keys</li>
            <li>Create a new secret key</li>
          </ol>
          <p className="note">
            Your API key is stored securely on your device and never shared.
          </p>
        </div>
      </div>
    </div>
  )
}
