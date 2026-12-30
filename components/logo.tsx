export const LOGO_DOTS = [
  "#e11d48",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#06b6d4",
  "#818cf8",
  "#f472b6",
  "#fafafa",
  "#3f3f46",
]

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 30" className={className} aria-hidden="true">
      {LOGO_DOTS.map((color, i) => (
        <rect key={i} x={(i % 3) * 10 + 1} y={Math.floor(i / 3) * 10 + 1} width="8" height="8" rx="2.5" fill={i === 7 ? "var(--logo-neutral, #fafafa)" : color} />
      ))}
    </svg>
  )
}
