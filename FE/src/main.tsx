import { useState, useRef, useEffect, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import {
  ArrowLeftRight,
  Bookmark,
  ChevronDown,
  ChevronLeft,
  Compass,
  MapPin,
  Map as MapIcon,
  ScanLine,
  Search,
  SlidersHorizontal,
  UsersRound,
  UserRound,
  X,
  List,
  School,
  Utensils,
  Leaf,
  ArrowUpDown,
  Check,
  MessageCircleQuestion,
} from 'lucide-react'
import '@fontsource-variable/plus-jakarta-sans'
import './styles.css'
import { meals, schools, place, type Meal } from '../../catalog'
import {
  value,
  currency,
  initial,
  distance,
  matchesDiet,
  status,
  orders,
  toggle,
} from './logic'
import { Ask, Preferences, Details, Nutrition, Alert } from './Details'
import { FoodMap } from './Map'
import { Scanner } from './Scanner'
import { request, Community, Admin, type Feed } from './Community'

function useStored<T>(key: string, fallback: T): [T, (v: T) => void] {
  const [v, set] = useState<T>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback
    } catch {
      return fallback
    }
  })
  return [
    v,
    (next: T) => {
      set(next)
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        /* Allow temporary preferences in private browsing. */
      }
    },
  ]
}
const nav = [
  ['Explore', Compass],
  ['Scan', ScanLine],
  ['Compare', ArrowLeftRight],
  ['Community', UsersRound],
] as const
function App() {
  const [school, chooseSchool] = useStored('cm-school', schools[0].id)
  const [profile, apply] = useStored('cm-profile', initial)
  const [saved, save] = useStored<string[]>('cm-favourites', [])
  const [prices, setPrices] = useStored<Record<string, number>>('cm-prices', {})
  const [pins, setPins] = useState<string[]>([])
  const [query, search] = useState('')
  const [venue, pick] = useState('')
  const [hover, setHover] = useState('')
  const [bookmarks, showSaved] = useState(false)
  const [showMap, setMap] = useState(false)
  const [stack, setStack] = useState<string[]>(
    location.hash === '#admin' ? ['Moderation'] : [],
  )
  const panel = stack.at(-1) || ''
  const [id, select] = useState('')
  const [dish, setDish] = useState('')
  const [feed, setFeed] = useState<Feed>({ reports: [], ratings: [] })
  const [online, setOnline] = useState('Connecting to community…')
  const dialog = useRef<HTMLDialogElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const target = place(school)
  const near = (m: Meal) => distance(target, place(m.venue))
  const byValue = profile.sort.endsWith('/ $')
  async function load() {
    setOnline('Connecting to community…')
    try {
      setFeed(await request('community'))
      setOnline('')
    } catch {
      setOnline('Community unavailable · Retry')
    }
  }
  useEffect(() => {
    load()
  }, [])
  useEffect(() => {
    if (panel) {
      if (!dialog.current?.open) dialog.current?.showModal()
      dialog.current?.scrollTo(0, 0)
    } else dialog.current?.close()
  }, [panel])
  useEffect(() => {
    list.current?.scrollTo(0, 0)
  }, [venue, school, query, profile, bookmarks])
  const open = (name: string) => setStack((s) => [...s, name])
  const back = () => setStack((s) => s.slice(0, -1))
  const close = () => setStack([])
  const all: Meal[] = useMemo(() => {
    const records = meals.map((m) => {
      const report = feed.reports.find(
        (r) => r.meal === m.id && Number(r.count) >= 3 && r.price,
      )
      if (prices[m.id])
        return { ...m, price: prices[m.id], priceSource: 'Your price' }
      if (report)
        return {
          ...m,
          price: Number(report.price),
          priceSource: 'Community price',
        }
      return m
    })
    for (const r of feed.reports.filter((r) => r.kind === 'New dish'))
      records.push({
        id: 'report-' + r.id,
        name: r.note,
        venue: r.venue,
        image: '',
        price: 0,
        priceSource: 'Community suggestion',
        source: '',
        partial: true,
        contains: [],
        may: [],
        nutrients: {},
        tags: [],
      })
    return records
  }, [feed, prices])
  const filtered = all.filter((m) => {
    if (bookmarks && !saved.includes(m.id)) return false
    if (
      !(m.name + ' ' + place(m.venue).name)
        .toLowerCase()
        .includes(query.toLowerCase().trim())
    )
      return false
    if (profile.budget && (!m.price || m.price > +profile.budget)) return false
    if (!matchesDiet(m, profile.diet)) return false
    if (
      profile.allergies.length &&
      profile.hide &&
      status(m, profile.allergies, feed.reports).kind !== 'neutral'
    )
      return false
    return !byValue || value(m, profile.sort) !== null
  })
  const riskRank = (m: Meal) =>
    profile.allergies.length
      ? ['neutral', 'caution', 'danger'].indexOf(
          status(m, profile.allergies, feed.reports).kind,
        )
      : 0
  filtered.sort((a, b) => {
    const diff = riskRank(a) - riskRank(b)
    if (diff) return diff
    if (byValue) return value(b, profile.sort)! - value(a, profile.sort)!
    if (profile.sort === 'Closest') return near(a) - near(b)
    if (profile.sort === 'Lowest price')
      return (a.price || Infinity) - (b.price || Infinity)
    return 0
  })
  const results = filtered.filter((m) => !venue || m.venue === venue)
  const current = all.find((m) => m.id === id) || all[0]
  const compared = (pins.length ? pins : ['roast', 'mama-burger'])
    .map((k) => all.find((m) => m.id === k)!)
    .filter(Boolean)
  const count =
    profile.diet.length + profile.allergies.length + Number(!!profile.budget)
  const go = (tab: string) => {
    select('')
    setDish('')
    if (tab === 'Explore') {
      close()
      showSaved(false)
      pick('')
      search('')
      setMap(false)
    } else open(tab)
  }
  function openVenue(key: string) {
    pick(key)
    setMap(false)
  }
  function chooseCompare(key: string) {
    const selected = toggle(pins, key).slice(-2)
    setPins(selected)
    if (selected.length === 2) open('Compare')
  }
  function changePrice(price: number) {
    setPrices({ ...prices, [current.id]: price })
  }
  return (
    <>
      <header className="header">
        <button className="brand" onClick={() => go('Explore')}>
          <img src="/pin.svg" alt="" />
          CanteenMap
        </button>
        <nav>
          {nav.map(([name, Icon]) => (
            <button
              key={name}
              className={
                (!panel && name === 'Explore') || panel === name ? 'active' : ''
              }
              onClick={() => go(name)}
            >
              <Icon />
              {name}
              {name === 'Compare' && pins.length > 0 && (
                <sup>{pins.length}</sup>
              )}
            </button>
          ))}
        </nav>
        <div className="row account">
          <button
            className={'circle ' + (bookmarks ? 'chosen' : '')}
            title="Saved meals"
            aria-label="Saved meals"
            onClick={() => {
              showSaved(!bookmarks)
              pick('')
              setMap(false)
            }}
          >
            <Bookmark fill={bookmarks ? 'currentColor' : 'none'} />
          </button>
          <button className="profileBtn" onClick={() => open('My profile')}>
            <i>
              <UserRound size={19} />
            </i>
            <span>My profile</span>
            <ChevronDown size={16} />
          </button>
        </div>
      </header>
      <main className={showMap ? 'mobileMap' : ''}>
        <div className="discovery">
          <div className="tools">
            <div className="row between">
              <h1>{bookmarks ? 'Saved meals' : 'Find your lunch'}</h1>
              <button className="askBtn" onClick={() => open('Ask card')}>
                <MessageCircleQuestion />
                Ask card
              </button>
            </div>
            <div className="schoolSelect row">
              <MapPin size={18} />
              {target.name}
              <ChevronDown size={15} />
              <select
                aria-label="Choose school"
                value={school}
                onChange={(e) => {
                  chooseSchool(e.target.value)
                  pick('')
                }}
              >
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="row search">
              <div>
                <Search />
                <input
                  placeholder="Search meals or restaurants"
                  aria-label="Search meals or restaurants"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                {query && (
                  <button aria-label="Clear search" onClick={() => search('')}>
                    <X />
                  </button>
                )}
              </div>
              <button className="filters" onClick={() => open('Filters')}>
                <SlidersHorizontal />
                Filters{count > 0 ? ' (' + count + ')' : ''}
              </button>
            </div>
            <div className="chips">
              <button
                className={'chip ' + (!venue && !bookmarks ? 'selected' : '')}
                onClick={() => {
                  pick('')
                  showSaved(false)
                }}
              >
                <Utensils />
                All meals
              </button>
              <button
                className={'chip ' + (profile.budget === '7' ? 'selected' : '')}
                onClick={() =>
                  apply({
                    ...profile,
                    budget: profile.budget === '7' ? '' : '7',
                  })
                }
              >
                $7 or less
              </button>
              <button
                className={
                  'chip ' +
                  (profile.diet.includes('Vegetarian') ? 'selected' : '')
                }
                onClick={() =>
                  apply({
                    ...profile,
                    diet: toggle(profile.diet, 'Vegetarian'),
                  })
                }
              >
                <Leaf />
                Vegetarian
              </button>
              <button
                className={
                  'chip ' + (profile.sort === 'Protein / $' ? 'selected' : '')
                }
                onClick={() =>
                  apply({
                    ...profile,
                    sort:
                      profile.sort === 'Protein / $'
                        ? 'Featured'
                        : 'Protein / $',
                  })
                }
              >
                Protein / $
              </button>
            </div>
            {venue && (
              <button className="chip selected" onClick={() => pick('')}>
                {place(venue).name}
                <X />
              </button>
            )}
            {profile.allergies.length > 0 && (
              <button className="textButton" onClick={() => open('Filters')}>
                Alerts · {profile.allergies.join(', ')}
              </button>
            )}
          </div>
          <div className="feed" ref={list}>
            <div className="row between summary">
              <b>
                {results.length} {results.length === 1 ? 'meal' : 'meals'}
              </b>
              <span className="muted">Sample prices · CAD</span>
              <div className="sort row">
                <ArrowUpDown />
                {profile.sort}
                <ChevronDown />
                <select
                  aria-label="Sort meals"
                  value={profile.sort}
                  onChange={(e) => apply({ ...profile, sort: e.target.value })}
                >
                  {orders.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </div>
            </div>
            {byValue && (
              <p>
                Ranked by grams per CAD within each alert level. Missing data is
                excluded.
              </p>
            )}
            {!results.length && (
              <div className="empty">
                <School />
                <h3>No matching meals</h3>
                <p>
                  Check your search and filters. Some items are missing verified
                  dietary information.
                </p>
                <button
                  className="secondary"
                  onClick={() => {
                    search('')
                    pick('')
                    showSaved(false)
                    open('Filters')
                  }}
                >
                  Review filters
                </button>
              </div>
            )}
            {results.map((m, index) => (
              <article
                key={m.id}
                onMouseEnter={() => setHover(m.venue)}
                onMouseLeave={() => setHover('')}
              >
                <button
                  className="mealTile"
                  onClick={() => {
                    select(m.id)
                    open(m.source ? 'Meal details' : 'Community suggestion')
                  }}
                >
                  {m.image ? (
                    <img alt="" src={'/food/' + m.image + '.jpg'} />
                  ) : (
                    <span className="placeholder">
                      <Utensils />
                    </span>
                  )}
                  <div className="mealBody">
                    <div className="meta">
                      {place(m.venue).name} <span>·</span> {near(m)} m
                    </div>
                    <h3>{m.name}</h3>
                    <div className="stats">
                      {m.nutrients.calories != null
                        ? m.nutrients.calories +
                          ' kcal  ·  ' +
                          m.nutrients.protein +
                          ' g protein  ·  ' +
                          m.nutrients.fibre +
                          ' g fibre'
                        : 'Nutrition unavailable'}
                    </div>
                    <Alert meal={m} profile={profile} feed={feed} />
                    <div className="price">
                      {currency(m.price)}
                      {byValue ? (
                        <small>
                          {index === 0 && riskRank(m) === 0
                            ? 'Best value · '
                            : ''}
                          {value(m, profile.sort)?.toFixed(2)} g/$
                        </small>
                      ) : m.tags.includes('Vegetarian') ? (
                        <small>
                          <Leaf /> Vegetarian
                        </small>
                      ) : (
                        m.priceSource && <small>{m.priceSource}</small>
                      )}
                    </div>
                  </div>
                </button>
                <button
                  className="save"
                  aria-label={'Save ' + m.name}
                  aria-pressed={saved.includes(m.id)}
                  onClick={() => save(toggle(saved, m.id))}
                >
                  <Bookmark
                    fill={saved.includes(m.id) ? 'currentColor' : 'none'}
                  />
                </button>
                {m.source && (
                  <button
                    className={
                      'compareBtn ' + (pins.includes(m.id) ? 'added' : '')
                    }
                    aria-label={'Compare ' + m.name}
                    title="Select for comparison"
                    onClick={() => chooseCompare(m.id)}
                  >
                    {pins.includes(m.id) ? <Check /> : <ArrowLeftRight />}
                  </button>
                )}
              </article>
            ))}
            <p className="foot">
              Illustrative photos · Distances are straight-line estimates. Check
              prices and availability with the venue.
            </p>
          </div>
          {pins.length === 1 && (
            <button className="compareBar" onClick={() => open('Compare')}>
              Choose a second meal <ArrowLeftRight />
            </button>
          )}
        </div>
        <FoodMap
          school={school}
          meals={filtered}
          active={venue}
          pick={openVenue}
          scan={() => go('Scan')}
          hover={hover}
          alertLevel={riskRank}
        />
        <button className="mobileToggle" onClick={() => setMap(!showMap)}>
          {showMap ? (
            <>
              <List />
              List
            </>
          ) : (
            <>
              <MapIcon />
              Map
            </>
          )}
        </button>
      </main>
      <dialog
        ref={dialog}
        onCancel={(e) => {
          e.preventDefault()
          close()
        }}
        onClick={(e) => {
          if (e.target === dialog.current) close()
        }}
      >
        {panel && (
          <motion.div
            className="sheet"
            initial={{ opacity: 0, y: 7 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
          >
            <div className="row sheetTop">
              {stack.length > 1 && (
                <button aria-label="Back" onClick={back}>
                  <ChevronLeft />
                </button>
              )}
              <h2>
                {panel === 'Meal details'
                  ? current.name
                  : panel === 'Scan'
                    ? 'AllerGuard'
                    : panel === 'Compare'
                      ? 'Compare meals'
                      : panel}
              </h2>
              <button className="circle" aria-label="Close" onClick={close}>
                <X />
              </button>
            </div>
            {stack.includes('Scan') && (
              <div hidden={panel !== 'Scan'}>
                <Scanner
                  allergies={profile.allergies}
                  edit={() => open('My profile')}
                  ask={() => open('Ask card')}
                  share={(d) => {
                    setDish(d)
                    select('')
                    open('Community')
                  }}
                />
              </div>
            )}
            {['My profile', 'Filters'].includes(panel) && (
              <Preferences
                profile={profile}
                apply={(p) => {
                  apply(p)
                  back()
                }}
              />
            )}
            {panel === 'Ask card' && (
              <Ask
                selected={profile.allergies}
                edit={() => open('My profile')}
              />
            )}
            {panel === 'Meal details' && (
              <Details
                meal={current}
                profile={profile}
                feed={feed}
                reload={load}
                updatePrice={changePrice}
                ask={() => open('Ask card')}
                compare={() => {
                  setPins([id])
                  open('Compare')
                }}
                share={() => {
                  setDish('')
                  open('Community')
                }}
              />
            )}
            {panel === 'Community suggestion' && (
              <>
                <h3>{current.name}</h3>
                <p>
                  Community suggestion at {place(current.venue).name}.
                  Ingredients and nutrition are unverified. Ask the vendor
                  before ordering.
                </p>
                <button className="primary" onClick={() => open('Ask card')}>
                  Ask card
                </button>
              </>
            )}
            {panel === 'Compare' && (
              <>
                <div className="compareGrid">
                  {[0, 1].map((i) => {
                    const m = compared[i]
                    return (
                      <section key={i}>
                        <select
                          aria-label={'Meal ' + (i + 1)}
                          value={m?.id || ''}
                          onChange={(e) => {
                            const next = compared.map((c) => c.id)
                            next[i] = e.target.value
                            setPins(next)
                          }}
                        >
                          <option disabled value="">
                            Select meal
                          </option>
                          {meals.map((n) => (
                            <option
                              disabled={n.id === compared[1 - i]?.id}
                              value={n.id}
                              key={n.id}
                            >
                              {n.name}
                            </option>
                          ))}
                        </select>
                        {m && (
                          <>
                            <img src={'/food/' + m.image + '.jpg'} alt="" />
                            <h3>{currency(m.price)}</h3>
                            <small>
                              {m.priceSource || 'Sample price'} · CAD
                            </small>
                            <Alert meal={m} profile={profile} feed={feed} />
                          </>
                        )}
                      </section>
                    )
                  })}
                </div>
                {compared.length === 2 ? (
                  <>
                    <Nutrition items={compared} />
                    {['Protein / $', 'Fibre / $'].map((order) => {
                      const [x, y] = compared.map((m) => value(m, order))
                      if (x === null || y === null || x === y) return null
                      return (
                        <p className="box" key={order}>
                          {compared[x > y ? 0 : 1].name} provides{' '}
                          <b>
                            {Math.abs(x - y).toFixed(2)} g more{' '}
                            {order.split(' ')[0].toLowerCase()} per CAD
                          </b>
                          .
                        </p>
                      )
                    })}
                  </>
                ) : (
                  <p>
                    Pick a second meal to compare nutrients and cost per
                    serving.
                  </p>
                )}
                <button
                  className="secondary"
                  onClick={() => {
                    setPins([])
                    close()
                  }}
                >
                  Clear comparison
                </button>
              </>
            )}
            {panel === 'Community' && (
              <Community
                initialMeal={id ? current : null}
                dish={dish}
                reports={feed.reports}
                online={online}
                reload={load}
              />
            )}
            {panel === 'Moderation' && <Admin />}
          </motion.div>
        )}
      </dialog>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
