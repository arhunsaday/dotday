import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { ClerkProvider } from "@clerk/nextjs"
import { frFR } from "@clerk/localizations"
import { Toaster } from "@/components/ui/sonner"
import "./globals.css"

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] })
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Dotday",
  description: "Une couleur par jour.",
  applicationName: "Dotday",
  appleWebApp: { capable: true, title: "Dotday", statusBarStyle: "black-translucent" },
}

export const viewport: Viewport = {
  themeColor: "#09090b",
  viewportFit: "cover",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}>
      <body className="min-h-full">
        <ClerkProvider
          localization={frFR}
          signInUrl="/sign-in"
          signUpUrl="/sign-in"
          signInFallbackRedirectUrl="/"
          signUpFallbackRedirectUrl="/"
          appearance={{
            variables: {
              colorPrimary: "#fafafa",
              colorPrimaryForeground: "#09090b",
              colorBackground: "#18181b",
              colorForeground: "#fafafa",
              colorMutedForeground: "#a1a1aa",
              colorInput: "#09090b",
              colorInputForeground: "#fafafa",
              colorNeutral: "#fafafa",
              borderRadius: "0.75rem",
              fontFamily: "var(--font-geist-sans)",
            },
          }}
        >
          {children}
          <Toaster theme="dark" position="top-center" />
        </ClerkProvider>
      </body>
    </html>
  )
}
