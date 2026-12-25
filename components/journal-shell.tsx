import { Suspense } from "react"
import { BottomNav, NavBar } from "@/components/bottom-nav"
import { ClientSetup } from "@/components/client-setup"
import { getContext } from "@/lib/data"

async function Setup() {
  const { settings } = await getContext()
  return <ClientSetup timezone={settings.timezone} />
}

export default function JournalShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <main className="journal mx-auto w-full max-w-md px-4 md:max-w-2xl lg:max-w-5xl lg:px-10 lg:pt-28 lg:pb-12 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+6rem)]">
        {children}
      </main>
      <Suspense fallback={<NavBar pathname={null} />}>
        <BottomNav />
      </Suspense>
      <Suspense>
        <Setup />
      </Suspense>
    </>
  )
}
