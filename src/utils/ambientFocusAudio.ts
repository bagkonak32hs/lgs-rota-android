// Pure Web Audio API soft brown/rain ambient generator (zero external audio files, works offline)
let audioCtx: AudioContext | null = null
let sourceNode: AudioBufferSourceNode | null = null
let gainNode: GainNode | null = null

export function startAmbientFocusSound(): boolean {
  try {
    if (sourceNode) return true
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return false
    audioCtx = audioCtx ?? new AudioCtx()
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume()
    }
    const bufferSize = audioCtx.sampleRate * 3
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate)
    const data = buffer.getChannelData(0)
    let lastOut = 0
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1
      lastOut = (lastOut + 0.02 * white) / 1.02
      data[i] = lastOut * 2.4
    }
    const src = audioCtx.createBufferSource()
    src.buffer = buffer
    src.loop = true

    const filter = audioCtx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 420

    const gain = audioCtx.createGain()
    gain.gain.value = 0.08

    src.connect(filter)
    filter.connect(gain)
    gain.connect(audioCtx.destination)
    src.start()

    sourceNode = src
    gainNode = gain
    return true
  } catch {
    return false
  }
}

export function stopAmbientFocusSound() {
  try {
    if (sourceNode) {
      sourceNode.stop()
      sourceNode.disconnect()
      sourceNode = null
    }
    if (gainNode) {
      gainNode.disconnect()
      gainNode = null
    }
  } catch {
    /* ignore */
  }
}
