import { T, LanguageSelector } from "@/components/locale"
import { Suspense } from "react"
import { SignIn } from "@clerk/nextjs"
import { Skeleton } from "@/components/ui/skeleton"
import { Logo } from "@/components/logo"

export default function SignInPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-8 px-4 py-12">
      <div className="flex flex-col items-center gap-3">
        <Logo className="size-14" />
        <h1 className="text-3xl font-semibold tracking-tight">Dotday</h1>
        <p className="text-muted-foreground"><T fr="Une couleur par jour." en="One color a day." /></p>
      </div>
      <LanguageSelector />
      <Suspense fallback={<Skeleton className="h-96 w-full max-w-[400px] rounded-2xl" />}>
        <SignIn withSignUp />
      </Suspense>
    </main>
  )
}
