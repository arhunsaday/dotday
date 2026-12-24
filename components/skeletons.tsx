import { Skeleton } from "@/components/ui/skeleton"

export function DaySkeleton() {
  return (
    <div className="dotday-loading flex flex-col gap-5" aria-busy="true">
      <Skeleton className="h-12 w-56" />
      <Skeleton className="h-36 rounded-2xl" />
      <Skeleton className="h-72 rounded-2xl" />
      <Skeleton className="h-16 rounded-2xl" />
    </div>
  )
}

export function PageSkeleton() {
  return (
    <div className="dotday-loading flex flex-col gap-5" aria-busy="true">
      <Skeleton className="h-9 w-40" />
      <Skeleton className="h-10 rounded-full" />
      <Skeleton className="h-[480px] rounded-2xl" />
    </div>
  )
}
