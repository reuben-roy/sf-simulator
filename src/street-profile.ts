export function streetProfile(
  software: boolean,
  touch: boolean,
  narrowSide: number,
  dpr: number,
) {
  const phone = touch && narrowSide <= 600
  const light = software || phone
  return {
    phone,
    light,
    maxRatio: software ? 0.82 : Math.min(dpr, phone ? 1.12 : 1.32),
    shadowSize: light ? 1024 : 2048,
    shadowInterval: software ? 0.33 : phone ? 0.21 : 0.13,
    stageMs: light ? 2 : 2.7,
  }
}

export function phoneScreen() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches &&
    Math.min(innerWidth, innerHeight) <= 600
  )
}
