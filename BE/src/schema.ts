import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
  primaryKey,
} from 'drizzle-orm/pg-core'
import { z } from 'zod'
import { issues, meals, sites } from '../../catalog.ts'
const anonymous = z.object({ device: z.uuid(), meal: z.string().max(90) })
export const ratingInput = anonymous
  .extend({ stars: z.number().int().min(1).max(5) })
  .refine((v) => meals.some((m) => m.id === v.meal))
export const contribution = anonymous
  .extend({
    venue: z.string(),
    kind: z.enum(issues),
    note: z.string().trim().min(2).max(200),
    price: z.number().min(0.01).max(150).optional(),
  })
  .refine(
    (v) =>
      sites.some((s) => s.id === v.venue) &&
      (v.kind === 'New dish'
        ? v.meal === ''
        : meals.some((m) => m.id === v.meal && m.venue === v.venue)) &&
      (v.kind === 'Price update') === (v.price !== undefined),
  )
export const reports = pgTable('reports', {
  id: serial().primaryKey(),
  device: text().notNull(),
  meal: text().notNull(),
  venue: text().notNull(),
  kind: text().notNull(),
  note: text().notNull(),
  cents: integer(),
  status: text().default('pending').notNull(),
  created: timestamp({ withTimezone: true }).defaultNow().notNull(),
})
export const votes = pgTable(
  'votes',
  {
    meal: text().notNull(),
    device: text().notNull(),
    stars: integer().notNull(),
  },
  (v) => [primaryKey({ columns: [v.meal, v.device] })],
)
export const publicFields = {
  id: reports.id,
  meal: reports.meal,
  venue: reports.venue,
  kind: reports.kind,
  note: reports.note,
  created: reports.created,
  status: reports.status,
}
