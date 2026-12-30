"use client"

import { ClerkProvider } from "@clerk/nextjs"
import { enUS, frFR } from "@clerk/localizations"
import { PwaPrompts } from "./pwa-prompts"
import { Toaster } from "@/components/ui/sonner"
import { FontSync } from "./font-choice"
import { LanguageSync, useLocale } from "@/components/locale"
import { ThemeProvider, useTheme } from "next-themes"
import { useEffect, type ReactNode } from "react"

export function AppProvider({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" storageKey="dotday-theme" disableTransitionOnChange>
      <Providers>{children}</Providers>
    </ThemeProvider>
  )
}

function Providers({ children }: { children: ReactNode }) {
  const { resolvedTheme } = useTheme()
  const light = resolvedTheme === "light"
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", light ? "#fcf8ee" : "#09090b")
  }, [light])
  const { locale } = useLocale()
  return (
    <ClerkProvider
      localization={locale === "en" ? enUS : frFR}
      signInUrl="/sign-in"
      signUpUrl="/sign-in"
      signInFallbackRedirectUrl="/"
      signUpFallbackRedirectUrl="/"
      appearance={{
        variables: {
          colorPrimary: light ? "#211c15" : "#fafafa",
          colorPrimaryForeground: light ? "#ffffff" : "#09090b",
          colorBackground: light ? "#fffdf8" : "#18181b",
          colorForeground: light ? "#211c15" : "#fafafa",
          colorMutedForeground: light ? "#685d51" : "#a1a1aa",
          colorInput: light ? "#fcf8ee" : "#09090b",
          colorInputForeground: light ? "#211c15" : "#fafafa",
          colorNeutral: light ? "#211c15" : "#fafafa",
          borderRadius: "0.75rem",
          fontFamily: "var(--font-geist-sans)",
        },
      }}
    >
      <FontSync />
      <LanguageSync />
      <PwaPrompts />
      {children}
      <Toaster position="top-center" />
    </ClerkProvider>
  )
}
