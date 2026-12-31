import { useState } from 'react'
import {
  allergens,
  currency,
  diets,
  initial,
  nutrientFields,
  orders,
  status,
  toggle,
  value,
  type Profile,
} from './logic'
import { dateChecked, extraSources, place, type Meal } from '../../catalog'
import { Rate, type Feed } from './Community'
import {
  ExternalLink,
  ArrowLeftRight,
  BadgeCheck,
  Languages,
} from 'lucide-react'
export function Preferences({
  profile,
  apply,
}: {
  profile: Profile
  apply: (p: Profile) => void
}) {
  const [draft, set] = useState(profile)
  function chips(items: string[], key: 'allergies' | 'diet') {
    return (
      <div className="wrap">
        {items.map((t) => (
          <button
            key={t}
            className={'chip ' + (draft[key].includes(t) ? 'selected' : '')}
            aria-pressed={draft[key].includes(t)}
            onClick={() => set({ ...draft, [key]: toggle(draft[key], t) })}
          >
            {t}
          </button>
        ))}
      </div>
    )
  }
  return (
    <>
      <p>
        Saved only in this browser. Your choices update the map, comparisons and
        Ask Card.
      </p>
      <h3>Allergy alerts</h3>
      {chips(Object.keys(allergens), 'allergies')}
      <label className="row check">
        <input
          type="checkbox"
          checked={draft.hide}
          onChange={(e) => set({ ...draft, hide: e.target.checked })}
        />
        Hide declared matches, possible traces and incomplete records
      </label>
      <p>
        Always check ingredients and shared equipment with staff.{' '}
        <a
          href="https://inspection.canada.ca/en/food-labels/labelling/consumers/food-allergies"
          target="_blank"
          rel="noreferrer"
        >
          Canadian label guide
        </a>
      </p>
      <h3>Dietary preferences</h3>
      {chips(diets, 'diet')}
      <p>
        Only matching menu tags are shown. Vegetarian and meat exclusions
        reflect listed ingredients. Certification filters require explicit
        evidence.
      </p>
      <label>
        Lunch budget · CAD
        <input
          type="number"
          step=".01"
          min=".01"
          max="150"
          placeholder="Any price"
          value={draft.budget}
          onChange={(e) => set({ ...draft, budget: e.target.value })}
        />
      </label>
      <label>
        Sort by
        <select
          value={draft.sort}
          onChange={(e) => set({ ...draft, sort: e.target.value })}
        >
          {orders.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </label>
      <div className="row stickyActions">
        <button className="secondary" onClick={() => apply(initial)}>
          Clear profile
        </button>
        <button
          className="primary"
          disabled={
            !!draft.budget && (+draft.budget <= 0 || +draft.budget > 150)
          }
          onClick={() => apply(draft)}
        >
          Apply preferences
        </button>
      </div>
    </>
  )
}
export function Ask({
  selected,
  edit,
}: {
  selected: string[]
  edit: () => void
}) {
  const [fr, set] = useState(false)
  return (
    <>
      <div className="ask">
        <Languages />
        <h2>{fr ? 'Avant de commander' : 'Before I order'}</h2>
        {selected.length > 0 && (
          <>
            <p>{fr ? 'Mes allergies alimentaires' : 'My food allergies'}</p>
            <strong>
              {selected.map((a) => (fr ? allergens[a] : a)).join(', ')}
            </strong>
          </>
        )}
        <p>
          {fr
            ? 'Pourriez-vous vérifier les ingrédients, les sauces et les huiles ? Les friteuses, les ustensiles ou les surfaces sont-ils partagés avec d’autres plats ?'
            : 'Could you check the ingredients, sauces and cooking oils? Are fryers, utensils or surfaces shared with other dishes?'}
        </p>
        <p>
          {fr
            ? 'Merci de me dire si vous avez un doute.'
            : 'Please let me know if you’re unsure.'}
        </p>
      </div>
      <div className="row">
        <button className="primary" onClick={() => set(!fr)}>
          {fr ? 'English' : 'Français'}
        </button>
        <button className="secondary" onClick={edit}>
          Edit allergies
        </button>
      </div>
    </>
  )
}
export function Alert({
  meal,
  profile,
  feed,
}: {
  meal: Meal
  profile: Profile
  feed: Feed
}) {
  if (!profile.allergies.length) return null
  const risk = status(meal, profile.allergies, feed.reports)
  return <span className={'risk ' + risk.kind}>{risk.text}</span>
}
function metric(
  n: Meal['nutrients'],
  [key, name, unit, dv]: (typeof nutrientFields)[number],
) {
  const amount = n[key]
  if (amount === undefined) return <span>—</span>
  const percent = dv ? Math.round((amount / dv) * 100) : 0
  return (
    <div>
      <b>
        {amount} {unit}
      </b>
      {!!dv && (
        <>
          <small className="block">
            {percent}% DV{' '}
            {percent >= 15 ? '· a lot' : percent <= 5 ? '· a little' : ''}
          </small>
          <div className="meter">
            <i style={{ width: Math.min(100, percent) + '%' }} />
          </div>
        </>
      )}
    </div>
  )
}
export function Nutrition({ items }: { items: Meal[] }) {
  return (
    <>
      <div className="facts">
        <div>
          <strong>Per serving</strong>
          {items.map((m) => (
            <b key={m.id}>
              {m.nutrients.grams ? m.nutrients.grams + ' g' : 'Unknown'}
            </b>
          ))}
        </div>
        {nutrientFields.map((f) => (
          <div key={f[0]}>
            <span>{f[1]}</span>
            {items.map((m) => (
              <section key={m.id}>{metric(m.nutrients, f)}</section>
            ))}
          </div>
        ))}
        {['Protein / $', 'Fibre / $'].map((s) => (
          <div key={s}>
            <span>{s}</span>
            {items.map((m) => (
              <b key={m.id}>
                {value(m, s) === null ? '—' : value(m, s)!.toFixed(2) + ' g'}
              </b>
            ))}
          </div>
        ))}
      </div>
      <p>
        Values use the listed portion. A dash means missing data. Daily values
        follow{' '}
        <a
          href="https://www.canada.ca/en/health-canada/services/technical-documents-labelling-requirements/table-daily-values/nutrition-labelling.html"
          target="_blank"
          rel="noreferrer"
        >
          Health Canada
        </a>
        .
      </p>
    </>
  )
}
export function Details({
  meal: m,
  profile,
  feed,
  share,
  compare,
  ask,
  updatePrice,
  reload,
}: {
  meal: Meal
  profile: Profile
  feed: Feed
  share: () => void
  compare: () => void
  ask: () => void
  updatePrice: (n: number) => void
  reload: () => void
}) {
  const [price, setPrice] = useState('')
  const venue = place(m.venue)
  return (
    <>
      <img
        className="hero"
        src={'/food/' + m.image + '.jpg'}
        alt="Illustrative meal"
      />
      <div className="row between">
        <a href={venue.url} target="_blank" rel="noreferrer">
          {venue.name} · {venue.address}
        </a>
        <b>{currency(m.price)}</b>
      </div>
      <p>Illustrative photo · {m.priceSource || 'Sample price'} · CAD</p>
      <div className="row">
        <button className="primary" onClick={compare}>
          <ArrowLeftRight />
          Compare
        </button>
        <button className="secondary" onClick={ask}>
          Ask card
        </button>
      </div>
      <h3>Allergen information</h3>
      <Alert meal={m} profile={profile} feed={feed} />
      <div className="box">
        {m.contains.length > 0 && (
          <p>
            <b>Listed ingredients to check</b> · {m.contains.join(', ')}
          </p>
        )}
        {m.may.length > 0 && (
          <p>
            <b>Possible traces</b> · {m.may.join(', ')}
          </p>
        )}
        {m.partial && (
          <p className="caution">
            Incomplete allergen information. Check the full ingredient list.
          </p>
        )}
        <p>Recipes can change. Ask about shared surfaces and equipment.</p>
        <a href={extraSources[m.venue]} target="_blank" rel="noreferrer">
          Review the allergy guide ↗
        </a>
      </div>
      {feed.reports
        .filter((r) => r.meal === m.id)
        .map((r) => (
          <p className="box" key={r.id}>
            Community · {r.kind} — {r.note}
          </p>
        ))}
      <h3>Nutrition</h3>
      <Nutrition items={[m]} />
      <a href={m.source} target="_blank" rel="noreferrer" className="row">
        <BadgeCheck />
        Official menu source · {dateChecked}
        <ExternalLink size={16} />
      </a>
      <p>
        {m.venue === 'sub'
          ? 'Standard build. Salad values exclude dressing. '
          : ''}
        {m.venue === 'aw'
          ? 'The published list includes ' +
            (m.id === 'crispy-veggie-burger'
              ? 'xanthan gum'
              : 'natural flavour') +
            ', a processing marker worth checking for NOVA group 4 ingredients. '
          : ''}
        Meal processing group unverified.{' '}
        <a
          href="https://pubmed.ncbi.nlm.nih.gov/30744710/"
          target="_blank"
          rel="noreferrer"
        >
          About NOVA
        </a>
      </p>
      <label>Actual price at the counter (CAD)</label>
      <div className="row">
        <input
          aria-label="Counter price"
          value={price}
          type="number"
          min=".01"
          step=".01"
          max="150"
          placeholder={m.price.toFixed(2)}
          onChange={(e) => setPrice(e.target.value)}
        />
        <button
          className="primary"
          disabled={+price < 0.01 || +price > 150}
          onClick={() => {
            updatePrice(Math.round(+price * 100) / 100)
            setPrice('')
          }}
        >
          Update
        </button>
      </div>
      {m.priceSource === 'Your price' && (
        <button className="textButton" onClick={() => updatePrice(0)}>
          Reset local price
        </button>
      )}
      <Rate
        meal={m}
        rating={feed.ratings.find((r) => r.meal === m.id)}
        reload={reload}
      />
      <button className="secondary" onClick={share}>
        Report a change
      </button>
    </>
  )
}
