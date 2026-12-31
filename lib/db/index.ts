import "server-only"
import { neon } from "@neondatabase/serverless"
import { drizzle as drizzleNeon, type NeonHttpDatabase } from "drizzle-orm/neon-http"
import { drizzle as drizzleNode } from "drizzle-orm/node-postgres"
import { Pool } from "pg"
import * as schema from "./schema"

const url = process.env.DATABASE_URL!
const local = /^postgres(ql)?:\/\//.test(url) && !url.includes("neon.tech")

// Local Postgres is only for development. Keep the Neon HTTP type so existing queries stay valid.
export const db: NeonHttpDatabase<typeof schema> = local
  ? (drizzleNode(new Pool({ connectionString: url }), { schema }) as unknown as NeonHttpDatabase<typeof schema>)
  : drizzleNeon(neon(url), { schema })
