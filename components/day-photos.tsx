"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { Camera, X } from "lucide-react"
import { toast } from "sonner"
import { useLocale } from "./locale"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { MAX_PHOTOS, MAX_PHOTO_LENGTH } from "@/lib/photos"

// Re-encode pixels only. Never send the original file, filename or EXIF metadata.
async function compress(file: File) {
  if (file.size > 20 * 1024 * 1024 || !/^image\/(jpeg|png|webp|heic|heif|avif)$/.test(file.type))
    throw Error()
  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement("canvas")
    const ctx = canvas.getContext("2d")
    if (!ctx) throw Error()
    for (const edge of [1080, 860, 640, 480, 320]) {
      const ratio = Math.min(1, edge / Math.max(bitmap.width, bitmap.height))
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio))
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio))
      ctx.fillStyle = "#fff"
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const result = canvas.toDataURL("image/jpeg", 0.76)
      if (result.startsWith("data:image/jpeg;base64,") && result.length <= MAX_PHOTO_LENGTH) return result
    }
    throw Error()
  } finally {
    bitmap.close()
  }
}

type Props = {
  day: string
  existing: boolean
  disabled: boolean
  onChange: (photos: string[]) => Promise<void>
  onBusy: (busy: boolean) => void
}
export function DayPhotos({ day, existing, disabled, onChange, onBusy }: Props) {
  const { t } = useLocale()
  const [photos, setPhotos] = useState<string[] | null>(existing ? null : [])
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState<number | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  useEffect(() => {
    if (photos !== null || error) return
    const controller = new AbortController()
    fetch("/api/photos/" + day, { cache: "no-store", signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw Error()
        const data = await res.json()
        if (!controller.signal.aborted) setPhotos(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true)
      })
    return () => controller.abort()
  }, [day, photos, error])
  async function change(next: string[], file?: File) {
    if (disabled || busy) return
    setBusy(true)
    onBusy(true)
    try {
      if (file) next = [...next, await compress(file)]
      if (!mounted.current) return
      setPhotos(next)
      await onChange(next)
    } catch {
      toast.error(
        t("Image illisible ou trop grande (20 Mo maximum).", "Unreadable image or file over 20 MB."),
      )
    } finally {
      onBusy(false)
      setBusy(false)
    }
  }
  return (
    <section className="flex flex-col gap-2 lg:col-start-1">
      <h2 className="text-[13px] font-medium text-muted-foreground">
        Photos · {photos?.length ?? "…"}/{MAX_PHOTOS}
      </h2>
      {error ? (
        <button className="text-left text-sm underline" onClick={() => setError(false)}>
          {t("Réessayer de charger les photos", "Retry loading photos")}
        </button>
      ) : (
        photos && (
          <div className="grid grid-cols-3 gap-3">
            {photos.map((src, i) => (
              <div key={i} className="relative">
                <button
                  className="block aspect-square w-full overflow-hidden rounded-xl"
                  onClick={() => setPreview(i)}
                >
                  <Image
                    alt={"Photo " + (i + 1)}
                    src={src}
                    width={240}
                    height={240}
                    unoptimized
                    className="size-full object-cover"
                  />
                </button>
                <button
                  disabled={disabled || busy}
                  aria-label={t("Retirer la photo ", "Remove photo ") + (i + 1)}
                  className="absolute top-1 right-1 grid size-9 place-items-center rounded-full bg-black/70 text-white"
                  onClick={() => {
                    if (
                      confirm(t("Supprimer cette photo du journal ?", "Delete this photo from the journal?"))
                    )
                      void change(photos.filter((_, index) => index !== i))
                  }}
                >
                  <X size={16} />
                </button>
              </div>
            ))}
            {photos.length < MAX_PHOTOS && (
              <button
                disabled={disabled || busy}
                className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border border-dashed bg-card text-xs hover:bg-secondary"
                onClick={() => input.current?.click()}
              >
                <Camera size={19} />
                {busy ? "…" : t("Ajouter", "Add")}
              </button>
            )}
            <input
              ref={input}
              hidden
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ""
                if (file) void change(photos, file)
              }}
            />
          </div>
        )
      )}
      {photos && preview !== null && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setPreview(null)
          }}
        >
          <DialogContent>
            <DialogTitle>Photo {preview + 1}</DialogTitle>
            <Image
              unoptimized
              src={photos[preview]}
              alt={"Photo " + (preview + 1)}
              width={1080}
              height={1080}
              className="max-h-[70dvh] w-full object-contain"
            />
          </DialogContent>
        </Dialog>
      )}
    </section>
  )
}
