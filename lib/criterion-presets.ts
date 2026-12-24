import type { CriterionType } from "./criteria"
import type { Goal } from "./goals"

type Preset = { fr: string; en: string; type: CriterionType; color: string; unit?: string; step?: number; inverted?: boolean; goal?: Goal }
export const PRESETS: { fr: string; en: string; items: Preset[] }[] = [
  { fr:"Sommeil & énergie", en:"Sleep & energy", items:[
    {fr:"Qualité du sommeil",en:"Sleep quality",type:"scale",color:"#818cf8"},
    {fr:"Temps de sommeil",en:"Sleep duration",type:"duration",color:"#6366f1"},
    {fr:"Heure du coucher",en:"Bedtime",type:"time",color:"#c084fc"},
    {fr:"Heure du réveil",en:"Wake up time",type:"time",color:"#facc15"},
    {fr:"Énergie",en:"Energy",type:"scale",color:"#fbbf24"},
  ]},
  {fr:"Santé & sport",en:"Health & fitness",items:[
    {fr:"Salle de sport",en:"Gym",type:"boolean",color:"#fb923c",goal:{kind:"weekly",count:3}},
    {fr:"Marche",en:"Walking",type:"duration",color:"#34d399"},
    {fr:"Pas",en:"Steps",type:"number",color:"#2dd4bf",step:500},
    {fr:"Poids",en:"Weight",type:"number",color:"#38bdf8",unit:"kg",step:0.1},
    {fr:"Eau",en:"Water",type:"number",color:"#0ea5e9",unit:"L",step:0.25},
    {fr:"Calories",en:"Calories",type:"number",color:"#f59e0b",unit:"kcal",step:100},
    {fr:"Protéines",en:"Protein",type:"number",color:"#84cc16",unit:"g",step:5},
    {fr:"Alcool",en:"Alcohol",type:"boolean",color:"#f472b6",inverted:true},
    {fr:"Étirements",en:"Stretching",type:"boolean",color:"#10b981"},
  ]},
  {fr:"Bien-être",en:"Wellbeing",items:[
    {fr:"Stress",en:"Stress",type:"scale",color:"#f87171",inverted:true},
    {fr:"Anxiété",en:"Anxiety",type:"scale",color:"#be185d",inverted:true},
    {fr:"Confiance",en:"Confidence",type:"scale",color:"#e879f9"},
    {fr:"Méditation",en:"Meditation",type:"duration",color:"#a78bfa"},
    {fr:"Temps dehors",en:"Time outdoors",type:"duration",color:"#15803d"},
    {fr:"Socialisation",en:"Socialized",type:"boolean",color:"#facc15"},
    {fr:"Gratitude",en:"Gratitude",type:"boolean",color:"#f472b6"},
  ]},
  {fr:"Productivité & loisirs",en:"Productivity & hobbies",items:[
    {fr:"Concentration",en:"Focus",type:"scale",color:"#2563eb"},
    {fr:"Travail profond",en:"Deep work",type:"duration",color:"#0891b2"},
    {fr:"Lecture",en:"Reading",type:"duration",color:"#a16207"},
    {fr:"Apprentissage",en:"Learning",type:"boolean",color:"#818cf8"},
    {fr:"Projet personnel",en:"Personal project",type:"duration",color:"#c084fc"},
    {fr:"Temps d’écran",en:"Screen time",type:"duration",color:"#64748b"},
    {fr:"Dépenses",en:"Spending",type:"number",color:"#10b981",unit:"€",step:1},
    {fr:"Musique",en:"Music practice",type:"boolean",color:"#e879f9",goal:{kind:"weekly",count:3}},
  ]},
]
