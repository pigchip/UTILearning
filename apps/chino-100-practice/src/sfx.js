// Minimal UI sounds synthesized with Web Audio (no files).
let ctx = null

function tone(freq, start, duration, { type = 'sine', gain = 0.06, slideTo } = {}) {
  ctx ??= new AudioContext()
  const t = ctx.currentTime + start
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(gain, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  osc.connect(g).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + duration + 0.02)
}

export const sfx = {
  correct() {
    tone(784, 0, 0.12)
    tone(1175, 0.07, 0.18)
  },
  wrong() {
    tone(220, 0, 0.22, { type: 'triangle', gain: 0.08, slideTo: 160 })
  },
  complete() {
    ;[523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.22, { gain: 0.05 }))
  },
  tick() {
    tone(1400, 0, 0.04, { gain: 0.025 })
  },
}
