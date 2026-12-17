import { TextToSpeech } from '@capacitor-community/text-to-speech'
import { isNativeAndroid } from './index'

export async function speakPlatformTurkish(text: string): Promise<boolean> {
  const clean = text.replace(/\$+/g, ' ').replace(/\s+/g, ' ').trim()
  if (!clean) return false

  if (isNativeAndroid()) {
    try {
      await TextToSpeech.stop().catch(() => {})
      await TextToSpeech.speak({
        text: clean,
        lang: 'tr-TR',
        rate: 0.95,
        pitch: 1.0,
        volume: 1.0,
        category: 'ambient',
      })
      return true
    } catch {
      // Fall back to Web Speech API if plugin fails
    }
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false
  window.speechSynthesis.cancel()
  const utter = new SpeechSynthesisUtterance(clean)
  utter.lang = 'tr-TR'
  utter.rate = 0.95
  window.speechSynthesis.speak(utter)
  return true
}

export function stopPlatformSpeaking(): void {
  if (isNativeAndroid()) {
    void TextToSpeech.stop().catch(() => {})
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel()
  }
}
