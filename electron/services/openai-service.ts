import OpenAI from 'openai'
import { readFileSync } from 'fs'

export interface TranscriptionResult {
  text: string
  confidence: number
}

const TRANSCRIPTION_PROMPT = `You are a precise document transcription assistant. Transcribe this scanned document image with the following guidelines:

1. PRESERVE FORMATTING: Maintain the original layout including:
   - Line breaks as they appear
   - Paragraph spacing
   - Headers, titles, and subheadings
   - Indentation patterns
   - Lists and bullet points

2. MARK UNCLEAR CONTENT:
   - Use [illegible] for text that cannot be read
   - Use [redacted] for content that has been intentionally obscured
   - Use [unclear: best guess] when you can make out partial text

3. INCLUDE ALL CONTENT:
   - Handwritten notes and annotations
   - Signatures (describe as [signature] or [signature: Name] if legible)
   - Stamps (describe as [stamp: text if visible])
   - Dates, page numbers, and reference numbers
   - Marginalia and corrections

4. MAINTAIN ACCURACY:
   - Preserve original spelling, even if incorrect
   - Keep abbreviations as written
   - Maintain capitalization patterns
   - Include punctuation as shown

5. SPECIAL ELEMENTS:
   - Tables: Preserve structure using spacing or markdown tables
   - Forms: Indicate field labels and filled values
   - Crossed-out text: [struck through: original text]

Provide ONLY the transcription. Do not add commentary or explanations.`

export async function transcribePage(
  imagePath: string,
  apiKey: string,
  onProgress?: (progress: number) => void
): Promise<TranscriptionResult> {
  const client = new OpenAI({ apiKey })

  // Read image and convert to base64
  const imageBuffer = readFileSync(imagePath)
  const base64Image = imageBuffer.toString('base64')
  const mimeType = imagePath.endsWith('.png') ? 'image/png' : 'image/jpeg'

  if (onProgress) onProgress(10)

  let lastError: Error | null = null
  const maxRetries = 3

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      if (onProgress) onProgress(20 + attempt * 10)

      const response = await client.chat.completions.create({
        model: 'gpt-4o',
        max_tokens: 4096,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: TRANSCRIPTION_PROMPT
              },
              {
                type: 'image_url',
                image_url: {
                  url: `data:${mimeType};base64,${base64Image}`,
                  detail: 'high'
                }
              }
            ]
          }
        ]
      })

      if (onProgress) onProgress(90)

      const text = response.choices[0]?.message?.content || ''

      // Estimate confidence based on response characteristics
      const illegibleCount = (text.match(/\[illegible\]/g) || []).length
      const unclearCount = (text.match(/\[unclear:/g) || []).length
      const totalMarkers = illegibleCount + unclearCount
      const textLength = text.length

      // Higher confidence if fewer markers relative to text length
      const confidence = Math.max(0.5, Math.min(1, 1 - (totalMarkers * 50 / textLength)))

      if (onProgress) onProgress(100)

      return { text, confidence }
    } catch (error: unknown) {
      lastError = error as Error

      // Check if rate limited
      if (error instanceof Error && 'status' in error && (error as {status: number}).status === 429) {
        // Exponential backoff: 1s, 2s, 4s
        const delay = Math.pow(2, attempt) * 1000
        await new Promise(resolve => setTimeout(resolve, delay))
        continue
      }

      // For other errors, throw immediately
      throw error
    }
  }

  throw lastError || new Error('Transcription failed after retries')
}
