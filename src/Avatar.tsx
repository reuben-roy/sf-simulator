export function Avatar({ id, size = 44 }: { id: number; size?: number }) {
  const i = (id - 1) % 15
  return (
    <span
      class={'face sheet' + Math.floor((id - 1) / 15)}
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        backgroundPosition: (i % 5) * 25 + '% ' + Math.floor(i / 5) * 50 + '%',
      }}
    />
  )
}
