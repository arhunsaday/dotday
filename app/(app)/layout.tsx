import { Suspense, type ReactNode } from "react"
import JournalShell from "@/components/journal-shell"
import { getOptionalUserId } from "@/lib/data"

async function AuthenticatedShell({ children }: { children: ReactNode }) {
  const userId = await getOptionalUserId()
  return userId ? <JournalShell>{children}</JournalShell> : children
}

export default function AppLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={null}><AuthenticatedShell>{children}</AuthenticatedShell></Suspense>
}
