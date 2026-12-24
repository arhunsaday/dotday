"use client"

import { useEffect, useMemo, useState } from "react"
import { Download, Share2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useLocale } from "@/components/locale"
import type { DayEntry } from "@/lib/criteria"
import { makeYearPoster, yearPosterData, type PosterTheme } from "@/lib/year-poster"
import { cn } from "@/lib/utils"

type Asset = { id: string; url: string; file: File; canShare: boolean }

export function YearShare({ year, today, entries }: { year: number; today: string; entries: DayEntry[] }) {
  const { t, locale } = useLocale()
  const [open, setOpen] = useState(false)
  const [theme, setTheme] = useState<PosterTheme>("dark")
  const [asset, setAsset] = useState<Asset | null>(null)
  const [failureId, setFailureId] = useState<string | null>(null)
  const data = useMemo(() => yearPosterData(year, today, entries), [year, today, entries])
  const id = JSON.stringify([data, locale, theme])

  useEffect(() => {
    if (!open) return
    let cancelled = false
    let url: string | undefined
    void makeYearPoster(data, locale, theme).then(blob => {
      if (cancelled) return
      const file = new File([blob], `dotday-${year}-year-in-pixels.png`, { type: "image/png" })
      url = URL.createObjectURL(file)
      let canShare = false
      try { canShare = typeof navigator.share === "function" && navigator.canShare?.({ files: [file] }) === true } catch { /* download fallback */ }
      setAsset({ id, url, file, canShare })
      setFailureId(null)
    }).catch(() => { if (!cancelled) setFailureId(id) })
    return () => { cancelled = true; if (url) URL.revokeObjectURL(url) }
  }, [open, data, locale, theme, year, id])

  const current = asset?.id === id && open ? asset : null
  function share() {
    if (!current?.canShare) return
    // File is prepared before the tap, retaining iOS's required user activation.
    void navigator.share({ files: [current.file], title: `Dotday · ${year}` }).catch(error => {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        toast.error(t("Utilise le téléchargement si le partage n’est pas disponible.", "Use the download if sharing isn't available."))
    })
  }
  function changeTheme(value: PosterTheme) { if (value === theme) return; setAsset(null); setFailureId(null); setTheme(value) }
  function changeOpen(value: boolean) { setAsset(null); setFailureId(null); setOpen(value) }

  return <>
    <button type="button" onClick={() => changeOpen(true)} className="flex size-11 items-center justify-center rounded-lg border hover:bg-secondary" aria-label={t("Partager l’année", "Share year")}>
      <Share2 className="size-4" aria-hidden="true" />
    </button>
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Year in Pixels · {year}</DialogTitle>
          <DialogDescription>{t("Uniquement tes couleurs de journée. Tes notes, tags, critères et compte restent privés.", "Only your daily mood colors. Your notes, tags, criteria and account remain private.")}</DialogDescription>
        </DialogHeader>
        <div role="group" aria-label={t("Style de l’image", "Image style")} className="flex gap-2">
          {(["dark","light"] as const).map(value => <button key={value} type="button" aria-pressed={theme === value} onClick={() => changeTheme(value)}
            className={cn("min-h-10 flex-1 rounded-lg border text-sm", theme === value ? "border-foreground bg-secondary" : "text-muted-foreground")}>
              {value === "dark" ? t("Sombre","Dark") : t("Clair","Light")}
          </button>)}
        </div>
        {current ? (
          // This image is a local blob, not a server image optimization request.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={current.url} width={1080} height={1440} alt={t("Aperçu de l’année en couleurs", "Preview of the year in pixels")} className="mx-auto max-h-[42dvh] w-auto max-w-full rounded-lg border object-contain" />
        ) : <div className="grid min-h-48 place-items-center rounded-lg border text-sm text-muted-foreground" role="status">{failureId === id ? t("Impossible de générer l’image.", "Could not generate the image.") : t("Préparation de l’image…", "Preparing the image…")}</div>}
        <DialogFooter>
          {current?.canShare && <Button onClick={share} type="button"><Share2 />{t("Partager", "Share")}</Button>}
          {current ? <a href={current.url} download={current.file.name} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border bg-background px-3 text-sm font-medium hover:bg-secondary"><Download className="size-4" />{t("Télécharger PNG", "Download PNG")}</a> : <Button disabled>{t("Télécharger PNG", "Download PNG")}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </>
}
