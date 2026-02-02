import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import { join } from 'path'
import { convertPdfToImages } from './services/pdf-converter'
import { transcribePage } from './services/openai-service'
import { generateDocx } from './services/docx-generator'
import { getApiKey, setApiKey } from './services/api-key-store'

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    },
    titleBarStyle: 'hiddenInset',
    vibrancy: 'under-window',
    visualEffectState: 'active'
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// IPC Handlers

// PDF Conversion
ipcMain.handle('pdf:convert', async (event, pdfPath: string) => {
  try {
    const result = await convertPdfToImages(pdfPath, (progress) => {
      mainWindow?.webContents.send('pdf:convert-progress', progress)
    })
    return { success: true, data: result }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

// OpenAI Transcription
ipcMain.handle('ai:transcribe', async (event, imagePath: string, pageNumber: number) => {
  try {
    const apiKey = getApiKey()
    if (!apiKey) {
      return { success: false, error: 'API key not configured' }
    }
    const result = await transcribePage(imagePath, apiKey, (progress) => {
      mainWindow?.webContents.send('ai:transcribe-progress', { pageNumber, progress })
    })
    return { success: true, data: result }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

// Document Export
ipcMain.handle('docx:export', async (event, data: {
  pages: Array<{ pageNumber: number; transcription: string }>
  citation: {
    author: string
    title: string
    date: string
    collection: string
    boxFolder: string
    repository: string
    location: string
  }
}) => {
  try {
    const { filePath } = await dialog.showSaveDialog(mainWindow!, {
      defaultPath: 'transcription.docx',
      filters: [{ name: 'Word Document', extensions: ['docx'] }]
    })

    if (!filePath) {
      return { success: false, error: 'Export cancelled' }
    }

    await generateDocx(data.pages, data.citation, filePath)
    return { success: true, data: { filePath } }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

// File Dialog
ipcMain.handle('dialog:openPdf', async () => {
  const { filePaths } = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openFile'],
    filters: [{ name: 'PDF Files', extensions: ['pdf'] }]
  })
  return filePaths[0] || null
})

// API Key Management
ipcMain.handle('apiKey:get', () => {
  return getApiKey() ? true : false
})

ipcMain.handle('apiKey:set', async (event, key: string) => {
  try {
    setApiKey(key)
    return { success: true }
  } catch (error) {
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('apiKey:clear', () => {
  setApiKey('')
  return { success: true }
})
