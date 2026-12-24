"use client"

import { useState } from "react"
import { Caveat } from "next/font/google"
import Link from "next/link"
import { ArrowUpRight, Check } from "lucide-react"
import { Logo } from "@/components/logo"
import { useLocale } from "@/components/locale"
import { MOODS } from "@/lib/criteria"
import { MOOD_EN } from "@/lib/locale"
import styles from "./welcome.module.css"

const hand = Caveat({ subsets: ["latin"], weight: "600" })
const example = [3, 4, 5, 4, 2, 1, 3, 4, 4, 5, 3, 2, 4, 5, 4, 3, 5, 4, 4, 3, 2, 1, 3, 5]

export function Welcome() {
  const { t } = useLocale()
  const [rating, setRating] = useState(4)
  const label = (index: number) => t(MOODS[index].label, MOOD_EN[index])
  const steps = [
    [t("Note ta journée", "Rate your day"), t("Choisis une couleur de 1 à 5. Ajoute une phrase et des tags pour te souvenir de ce qui a compté.", "Choose a color from 1 to 5. Add a sentence and tags to remember what mattered.")],
    [t("Suis tes habitudes", "Track your habits"), t("Crée tes propres critères, comme tes heures de sommeil ou tes sorties à vélo. Fixe un objectif et active un rappel si tu le souhaites.", "Create your own criteria, like hours of sleep or bike rides. Set a goal and turn on a reminder if you like.")],
    [t("Relis ton année", "Look back at your year"), t("Chaque case du calendrier correspond à une journée. Ouvre-la pour relire ta note ou explore les tendances pour voir ce qui accompagne tes bons jours.", "Each calendar square is a day. Open it to revisit your note or explore trends to see what your good days have in common.")],
  ]

  return (
    <main className={styles.paper}>
      <div className="mx-auto max-w-6xl px-6 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+3rem)] sm:px-12">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Logo className="size-8 rounded-md bg-zinc-950 p-0.5" /> Dotday
          </div>
          <Link href="/sign-in" className="flex items-center gap-1 py-3 font-medium hover:underline">
            {t("Connexion", "Sign in")} <ArrowUpRight size={17} />
          </Link>
        </header>

        <div className="grid items-center gap-14 py-12 md:py-20 lg:grid-cols-[1.15fr_1fr] lg:gap-20 lg:py-24">
          <section>
            <h1 className={styles.headline}>
              {t("Une ", "One ")}<em>{t("couleur", "color")}</em><br />{t("par jour.", "a day.")}
            </h1>
            <p className="mt-7 max-w-md text-base leading-relaxed text-stone-700 sm:text-lg">
              {t("Dotday est un journal d’humeur. Chaque soir, choisis la couleur de ta journée et note tes habitudes. Au fil des semaines, découvre si tu te sens mieux les jours où tu bouges, dors plus ou vois tes amis.", "Dotday is a mood journal. Each evening, pick a color for your day and log your habits. Over time, see if you feel better on days you exercise, sleep longer or see friends.")}
            </p>
            <Link href="/sign-in" className="mt-7 inline-flex rounded-full bg-stone-950 px-7 py-4 font-semibold text-white hover:bg-stone-700">
              {t("Créer mon journal", "Start my journal")}
            </Link>
          </section>

          <figure className="mx-auto w-full max-w-[26rem]">
            <figcaption className={hand.className + " mb-4 flex items-center justify-between text-3xl"}>
              {t("Mon mois de mars", "My March")}
              <svg width="61" height="54" viewBox="0 0 61 54" fill="none" stroke="#dc9200" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                <path d="M43 29C44 11 19 10 18 26S41 45 43 26M30 7l1-5M45 13l6-6M50 26l8-1M46 39l7 6M30 46v6M15 40l-6 7M10 26l-8 1M16 13l-6-6"/>
              </svg>
            </figcaption>
            <div className={hand.className + " grid -rotate-2 grid-cols-7 gap-1.5 text-center sm:gap-2"} aria-hidden="true">
              {t("LUN MAR MER JEU VEN SAM DIM", "MON TUE WED THU FRI SAT SUN").split(" ").map(day => <span key={day}>{day}</span>)}
              {Array.from({ length: 31 }, (_, i) => {
                const value = i === example.length ? rating : example[i]
                return (
                  <span key={i} className={styles.day} data-active={i === example.length}
                    style={{ backgroundColor: value ? MOODS[value - 1].color : undefined }}>
                    {i + 1}
                  </span>
                )
              })}
              <span className="col-span-4 flex items-center pl-[8%] gap-1 text-xl sm:text-2xl">
                <svg width="42" height="50" viewBox="0 0 42 50" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M40 36Q12 36 7 3M1 14L7 3l11 9" />
                </svg>
                {t("aujourd’hui", "today")}
              </span>
            </div>
            <p className="mt-6 text-center text-sm" aria-live="polite">
              {t("Essaie une couleur pour le 25 mars", "Try a color for March 25")} · <b>{label(rating - 1)}</b>
            </p>
            <div role="group" aria-label={t("Exemple de journée", "Sample day")} className="mt-2 flex justify-center">
              {MOODS.map(({ color, value, ink }) => (
                <button key={value} type="button" aria-pressed={rating === value}
                  aria-label={label(value - 1)} title={label(value - 1)} onClick={() => setRating(value)}
                  className="grid size-12 place-items-center rounded-lg hover:bg-black/5">
                  <span className="grid size-9 place-items-center rounded-xl font-semibold" style={{ background: color, color: ink }}>
                    {rating === value ? <Check size={19} /> : value}
                  </span>
                </button>
              ))}
            </div>
          </figure>
        </div>

        <section className="grid gap-8 border-t border-stone-300 pt-9 md:grid-cols-3">
          {steps.map(([title, detail], i) => (
            <div key={title}>
              <h2 className="flex items-center gap-3 text-lg font-semibold tracking-tight">
                <span className={hand.className + " text-2xl text-orange-800"}>0{i + 1}</span>{title}
              </h2>
              <p className="mt-2 text-[15px] leading-relaxed text-stone-700">{detail}</p>
            </div>
          ))}
        </section>
      </div>
    </main>
  )
}
