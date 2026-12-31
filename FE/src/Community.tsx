import { useState, type FormEvent } from 'react'
import {
  issues,
  sites,
  type Meal,
  meals,
  place,
  type Report,
  type Rating,
} from '../../catalog'
import { Star, MessageSquarePlus, Check, X } from 'lucide-react'
export type Feed = { reports: Report[]; ratings: Rating[] }
const api =
  import.meta.env.VITE_API_URL || 'https://canteenmap-api.onrender.com'
export async function request<T>(
  path: string,
  data?: object,
  key?: string,
): Promise<T> {
  const headers: Record<string, string> = {}
  if (key) headers.Authorization = 'Bearer ' + key
  if (data) headers['Content-Type'] = 'application/json'
  const response = await fetch(api + '/api/' + path, {
    method: data ? (key ? 'PATCH' : 'POST') : 'GET',
    headers,
    body: data ? JSON.stringify(data) : undefined,
    signal: AbortSignal.timeout(65000),
  })
  if (!response.ok)
    throw Error(
      response.status === 401
        ? 'Invalid moderator key.'
        : response.status === 429
          ? 'Please wait a minute before trying again.'
          : 'Could not save or load. Check your connection and retry.',
    )
  return response.status === 204 ? (undefined as T) : response.json()
}
function device() {
  const id = localStorage.getItem('canteen-device') || crypto.randomUUID()
  localStorage.setItem('canteen-device', id)
  return id
}
export function Rate({
  meal,
  rating,
  reload,
}: {
  meal: Meal
  rating?: Rating
  reload: () => void
}) {
  const [message, setMessage] = useState('')
  async function rate(stars: number) {
    setMessage('Saving…')
    try {
      await request('ratings', { meal: meal.id, device: device(), stars })
      setMessage('Rating saved.')
      reload()
    } catch (e) {
      setMessage((e as Error).message)
    }
  }
  return (
    <div className="box">
      <b>How clear is the nutrition information?</b>
      <p>
        {rating
          ? rating.stars + ' / 5 · ' + rating.votes + ' ratings'
          : 'Be the first to rate clarity.'}
      </p>
      <div className="row stars">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            disabled={message === 'Saving…'}
            aria-label={n + ' stars'}
            key={n}
            onClick={() => rate(n)}
          >
            <Star fill={n <= Number(rating?.stars) ? '#ffd765' : 'none'} />
          </button>
        ))}
      </div>
      <small role="status">{message}</small>
    </div>
  )
}
function Entry({ r }: { r: Report }) {
  const meal = meals.find((m) => m.id === r.meal)
  return (
    <div className="box">
      <small>
        {place(r.venue)?.name} · {r.created.slice(0, 10)}
      </small>
      <h3>
        {meal?.name} {r.kind}
        {r.price ? ' · $' + Number(r.price).toFixed(2) : ''}
      </h3>
      <p>{r.note}</p>
      <small>
        {r.status === 'approved'
          ? r.price && Number(r.count) >= 3
            ? 'Community confirmed · 3+ device reports'
            : 'Community report · check with staff'
          : r.status}
      </small>
    </div>
  )
}
export function Community({
  reports,
  initialMeal,
  dish,
  online,
  reload,
}: {
  reports: Report[]
  initialMeal: Meal | null
  dish: string
  online: string
  reload: () => void
}) {
  const [venue, setVenue] = useState(initialMeal?.venue || 'nt')
  const [meal, setMeal] = useState(initialMeal?.id || '')
  const [kind, setKind] = useState<string>(initialMeal ? issues[0] : 'New dish')
  const [note, setNote] = useState(dish)
  const [price, setPrice] = useState('')
  const [message, setMessage] = useState('')
  async function submit(e: FormEvent) {
    e.preventDefault()
    setMessage('Sending…')
    try {
      await request('contributions', {
        device: device(),
        meal: kind === 'New dish' ? '' : meal,
        venue,
        kind,
        note,
        price: kind === 'Price update' ? Number(price) : undefined,
      })
      setMessage('Pending review · Thank you for contributing.')
      setNote('')
      setPrice('')
    } catch (err) {
      setMessage((err as Error).message)
    }
  }
  return (
    <>
      <p>
        Suggest a meal, report a price or flag a preparation concern. A
        moderator reviews each submission before it appears.
      </p>
      <form onSubmit={submit}>
        <label>
          Venue
          <select
            value={venue}
            onChange={(e) => {
              setVenue(e.target.value)
              setMeal('')
              setKind('New dish')
            }}
          >
            {sites.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Contribution
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            {issues.map((i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
        </label>
        {kind !== 'New dish' && (
          <label>
            Menu item
            <select
              required
              value={meal}
              onChange={(e) => setMeal(e.target.value)}
            >
              <option value="">Choose an item</option>
              {meals
                .filter((m) => m.venue === venue)
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
            </select>
          </label>
        )}
        {kind === 'Price update' && (
          <label>
            Price in CAD
            <input
              required
              type="number"
              min=".01"
              max="150"
              step=".01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </label>
        )}
        <label>
          {kind === 'New dish' ? 'Dish name and details' : 'Details and source'}
          <textarea
            required
            minLength={2}
            maxLength={200}
            placeholder="Include a menu reference. Leave out personal details."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        <button className="primary" disabled={message === 'Sending…'}>
          <MessageSquarePlus />
          Submit for review
        </button>
        <p role="status">{message}</p>
      </form>
      <h3>Community updates</h3>
      <p>
        Three matching approved device reports within 30 days can confirm a
        price. Reports cannot certify allergens.
      </p>
      {!!online && (
        <button className="textButton" onClick={reload}>
          {online}
        </button>
      )}
      {reports.map((r) => (
        <Entry key={r.id} r={r} />
      ))}
      {!reports.length && !online && <p>No published reports yet.</p>}
    </>
  )
}
export function Admin() {
  const [key, setKey] = useState(''),
    [rows, setRows] = useState<Report[]>([]),
    [message, setMessage] = useState('')
  async function load() {
    setMessage('Loading…')
    try {
      const entries = await request<Report[]>(
        'admin/contributions',
        undefined,
        key,
      )
      setRows(entries)
      setMessage(entries.length + ' reports')
    } catch (e) {
      setMessage((e as Error).message)
    }
  }
  async function review(id: number, status: string) {
    try {
      await request('admin/contributions/' + id, { status }, key)
      await load()
    } catch (e) {
      setMessage((e as Error).message)
    }
  }
  return (
    <>
      <label>
        Moderator key
        <input
          type="password"
          value={key}
          onChange={(e) => {
            setKey(e.target.value)
            setRows([])
          }}
        />
      </label>
      <button className="primary" onClick={load}>
        Load reports
      </button>
      <p>{message}</p>
      <p>
        Check each source, remove personal details by rejecting the report, and
        treat all claims as community observations.
      </p>
      {rows.map((r) => (
        <div key={r.id}>
          <Entry r={r} />
          {r.status === 'pending' && (
            <div className="row">
              <button
                className="primary"
                onClick={() => review(r.id, 'approved')}
              >
                <Check />
                Approve
              </button>
              <button
                className="secondary"
                onClick={() => review(r.id, 'rejected')}
              >
                <X />
                Reject
              </button>
            </div>
          )}
        </div>
      ))}
    </>
  )
}
