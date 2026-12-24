// An explicit update must wait for open editors to finish pending writes.
export type RefreshGuard = { waits: Promise<boolean>[] }
export const BEFORE_REFRESH = "dotday:before-refresh"
export async function beforeRefresh() {
  const detail:RefreshGuard={waits:[]}
  window.dispatchEvent(new CustomEvent(BEFORE_REFRESH,{detail}))
  try {return (await Promise.all(detail.waits)).every(Boolean)} catch {return false}
}
