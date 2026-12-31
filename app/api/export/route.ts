import { auth } from "@clerk/nextjs/server"
import { getCriteria, getEntries } from "@/lib/data"
import { formatCriterionValue, valueOf } from "@/lib/criteria"

const cell = (value: string | number | null | undefined) => {
  const text = value === null || value === undefined ? "" : String(value)
  return /[",\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export async function GET() {
  const { userId } = await auth()
  if (!userId) return new Response("Unauthorized", { status: 401 })
  const [criteria, entries] = await Promise.all([getCriteria(userId), getEntries(userId, "1900-01-01", "9999-12-31")])
  const header = ["date", "note_du_jour", ...criteria.map((c) => c.name), "tags", "note", "ville"]
  const rows = entries.map((e) => [
    e.day,
    e.rating,
    ...criteria.map((c) => {const value=valueOf(c,e);return value!==undefined&&(c.type==="duration"||c.type==="time"||c.type==="choice")?formatCriterionValue(c,value,"en"):value}),
    e.tags.join(" "),
    e.note,
    e.city && /^[=+@-]/.test(e.city) ? "'" + e.city : e.city,
  ])
  const csv = [header, ...rows].map((row) => row.map(cell).join(",")).join("\n")
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="dotday.csv"',
    },
  })
}
