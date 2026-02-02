import { fromPath } from 'pdf2pic'
import { readdir, stat } from 'fs/promises'
import { join, basename } from 'path'
import { tmpdir } from 'os'
import { mkdirSync, existsSync } from 'fs'

export interface PageData {
  pageNumber: number
  imagePath: string
  width: number
  height: number
}

export interface ConversionResult {
  totalPages: number
  pages: PageData[]
  outputDir: string
}

export async function convertPdfToImages(
  pdfPath: string,
  onProgress?: (progress: number) => void
): Promise<ConversionResult> {
  // Create output directory in temp folder
  const pdfName = basename(pdfPath, '.pdf')
  const outputDir = join(tmpdir(), 'pdf-transcriber', `${pdfName}-${Date.now()}`)

  if (!existsSync(outputDir)) {
    mkdirSync(outputDir, { recursive: true })
  }

  const options = {
    density: 300,           // 300 DPI for high quality
    saveFilename: 'page',
    savePath: outputDir,
    format: 'png',
    width: 2550,           // 8.5" at 300 DPI
    height: 3300           // 11" at 300 DPI
  }

  const converter = fromPath(pdfPath, options)

  // Get total page count first by attempting bulk conversion
  // pdf2pic doesn't have a direct page count method, so we convert all
  const result = await converter.bulk(-1, { responseType: 'image' })

  const pages: PageData[] = []
  const totalPages = result.length

  for (let i = 0; i < result.length; i++) {
    const page = result[i]

    if (page.path) {
      pages.push({
        pageNumber: i + 1,
        imagePath: page.path,
        width: page.width || 2550,
        height: page.height || 3300
      })
    }

    if (onProgress) {
      onProgress(Math.round(((i + 1) / totalPages) * 100))
    }
  }

  return {
    totalPages,
    pages,
    outputDir
  }
}
