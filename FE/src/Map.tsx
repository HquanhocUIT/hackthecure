import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { schools, venues, place, type Meal } from '../../catalog'
import { Plus, Minus, LocateFixed, ScanLine, MapPin } from 'lucide-react'
type Props = {
  school: string
  meals: Meal[]
  active: string
  pick: (id: string) => void
  scan: () => void
  hover: string
  alertLevel: (item: Meal) => number
}
export function FoodMap({
  school,
  meals,
  active,
  pick,
  scan,
  hover,
  alertLevel,
}: Props) {
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const markers = useRef<L.LayerGroup | null>(null)
  const [errors, setErrors] = useState(false)
  const [compact, setCompact] = useState(false)
  const reset = () => {
    const s = place(school)
    map.current?.fitBounds(
      L.latLngBounds([...venues, s].map((p) => L.latLng(p.lat, p.lng))),
      {
        paddingTopLeft: [72, 105],
        paddingBottomRight: [74, 135],
        maxZoom: 17.5,
      },
    )
  }
  useEffect(() => {
    const m = L.map(container.current!, {
      zoomControl: false,
      zoomSnap: 0.25,
      attributionControl: true,
      scrollWheelZoom: true,
    })
    map.current = m
    m.on('zoomend', () => setCompact(m.getZoom() < 16.35))
    m.attributionControl.setPrefix(false)
    let loaded = false
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a> · <a href="https://www.openstreetmap.org/fixthemap">Report a map issue</a>',
    })
      .on('tileerror', () => {
        if (!loaded) setErrors(true)
      })
      .on('tileload', () => {
        loaded = true
        setErrors(false)
      })
      .addTo(m)
    markers.current = L.layerGroup().addTo(m)
    const observer = new ResizeObserver(() => {
      m.invalidateSize()
      if (container.current?.offsetWidth) reset()
    })
    observer.observe(container.current!)
    return () => {
      observer.disconnect()
      m.remove()
      map.current = null
    }
  }, [school])
  useEffect(() => {
    const layer = markers.current!
    layer.clearLayers()
    const current = schools.find((s) => s.id === school)!
    const point = L.latLng(current.lat, current.lng)
    L.circle(point, {
      radius: 315,
      fillColor: '#7adb8b',
      fillOpacity: 0.1,
      color: '#2c865c',
      weight: 1.5,
      dashArray: '6 7',
      interactive: false,
    }).addTo(layer)
    const campus = L.marker(point, {
      icon: L.divIcon({
        className: 'campus',
        iconSize: [40, 40],
        iconAnchor: [20, 20],
        html:
          '<div><span></span></div><b>' +
          current.name
            .replace(' Collegiate Institute', ' CI')
            .replace(' Secondary School', ' SS') +
          '</b>',
      }),
      title: current.name,
    }).addTo(layer)
    if (meals.some((m) => m.venue === school))
      campus.on('click', () => pick(active === school ? '' : school))
    else
      campus.bindPopup(
        'Cafeteria menu unavailable. Suggest a dish in Community.',
      )
    const visible = venues.filter((v) => meals.some((m) => m.venue === v.id))
    if (compact && visible.length > 1) {
      const bounds = L.latLngBounds(visible.map((v) => L.latLng(v.lat, v.lng)))
      L.marker(bounds.getCenter(), {
        title: 'Zoom to restaurants',
        icon: L.divIcon({
          className: 'cluster',
          iconSize: [100, 38],
          html: visible.length + ' venues +',
        }),
      })
        .on('click', () => map.current?.setView(bounds.getCenter(), 17.25))
        .addTo(layer)
      return
    }
    for (const venue of visible) {
      const items = meals.filter((m) => m.venue === venue.id)
      if (!items.length) continue
      const alert = Math.max(...items.map(alertLevel))
      const html =
        '<div class="mapPin"><img alt="" src="/food/' +
        (items.find((item) => item.image)?.image || '1640777') +
        '.jpg">' +
        (alert ? '<em class="alert' + alert + '">!</em>' : '') +
        '</div><b>' +
        venue.name +
        '</b>'
      const icon = L.divIcon({
        className:
          'vendor ' +
          venue.id +
          (active === venue.id || hover === venue.id ? ' focusPin' : ''),
        html,
        iconSize: [48, 48],
        iconAnchor: [24, 51],
      })
      L.marker([venue.lat, venue.lng], {
        icon,
        title:
          venue.name +
          (alert === 2
            ? ' · Some dishes contain a selected allergen'
            : alert
              ? ' · Check menu alerts'
              : ''),
        alt: 'Show meals from ' + venue.name,
        zIndexOffset: hover === venue.id ? 900 : 0,
      })
        .on('click', () => pick(active === venue.id ? '' : venue.id))
        .addTo(layer)
    }
  }, [meals, active, pick, hover, school, compact, alertLevel])
  return (
    <div className="map">
      <div
        ref={container}
        className="mapCanvas"
        aria-label="Map of food near school"
      />
      <div className="mapLabel">
        <MapPin size={17} />
        Yonge & Eglinton, Toronto
      </div>
      <div className="zoom">
        <button aria-label="Zoom in" onClick={() => map.current?.zoomIn()}>
          <Plus />
        </button>
        <button aria-label="Zoom out" onClick={() => map.current?.zoomOut()}>
          <Minus />
        </button>
        <button aria-label="Recenter on school" onClick={reset}>
          <LocateFixed />
        </button>
      </div>
      {errors && (
        <div className="mapErr">
          Map tiles unavailable. Explore venues in the list.
        </div>
      )}
      <button className="scanFab" onClick={scan}>
        <ScanLine />
        Scan food
      </button>
    </div>
  )
}
