"use client"

import { ClerkProvider } from "@clerk/nextjs"
import { enUS, frFR } from "@clerk/localizations"
import { PwaPrompts } from "./pwa-prompts"
import { Toaster } from "@/components/ui/sonner"
import { LanguageSync, useLocale } from "@/components/locale"
import type { ReactNode } from "react"

export function AppProvider({ children }: { children: ReactNode }) {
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
      <LanguageSync />
      <PwaPrompts />
      {children}
      <Toaster theme="dark" position="top-center" />
    </ClerkProvider>
  )
}
