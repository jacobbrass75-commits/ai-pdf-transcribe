import { useMemo } from 'react'
import { useDocumentStore } from '../../store/documentSlice'

export function CitationEditor() {
  const { citation, setCitation } = useDocumentStore()

  const handleChange = (field: keyof typeof citation) => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setCitation({ [field]: e.target.value })
  }

  const footnotePreview = useMemo(() => {
    const parts: string[] = []
    if (citation.author) parts.push(citation.author)
    if (citation.title) parts.push(`"${citation.title}"`)
    if (citation.date) parts.push(citation.date)
    if (citation.collection) parts.push(citation.collection)
    if (citation.boxFolder) parts.push(citation.boxFolder)
    if (citation.repository) parts.push(citation.repository)
    if (citation.location) parts.push(citation.location)
    return parts.length > 0 ? parts.join(', ') + '.' : 'Fill in citation details above'
  }, [citation])

  const bibliographyPreview = useMemo(() => {
    const parts: string[] = []

    if (citation.author) {
      const nameParts = citation.author.split(' ')
      if (nameParts.length > 1) {
        const lastName = nameParts.pop()
        parts.push(`${lastName}, ${nameParts.join(' ')}`)
      } else {
        parts.push(citation.author)
      }
    }

    if (citation.title) parts.push(`"${citation.title}."`)
    if (citation.date) parts.push(citation.date + '.')
    if (citation.collection) parts.push(citation.collection + '.')
    if (citation.boxFolder) parts.push(citation.boxFolder + '.')
    if (citation.repository) parts.push(citation.repository + (citation.location ? ',' : '.'))
    if (citation.location) parts.push(citation.location + '.')

    return parts.length > 0 ? parts.join(' ') : 'Fill in citation details above'
  }, [citation])

  return (
    <div className="citation-editor">
      <h2>Citation Information</h2>
      <p className="hint">Enter metadata for Chicago-style citations</p>

      <div className="citation-form">
        <div className="form-row">
          <label>
            <span>Author</span>
            <input
              type="text"
              value={citation.author}
              onChange={handleChange('author')}
              placeholder="e.g., John Smith"
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            <span>Document Title</span>
            <input
              type="text"
              value={citation.title}
              onChange={handleChange('title')}
              placeholder="e.g., Letter to Jane Doe"
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            <span>Date</span>
            <input
              type="text"
              value={citation.date}
              onChange={handleChange('date')}
              placeholder="e.g., March 15, 1923"
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            <span>Collection</span>
            <input
              type="text"
              value={citation.collection}
              onChange={handleChange('collection')}
              placeholder="e.g., Smith Family Papers"
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            <span>Box/Folder</span>
            <input
              type="text"
              value={citation.boxFolder}
              onChange={handleChange('boxFolder')}
              placeholder="e.g., Box 3, Folder 12"
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            <span>Repository</span>
            <input
              type="text"
              value={citation.repository}
              onChange={handleChange('repository')}
              placeholder="e.g., State Historical Society"
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            <span>Location</span>
            <input
              type="text"
              value={citation.location}
              onChange={handleChange('location')}
              placeholder="e.g., Madison, Wisconsin"
            />
          </label>
        </div>
      </div>

      <div className="citation-preview">
        <h3>Citation Preview</h3>

        <div className="preview-section">
          <h4>Footnote Format</h4>
          <p className="citation-text">{footnotePreview}</p>
        </div>

        <div className="preview-section">
          <h4>Bibliography Format</h4>
          <p className="citation-text bibliography">{bibliographyPreview}</p>
        </div>
      </div>
    </div>
  )
}
