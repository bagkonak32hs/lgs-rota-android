import { Capacitor } from '@capacitor/core'
import { Browser } from '@capacitor/browser'
import { Clipboard } from '@capacitor/clipboard'
import { Share } from '@capacitor/share'
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'

export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform()
}

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'
}

export function getPlatformName(): 'android' | 'web' {
  return isNativeAndroid() ? 'android' : 'web'
}

const WEB_ORIGIN = 'https://lgsrota.com.tr'

/** E-postalardaki dönüş adresi. Uygulamanın kendi adresi (https://localhost) telefonda ve bilgisayarda açılmaz. */
export function publicUrl(path: string): string {
  return (isNativeAndroid() ? WEB_ORIGIN : window.location.origin) + path
}

export async function openExternalUrl(url: string): Promise<void> {
  if (isNativeAndroid()) {
    await Browser.open({ url, presentationStyle: 'popover' })
    return
  }
  window.open(url, '_blank', 'noopener,noreferrer')
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (isNativeAndroid()) {
      await Clipboard.write({ string: text })
      return true
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(text)
      return true
    }
    return false
  } catch {
    return false
  }
}

export async function shareText(opts: { title?: string; text: string; url?: string }): Promise<boolean> {
  try {
    if (isNativeAndroid()) {
      await Share.share({
        title: opts.title,
        text: opts.text,
        url: opts.url,
        dialogTitle: opts.title ?? 'Paylaş',
      })
      return true
    }
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({ title: opts.title, text: opts.text, url: opts.url })
      return true
    }
    return await copyToClipboard(opts.text)
  } catch {
    return false
  }
}

export async function printOrShareHtml(opts: {
  title: string
  html: string
  fileName: string
}): Promise<boolean> {
  if (isNativeAndroid()) {
    try {
      const safeName = opts.fileName.endsWith('.html') ? opts.fileName : `${opts.fileName}.html`
      const written = await Filesystem.writeFile({
        path: safeName,
        data: opts.html,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
      })
      await Share.share({
        title: opts.title,
        url: written.uri,
        dialogTitle: opts.title,
      })
      return true
    } catch {
      return false
    }
  }

  const win = window.open('', '_blank', 'width=900,height=700')
  if (!win) return false
  win.document.write(opts.html)
  win.document.close()
  return true
}

/** Metin dosyasını web'de indirir; Android WebView indirme yapamadığından orada paylaşım penceresini açar. */
export async function saveTextFile(opts: { fileName: string; data: string; mimeType: string }): Promise<void> {
  if (isNativeAndroid()) {
    const { uri } = await Filesystem.writeFile({
      path: opts.fileName,
      data: opts.data,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    })
    // Kullanıcı paylaşımdan vazgeçince eklenti hata fırlatır
    await Share.share({ title: opts.fileName, url: uri, dialogTitle: opts.fileName }).catch(() => {})
    return
  }
  const url = URL.createObjectURL(new Blob([opts.data], { type: opts.mimeType }))
  const a = document.createElement('a')
  a.href = url
  a.download = opts.fileName
  a.click()
  URL.revokeObjectURL(url)
}
