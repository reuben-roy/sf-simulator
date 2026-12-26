export const scales = { auto: 1, native: 1, quality: 1.5, balanced: 1.7, performance: 2 }
export type Upscale = keyof typeof scales
const storageKey = 'sf.upscale'
export function parseMode(value: string | null): Upscale {
  return value && Object.hasOwn(scales, value) ? (value as Upscale) : 'auto'
}
function initialMode(): Upscale {
  if (typeof window === 'undefined') return 'auto'
  const override = new URLSearchParams(location.search).get('upscale')
  try {
    return parseMode(override ?? localStorage.getItem(storageKey))
  } catch {
    return parseMode(override)
  }
}
export let upscale = initialMode()
export function chooseMode(mode: Upscale) {
  upscale = mode
  try {
    localStorage.setItem(storageKey, mode)
  } catch {
    /* Private session */
  }
}

// Keep a fixed presentation size across the manual modes. Bound the two
// full-size history buffers even on very high-DPI displays.
export function outputRatio(
  w: number,
  h: number,
  adaptive: number,
  mode: Upscale,
  dpr = window.devicePixelRatio || 1,
) {
  return mode === 'auto'
    ? adaptive
    : Math.min(dpr, Math.sqrt((w >= 1920 ? 8294400 : 4194304) / (w * h)))
}

function halton(n: number, base: number) {
  let x = 0,
    f = 1
  for (; n > 0; n = Math.floor(n / base)) {
    f /= base
    x += (n % base) * f
  }
  return x - 0.5
}
export function jitterSequence(scale: number) {
  return Array.from(
    { length: Math.floor(8 * scale * scale) },
    (_, i) => [halton(i + 1, 2), halton(i + 1, 3)] as const,
  )
}

export let showStats =
  typeof window !== 'undefined' && new URLSearchParams(location.search).get('stats') === '1'
export function toggleStats(on: boolean) {
  showStats = on
}

// Count submitted game frames. The display's refresh rate can differ from
// the game loop, especially in street mode and when a dialog is open.
export class FrameMeter {
  private start = 0
  private last = 0
  private count = 0
  private label?: HTMLElement | null

  update(canvas: HTMLCanvasElement) {
    if (!showStats) {
      if (this.label) this.label.textContent = ''
      this.label = undefined
      this.start = 0
      return
    }
    const now = performance.now()
    this.label ??= canvas.parentElement?.querySelector<HTMLElement>('.sf-meter')
    if (!this.label) return
    if (!this.start || now - this.last > 500) {
      this.start = now
      this.count = 0
    } else this.count++
    this.last = now
    const elapsed = now - this.start
    if (elapsed < 600) return
    const fps = Math.round((this.count * 1000) / elapsed)
    const { internal, upscale } = canvas.dataset
    this.label.textContent =
      fps + ' fps · ' + upscale + ' · ' + internal + ' → ' + canvas.width + '×' + canvas.height
    this.start = now
    this.count = 0
  }
}
