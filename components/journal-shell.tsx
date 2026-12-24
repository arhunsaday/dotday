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
      <main className="mx-auto w-full max-w-md px-4 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+6rem)]">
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
