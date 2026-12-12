export type FeedbackTone = 'success' | 'warning' | 'error'

/* Play short Web Audio API cues for kiosk scan outcomes without external audio assets */
export function playScanFeedbackTone(tone: FeedbackTone): void {
  if (typeof window === 'undefined') return

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext

  if (!AudioCtx) return

  try {
    const ctx = new AudioCtx()
    const now = ctx.currentTime

    const scheduleBeep = (
      frequency: number,
      startOffset: number,
      duration: number,
      type: OscillatorType,
      gainPeak: number,
    ) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(frequency, now + startOffset)
      gain.gain.setValueAtTime(0.001, now + startOffset)
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + startOffset)
      osc.stop(now + startOffset + duration + 0.02)
    }

    if (tone === 'success') {
      scheduleBeep(587.33, 0, 0.12, 'sine', 0.18) // D5
      scheduleBeep(880.0, 0.12, 0.2, 'sine', 0.2) // A5
    } else if (tone === 'warning') {
      scheduleBeep(440.0, 0, 0.13, 'triangle', 0.18)
      scheduleBeep(440.0, 0.17, 0.16, 'triangle', 0.18)
    } else {
      scheduleBeep(280.0, 0, 0.16, 'sawtooth', 0.12)
      scheduleBeep(210.0, 0.18, 0.22, 'sawtooth', 0.12)
    }

    window.setTimeout(() => {
      void ctx.close().catch(() => {})
    }, 600)
  } catch {
    // Ignore audio errors if browser autoplay policy blocks Web Audio before user gesture.
  }
}
