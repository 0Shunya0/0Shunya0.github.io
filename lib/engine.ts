// The sound of a 648 cc parallel twin with a 270-degree crank, made from its firing order.
// No recording: the cylinders fire 270 degrees apart, then 450, and that gap is the lope you hear.

export const REV_SECONDS = 2.9
const IDLE = 1150
const PEAK = 5200

/** How hard the engine is pulling, 0 to 1, at time t after the throttle is snapped open. */
export function throttle(t: number) {
  const two = (at: number, up: number, down: number, h: number) =>
    t < at ? 0 : h * Math.min(1, (t - at) / up) * Math.exp(-Math.max(0, t - at - up) / down)
  return Math.min(1, Math.max(two(0.02, 0.24, 0.3, 0.72), two(0.78, 0.34, 0.52, 1)))
}

export const rpm = (t: number) => IDLE + (PEAK - IDLE) * throttle(t)

/** Times at which a cylinder fires, and which one. */
export function firings(seconds = REV_SECONDS) {
  const out: { t: number; cylinder: 0 | 1 }[] = []
  const dt = 1 / 20000
  let crank = 700
  for (let t = 0; t < seconds; t += dt) {
    const before = crank
    crank += rpm(t) * 6 * dt
    if (before < 720 && crank >= 720) {
      crank -= 720
      out.push({ t, cylinder: 0 })
    } else if (before < 270 && crank >= 270) out.push({ t, cylinder: 1 })
  }
  return out
}

/** Left and right exhaust, as samples between -1 and 1. */
export function synth(rate: number): [Float32Array, Float32Array] {
  const n = Math.round(REV_SECONDS * rate)
  const sides: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)]
  let seed = 7
  const noise = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 31 - 1)
  for (const { t, cylinder } of firings()) {
    const load = throttle(t)
    const at = Math.round(t * rate)
    const len = Math.min(n - at, Math.round(0.13 * rate))
    const size = (0.5 + 0.5 * load) * (0.92 + 0.08 * noise())
    // each pipe rings at its own note, and opens up under load
    const low = (cylinder ? 69 : 74) * (1 + 0.18 * load)
    const mid = (cylinder ? 158 : 171) * (1 + 0.12 * load)
    let crackle = 0
    for (let i = 0; i < len; i++) {
      const s = i / rate
      crackle += (noise() - crackle) * (0.16 + 0.22 * load)
      const v =
        size *
        Math.min(1, s / 0.0012) *
        (0.8 * Math.sin(6.2832 * low * s) * Math.exp(-s / 0.026) +
          1.0 * Math.sin(6.2832 * mid * s) * Math.exp(-s / 0.018) +
          // what a laptop or phone speaker can actually play
          0.85 * Math.sin(6.2832 * mid * 2.4 * s) * Math.exp(-s / 0.012) +
          (0.45 + 0.35 * load) * Math.sin(6.2832 * mid * 4.3 * s) * Math.exp(-s / 0.007) +
          (1.5 + 2.4 * load) * crackle * Math.exp(-s / (0.01 + 0.008 * load)))
      sides[cylinder][at + i] += v
      sides[1 - cylinder][at + i] += v * 0.55
    }
  }
  for (const d of sides) {
    let peak = 0
    let dc = 0
    for (let i = 0; i < n; i++) {
      dc += (d[i] - dc) * (150 / rate)
      d[i] = Math.tanh((d[i] - dc) * 1.7)
      const t = i / rate
      d[i] *= Math.min(1, t / 0.01) * Math.min(1, (REV_SECONDS - t) / 0.7)
      peak = Math.max(peak, Math.abs(d[i]))
    }
    for (let i = 0; i < n; i++) d[i] /= peak || 1
  }
  return sides
}

let ctx: AudioContext | null = null
let buffer: AudioBuffer | null = null
let playing: { source: AudioBufferSourceNode; gain: GainNode } | null = null

/** Only ever called from a click, so the page is silent until asked. */
export function playRev(volume = 0.4) {
  try {
    ctx ??= new AudioContext()
    void ctx.resume()
    if (!buffer) {
      const [l, r] = synth(ctx.sampleRate)
      buffer = ctx.createBuffer(2, l.length, ctx.sampleRate)
      buffer.getChannelData(0).set(l)
      buffer.getChannelData(1).set(r)
    }
    if (playing) {
      playing.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.03)
      playing.source.stop(ctx.currentTime + 0.2)
    }
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    source.buffer = buffer
    gain.gain.value = volume
    source.connect(gain).connect(ctx.destination)
    source.start()
    playing = { source, gain }
  } catch {
    // no audio here: the bike still shakes
  }
}

export function stopRev() {
  if (!playing || !ctx) return
  playing.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05)
  playing.source.stop(ctx.currentTime + 0.3)
  playing = null
}
