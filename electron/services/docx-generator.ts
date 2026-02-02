import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  BorderStyle,
  PageBreak
} from 'docx'
import { writeFileSync } from 'fs'

export interface Citation {
  author: string
  title: string
  date: string
  collection: string
  boxFolder: string
  repository: string
  location: string
}

export interface PageContent {
  pageNumber: number
  transcription: string
}

function generateChicagoFootnote(citation: Citation): string {
  const parts: string[] = []

  if (citation.author) {
    parts.push(citation.author)
  }

  if (citation.title) {
    parts.push(`"${citation.title}"`)
  }

  if (citation.date) {
    parts.push(citation.date)
  }

  if (citation.collection) {
    parts.push(citation.collection)
  }

  if (citation.boxFolder) {
    parts.push(citation.boxFolder)
  }

  if (citation.repository) {
    parts.push(citation.repository)
  }

  if (citation.location) {
    parts.push(citation.location)
  }

  return parts.join(', ') + '.'
}

function generateChicagoBibliography(citation: Citation): string {
  const parts: string[] = []

  // Bibliography format: Last name first for author
  if (citation.author) {
    const nameParts = citation.author.split(' ')
    if (nameParts.length > 1) {
      const lastName = nameParts.pop()
      parts.push(`${lastName}, ${nameParts.join(' ')}`)
    } else {
      parts.push(citation.author)
    }
  }

  if (citation.title) {
    parts.push(`"${citation.title}."`)
  }

  if (citation.date) {
    parts.push(citation.date + '.')
  }

  if (citation.collection) {
    parts.push(citation.collection + '.')
  }

  if (citation.boxFolder) {
    parts.push(citation.boxFolder + '.')
  }

  if (citation.repository) {
    parts.push(citation.repository + (citation.location ? ',' : '.'))
  }

  if (citation.location) {
    parts.push(citation.location + '.')
  }

  return parts.join(' ')
}

export async function generateDocx(
  pages: PageContent[],
  citation: Citation,
  outputPath: string
): Promise<void> {
  const children: Paragraph[] = []

  // Document Title
  children.push(
    new Paragraph({
      text: citation.title || 'Transcription',
      heading: HeadingLevel.HEADING_1,
      alignment: AlignmentType.CENTER,
      spacing: { after: 400 }
    })
  )

  // Document Info
  if (citation.author || citation.date) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
        children: [
          new TextRun({
            text: [citation.author, citation.date].filter(Boolean).join(' | '),
            italics: true
          })
        ]
      })
    )
  }

  // Source Info
  if (citation.collection || citation.repository) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 400 },
        children: [
          new TextRun({
            text: [citation.collection, citation.boxFolder, citation.repository, citation.location]
              .filter(Boolean)
              .join(' | '),
            size: 20
          })
        ]
      })
    )
  }

  // Separator
  children.push(
    new Paragraph({
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 6, color: '999999' }
      },
      spacing: { after: 400 }
    })
  )

  // Page Contents
  for (const page of pages) {
    // Page Header
    children.push(
      new Paragraph({
        text: `Page ${page.pageNumber}`,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 200 }
      })
    )

    // Transcription Content - split by paragraphs
    const paragraphs = page.transcription.split(/\n\n+/)

    for (const para of paragraphs) {
      if (para.trim()) {
        // Handle special markers with formatting
        const runs: TextRun[] = []
        const parts = para.split(/(\[(?:illegible|redacted|unclear:[^\]]+|signature[^\]]*|stamp:[^\]]*|struck through:[^\]]*)\])/g)

        for (const part of parts) {
          if (part.match(/^\[(?:illegible|redacted|unclear:|signature|stamp:|struck through:)/)) {
            runs.push(
              new TextRun({
                text: part,
                italics: true,
                color: '666666'
              })
            )
          } else if (part.trim()) {
            // Preserve line breaks within paragraphs
            const lines = part.split('\n')
            for (let i = 0; i < lines.length; i++) {
              if (lines[i]) {
                runs.push(new TextRun({ text: lines[i] }))
              }
              if (i < lines.length - 1) {
                runs.push(new TextRun({ break: 1 }))
              }
            }
          }
        }

        if (runs.length > 0) {
          children.push(
            new Paragraph({
              children: runs,
              spacing: { after: 200 }
            })
          )
        }
      }
    }

    // Add page break after each page except the last
    if (page.pageNumber < pages.length) {
      children.push(
        new Paragraph({
          children: [new PageBreak()]
        })
      )
    }
  }

  // Citations Section
  children.push(
    new Paragraph({
      children: [new PageBreak()]
    })
  )

  children.push(
    new Paragraph({
      text: 'Citation',
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 400 }
    })
  )

  // Footnote Format
  children.push(
    new Paragraph({
      text: 'Footnote Format (Chicago):',
      heading: HeadingLevel.HEADING_3,
      spacing: { after: 100 }
    })
  )

  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: generateChicagoFootnote(citation)
        })
      ],
      spacing: { after: 300 },
      indent: { left: 720 } // 0.5 inch indent
    })
  )

  // Bibliography Format
  children.push(
    new Paragraph({
      text: 'Bibliography Format (Chicago):',
      heading: HeadingLevel.HEADING_3,
      spacing: { after: 100 }
    })
  )

  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: generateChicagoBibliography(citation)
        })
      ],
      indent: { left: 720, hanging: 720 } // Hanging indent for bibliography
    })
  )

  // Create document
  const doc = new Document({
    sections: [
      {
        properties: {},
        children
      }
    ]
  })

  // Generate and save
  const buffer = await Packer.toBuffer(doc)
  writeFileSync(outputPath, buffer)
}
