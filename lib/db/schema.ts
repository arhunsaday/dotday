import { sql } from "drizzle-orm"
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core"

import type { GoalVersion } from "../goals"
import type { CriterionOption } from "../criteria"

export const criterionType = pgEnum("criterion_type", ["scale", "boolean", "number", "duration", "time", "choice"])

export const userSettings = pgTable("user_settings", {
  userId: text("user_id").primaryKey(),
  timezone: text("timezone").notNull().default("Europe/Paris"),
  reminderEnabled: boolean("reminder_enabled").notNull().default(false),
  reminderTime: text("reminder_time").notNull().default("21:30"),
  lastReminderOn: date("last_reminder_on"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
})

export const criteria = pgTable(
  "criteria",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    name: text("name").notNull(),
    type: criterionType("type").notNull(),
    inverted: boolean("inverted").notNull().default(false),
    color: text("color").notNull(),
    unit: text("unit"),
    step: real("step").notNull().default(1),
    position: integer("position").notNull(),
    goals: jsonb("goals").$type<GoalVersion[]>().notNull().default(sql`'[]'::jsonb`),
    options: jsonb("options").$type<CriterionOption[]>().notNull().default(sql`'[]'::jsonb`),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("criteria_user_idx").on(t.userId, t.position)],
)

export const entries = pgTable(
  "entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    day: date("day").notNull(),
    rating: smallint("rating"),
    city: text("city"),
    note: text("note").notNull().default(""),
    photos: jsonb("photos").$type<string[]>(),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("entries_user_day").on(t.userId, t.day)],
)

export const entryValues = pgTable(
  "entry_values",
  {
    entryId: uuid("entry_id")
      .notNull()
      .references(() => entries.id, { onDelete: "cascade" }),
    criterionId: uuid("criterion_id")
      .notNull()
      .references(() => criteria.id, { onDelete: "cascade" }),
    value: real("value").notNull(),
  },
  (t) => [primaryKey({ columns: [t.entryId, t.criterionId] })],
)

export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    endpoint: text("endpoint").primaryKey(),
    userId: text("user_id").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("push_subscriptions_user_idx").on(t.userId)],
)

// A single versioned document keeps manual ordering and edits atomic per account.
export const sinceLists = pgTable("since_lists", {
  userId: text("user_id").primaryKey(),
  revision: integer("revision").notNull(),
  data: jsonb("data").$type<import("../since").List>().notNull(),
})
