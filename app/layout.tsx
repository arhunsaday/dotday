import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono, Nunito } from "next/font/google"
import { AppProvider } from "@/components/app-provider"
import "./globals.css"

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] })
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"], preload: false })

export const metadata: Metadata = {
  title: "Dotday",
  description: "Une couleur par jour.",
  applicationName: "Dotday",
  icons: { apple: [{ url: "/apple-touch-icon.png?v=2", sizes: "180x180", type: "image/png" }] },
  appleWebApp: { capable: true, title: "Dotday", statusBarStyle: "black-translucent" },
}

export const viewport: Viewport = {
  themeColor: "#09090b",
  viewportFit: "cover",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} ${nunito.variable} dark h-full antialiased`}>
      <body className="min-h-full">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  )
}
