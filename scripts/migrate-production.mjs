import { spawnSync } from "node:child_process"
import { neon } from "@neondatabase/serverless"

// After a successful production build only, before promotion.
// Preview/local builds never mutate a shared database.
if (process.env.VERCEL_ENV === "production") {
  const result=spawnSync("pnpm",["db:migrate"],{stdio:"inherit"})
  if (result.error || result.status!==0) process.exit(1)
  try {
    const sql = neon(process.env.DATABASE_URL)
    const [row] = await sql`select
      exists (select 1 from information_schema.columns where table_schema='public' and table_name='entries' and column_name='city' and data_type='text') as city,
      to_regclass('public.since_lists') is not null as since_lists,
      exists (select 1 from information_schema.columns where table_schema='public' and table_name='entries' and column_name='photos' and data_type='jsonb') as photos,
      exists (select 1 from information_schema.columns where table_schema='public' and table_name='criteria' and column_name='goals' and data_type='jsonb') as goals,
      exists (select 1 from information_schema.columns where table_schema='public' and table_name='criteria' and column_name='options' and data_type='jsonb') as options,
      ('duration' = any(enum_range(null::criterion_type)::text[]) and 'time' = any(enum_range(null::criterion_type)::text[]) and 'choice' = any(enum_range(null::criterion_type)::text[])) as types`
    if(!row?.goals || !row.options || !row.types || !row.photos || !row.since_lists || !row.city) throw new Error("Missing required schema")
    console.log("Dotday production schema verified")
  } catch {
    console.error("Dotday production schema verification failed; refusing promotion.")
    process.exit(1)
  }
} else if (process.env.VERCEL_GIT_COMMIT_REF==="main" && !process.env.VERCEL_ENV) {
  console.error("Missing VERCEL_ENV; cannot safely select migration target.")
  process.exit(1)
}
