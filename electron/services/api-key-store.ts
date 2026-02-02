import Store from 'electron-store'

interface StoreSchema {
  openaiApiKey: string
}

const store = new Store<StoreSchema>({
  name: 'pdf-transcriber-config',
  encryptionKey: 'pdf-transcriber-v1-key',
  defaults: {
    openaiApiKey: ''
  }
})

export function getApiKey(): string {
  return store.get('openaiApiKey', '')
}

export function setApiKey(key: string): void {
  store.set('openaiApiKey', key)
}

export function hasApiKey(): boolean {
  return !!store.get('openaiApiKey')
}
