import express from 'express'
import cors from 'cors'
import { rateLimit } from 'express-rate-limit'
import { drizzle } from 'drizzle-orm/node-postgres'
import pg from 'pg'
import { eq, and, desc, sql } from 'drizzle-orm'
import { createHash } from 'node:crypto'
import { meals, schools, venues } from '../../catalog.ts'
import {
  votes,
  reports,
  publicFields,
  contribution,
  ratingInput,
} from './schema.ts'

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 4,
  connectionTimeoutMillis: 6000,
})
const db = drizzle(pool)
const app = express()
app.set('trust proxy', 1)
app.use(
  cors({
    origin: [
      'https://canteenmap.vercel.app',
      'https://canteenmap-ai.vercel.app',
      'https://canteenmap-toronto.vercel.app',
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      process.env.FRONTEND_URL || 'http://localhost:4173',
    ],
  }),
)
app.use(express.json({ limit: '6kb' }))
app.get('/health', (_req, res) => res.json({ status: 'ok' }))
app.get('/api/schools', (_req, res) => res.json(schools))
app.get('/api/venues', (_req, res) => res.json(venues))
app.get('/api/meals', (req, res) => {
  const term = String(req.query.q || '').toLowerCase()
  res.json(
    meals.filter(
      (m) =>
        (!req.query.venue || m.venue === req.query.venue) &&
        m.name.toLowerCase().includes(term),
    ),
  )
})
app.get('/api/meals/:id', (req, res) => {
  const meal = meals.find((m) => m.id === req.params.id)
  if (meal) res.json(meal)
  else res.sendStatus(404)
})
const writeLimit = rateLimit({ windowMs: 60000, limit: 15 })
const deviceId = (id: string) => createHash('sha256').update(id).digest('hex')
let initialized: Promise<void> | undefined
async function tables() {
  await pool.query(`
 CREATE TABLE IF NOT EXISTS reports(
  id serial PRIMARY KEY, device text NOT NULL, meal text NOT NULL, venue text NOT NULL,
  kind text NOT NULL,note text NOT NULL,cents integer,status text DEFAULT 'pending' NOT NULL,
  created timestamptz DEFAULT now() NOT NULL);
 CREATE TABLE IF NOT EXISTS votes(meal text NOT NULL,device text NOT NULL,stars integer NOT NULL,PRIMARY KEY(meal,device));
 CREATE UNIQUE INDEX IF NOT EXISTS pending_report ON reports(device,venue,meal,kind,note,coalesce(cents,0)) WHERE status='pending';
 `)
}
app.use('/api', async (_req, res, next) => {
  try {
    initialized ??= tables()
    await initialized
    next()
  } catch {
    initialized = undefined
    res.status(503).json({ error: 'Community storage unavailable' })
  }
})
app.get('/api/community', async (_req, res) => {
  const approved = await db
    .select({
      ...publicFields,
      price: sql<number | null>`${reports.cents} / 100.0`.mapWith(Number),
      count:
        sql<number>`(select count(distinct r.device) from reports r where r.venue=reports.venue and r.meal=reports.meal and r.kind=reports.kind and r.cents=reports.cents and r.status='approved' and r.created>now()-interval '30 days')`.mapWith(
          Number,
        ),
    })
    .from(reports)
    .where(eq(reports.status, 'approved'))
    .orderBy(desc(reports.id))
    .limit(250)
  const ratings = await db
    .select({
      meal: votes.meal,
      stars: sql<number>`round(avg(stars),1)`.mapWith(Number),
      votes: sql<number>`count(*)`.mapWith(Number),
    })
    .from(votes)
    .groupBy(votes.meal)
  res.set('Cache-Control', 'no-store').json({ reports: approved, ratings })
})
app.post('/api/contributions', writeLimit, async (req, res) => {
  const input = contribution.safeParse(req.body)
  if (!input.success) {
    res.sendStatus(400)
    return
  }
  const { device, price, ...fields } = input.data
  const [row] = await db
    .insert(reports)
    .values({
      ...fields,
      device: deviceId(device),
      cents: price ? Math.round(price * 100) : null,
    })
    .onConflictDoNothing()
    .returning(publicFields)
  res.status(row ? 201 : 200).json({ status: 'pending', id: row?.id })
})
app.post('/api/ratings', writeLimit, async (req, res) => {
  const input = ratingInput.safeParse(req.body)
  if (!input.success) {
    res.sendStatus(400)
    return
  }
  const { device, stars, meal } = input.data
  await db
    .insert(votes)
    .values({ device: deviceId(device), meal, stars })
    .onConflictDoUpdate({ target: [votes.meal, votes.device], set: { stars } })
  res.sendStatus(204)
})
app.use('/api/admin', writeLimit, (req, res, next) => {
  if (
    !process.env.ADMIN_KEY ||
    req.headers.authorization !== 'Bearer ' + process.env.ADMIN_KEY
  ) {
    res.sendStatus(401)
    return
  }
  res.setHeader('Cache-Control', 'no-store')
  next()
})
app.get('/api/admin/contributions', async (_req, res) => {
  res.json(
    await db
      .select({
        ...publicFields,
        price: sql<number | null>`cents/100.0`.mapWith(Number),
      })
      .from(reports)
      .orderBy(desc(reports.id))
      .limit(500),
  )
})
app.patch('/api/admin/contributions/:id', async (req, res) => {
  const id = Number(req.params.id),
    status = req.body?.status
  if (!Number.isSafeInteger(id) || !['approved', 'rejected'].includes(status)) {
    res.sendStatus(400)
    return
  }
  const updated = await db
    .update(reports)
    .set({ status })
    .where(and(eq(reports.id, id), eq(reports.status, 'pending')))
    .returning({ id: reports.id })
  res.sendStatus(updated.length ? 204 : 409)
})
app.use(((err, req, res, next) => {
  const status = err.status === 400 || err.status === 413 ? err.status : 503
  res
    .status(status)
    .json({
      error: status === 503 ? 'Community unavailable' : 'Invalid request',
    })
}) as express.ErrorRequestHandler)
app.listen(Number(process.env.PORT || 8080), '0.0.0.0')
