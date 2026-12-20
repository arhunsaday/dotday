import { ImageResponse } from "next/og"
import { LOGO_DOTS } from "@/components/logo"

/** The app icon: the logo's dot grid on the app's dark ground, padded for maskable crops. */
export function appIcon(size: number) {
  const dot = Math.round(size * 0.16)
  const gap = Math.round(size * 0.05)
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#09090b",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", width: dot * 3 + gap * 2, gap }}>
          {LOGO_DOTS.map((color, i) => (
            <div key={i} style={{ width: dot, height: dot, borderRadius: dot * 0.3, background: color }} />
          ))}
        </div>
      </div>
    ),
    { width: size, height: size },
  )
}
