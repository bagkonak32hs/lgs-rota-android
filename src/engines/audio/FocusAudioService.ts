/**
 * Sıfır dış bağımlılıklı Sesli Soru Okuma (Web Speech API)
 * ve Ortam Odak Sesi (Web Audio API) servisi.
 */

import { speakPlatformTurkish, stopPlatformSpeaking } from '@platform/audio'

let audioCtx: AudioContext | null = null
let noiseSource: AudioBufferSourceNode | null = null
let gainNode: GainNode | null = null

export function speakTurkishText(text: string): boolean {
  const clean = text.replace(/\$+/g, ' ').replace(/\s+/g, ' ').trim()
  if (!clean) return false
  void speakPlatformTurkish(clean)
  return true
}

export function stopSpeaking(): void {
  stopPlatformSpeaking()
}

export function startAmbientFocusSound(mode: 'rain' | 'library' = 'rain'): boolean {
  if (typeof window === 'undefined') return false
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return false

  stopAmbientFocusSound()

  audioCtx = new Ctx()
  const bufferSize = audioCtx.sampleRate * 2
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate)
  const output = buffer.getChannelData(0)

  // Brown/pink-like soft noise
  let lastOut = 0
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1
    output[i] = (lastOut + 0.02 * white) / 1.02
    lastOut = output[i]
    output[i] *= mode === 'rain' ? 2.5 : 1.4
  }

  noiseSource = audioCtx.createBufferSource()
  noiseSource.buffer = buffer
  noiseSource.loop = true

  gainNode = audioCtx.createGain()
  gainNode.gain.value = 0.08

  noiseSource.connect(gainNode)
  gainNode.connect(audioCtx.destination)
  noiseSource.start()
  return true
}

export function stopAmbientFocusSound(): void {
  try {
    noiseSource?.stop()
    noiseSource?.disconnect()
    gainNode?.disconnect()
    audioCtx?.close()
  } catch {
    // ignore cleanup errors
  } finally {
    noiseSource = null
    gainNode = null
    audioCtx = null
  }
}
