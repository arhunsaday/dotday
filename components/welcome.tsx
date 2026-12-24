"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight, Check } from "lucide-react"
import { Logo } from "@/components/logo"
import { useLocale } from "@/components/locale"
import { MOODS, EMPTY_CELL } from "@/lib/criteria"
import { MOOD_EN } from "@/lib/locale"

// One row per month in a fictional year. Zero marks a skipped day.
const months = [
  "2344045543342212344445543344554",
  "4343223433445544055434344123",
  "3445544355433432112344322344455",
  "233404445454354455433212345544",
  "4545455343443434522233434454554",
  "322343444544533454454542334455",
  "4555543445544455445443234445544",
  "3443422344555543433454554433422",
  "234404455334421233445434455443",
  "344554434",
  "",
  "",
]

export function Welcome() {
  const { locale, t } = useLocale()
  const [rating, setRating] = useState(4)
  const mood = MOODS[rating - 1]
  const monthNames = t("Jan Fév Mar Avr Mai Juin Juil Aoû Sep Oct Nov Déc", "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec").split(" ")

  return (
    <main className="mx-auto max-w-6xl px-5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+2rem)] sm:px-10">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <Logo className="size-8" /> Dotday
        </div>
        <Link href="/sign-in" className="rounded-full border px-5 py-3 text-sm font-medium hover:bg-secondary">
          {t("Se connecter", "Sign in")}
        </Link>
      </header>

      <div className="grid items-center gap-12 py-14 lg:min-h-[72svh] lg:grid-cols-[.9fr_1.1fr] lg:py-24">
        <section>
          <h1 className="text-[clamp(3rem,8vw,5.25rem)] leading-[.99] font-medium tracking-[-.065em]">
            {t("Une ", "One ")}<span style={{ color: mood.color }}>{t("couleur", "color")}</span>
            <br />{t("par jour.", "a day.")}
          </h1>
          <p className="mt-6 max-w-sm text-lg leading-relaxed text-zinc-400">
            {t("Choisis la couleur de ta journée. Ajoute quelques mots. Au fil des mois, ton année se dessine.", "Pick a color for today. Add a few words. Month by month, watch your year take shape.")}
          </p>
          <Link href="/sign-in" className="mt-8 inline-flex items-center gap-5 rounded-full bg-white px-6 py-4 font-medium text-black hover:bg-zinc-200">
            {t("Créer mon journal", "Start my journal")} <ArrowRight size={18} />
          </Link>
        </section>

        <figure className="w-full max-w-xl justify-self-center">
          <figcaption className="mb-6 flex justify-between text-sm font-medium">
            {t("Ton année en couleurs", "Your year in color")}
            <span className="text-zinc-400">{t("Exemple", "Example")}</span>
          </figcaption>
          <div aria-hidden="true" className="grid grid-cols-[2rem_repeat(31,1fr)] items-center gap-[clamp(2px,.3vw,4px)]">
            {months.map((days, month) => (
              <div key={month} className="contents">
                <span className="font-mono text-[10px] text-zinc-400">{monthNames[month]}</span>
                {Array.from({ length: 31 }, (_, day) => {
                  const active = month === 9 && day === days.length
                  const color = active ? mood.color : MOODS[Number(days[day]) - 1]?.color
                  return (
                    <span key={day}
                      className={active ? "aspect-square scale-125 rounded-[28%] ring-2 ring-white" : "aspect-square rounded-[28%]"}
                      style={{
                        background: color ?? EMPTY_CELL,
                        opacity: day >= [31,28,31,30,31,30,31,31,30,31,30,31][month] ? 0 : 1,
                      }}
                    />
                  )
                })}
              </div>
            ))}
          </div>
          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t pt-5">
            <p className="text-sm text-zinc-400" aria-live="polite">
              {t("10 octobre", "October 10")} · <strong className="text-white">{locale === "fr" ? mood.label : MOOD_EN[rating - 1]}</strong>
            </p>
            <div role="group" aria-label={t("Essaye une couleur", "Try a color")} className="flex">
              {MOODS.map(({ color, value, label, ink }) => (
                <button key={value} type="button" aria-pressed={rating === value}
                  aria-label={locale === "fr" ? label : MOOD_EN[value - 1]}
                  onClick={() => setRating(value)}
                  className="grid size-11 cursor-pointer place-items-center rounded-lg hover:bg-secondary">
                  <span className="grid size-9 place-items-center rounded-[28%]" style={{ background: color }}>
                    {rating === value && <Check size={18} color={ink} strokeWidth={3} />}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </figure>
      </div>

      <section className="grid gap-8 border-t py-9 sm:grid-cols-3">
        {[
          [t("Tes critères", "Your criteria"), t("Heures de sommeil, sport, énergie… Choisis ce que tu veux suivre.", "Hours of sleep, exercise, energy… Choose what to track.")],
          [t("Tes tendances", "Your trends"), t("Tes meilleures journées suivent-elles une bonne nuit ? Compare tes notes au fil du temps.", "Do your best days follow a good night’s sleep? Compare ratings over time.")],
          [t("À ton rythme", "At your pace"), t("Active un rappel si tu le souhaites, ou reviens quand tu en as envie.", "Set an optional reminder or come back whenever you like.")],
        ].map(([title, detail]) => (
          <div key={title}>
            <h2 className="font-medium">{title}</h2>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-zinc-400">{detail}</p>
          </div>
        ))}
      </section>
    </main>
  )
}
