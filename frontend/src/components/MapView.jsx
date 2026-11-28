import { useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { CAMPUS_CENTER, DEFAULT_ZOOM, catById, statusById, statusColor } from '../lib/constants'

const pinIcon = (color, { selected, resolved, draft } = {}) =>
  L.divIcon({
    className: '',
    html: `<div class="cir-pin${selected ? ' is-selected' : ''}${resolved ? ' is-resolved' : ''}${draft ? ' is-draft' : ''}" style="--c:${color}"></div>`,
    iconSize: [26, 34],
    iconAnchor: [13, 32],
    popupAnchor: [0, -30]
  })

function ClickToPick({ active, onPick }) {
  useMapEvents({ click: (e) => active && onPick(e.latlng.lat, e.latlng.lng) })
  return null
}

function FlyTo({ target, visible }) {
  const map = useMap()
  useEffect(() => {
    if (!target || !visible || !Number.isFinite(target.lat) || !Number.isFinite(target.lng)) return
    const timer = setTimeout(() => {
      map.invalidateSize({ animate: false, pan: false })
      const size = map.getSize()
      if (size.x > 0 && size.y > 0) map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), 17), { duration: 0.6 })
    }, 75)
    return () => clearTimeout(timer)
  }, [target, visible, map])
  return null
}

// Leaflet needs a size refresh when its container is shown/hidden (mobile tabs)
function Resize({ visibleKey }) {
  const map = useMap()
  useEffect(() => { setTimeout(() => map.invalidateSize(), 50) }, [visibleKey, map])
  return null
}

export default function MapView({ issues, selectedId, onSelect, pickMode, draftPin, onPick, flyTarget, tab }) {
  return (
    <div className={`h-full w-full ${pickMode ? 'pick-cursor' : ''}`}>
      <MapContainer center={CAMPUS_CENTER} zoom={DEFAULT_ZOOM} className="h-full w-full" scrollWheelZoom>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <ClickToPick active={pickMode} onPick={onPick} />
        <FlyTo target={flyTarget} visible={tab === 'map'} />
        <Resize visibleKey={tab} />

        {issues.filter((i) => Number.isFinite(i.lat) && Number.isFinite(i.lng)).map((i) => (
          <Marker
            key={i.id}
            position={[i.lat, i.lng]}
            icon={pinIcon(statusColor(i.status), { selected: i.id === selectedId, resolved: i.status === 'resolved' })}
            eventHandlers={{ click: () => onSelect(i.id) }}
          >
            {i.id === selectedId && (
              <Popup closeButton={false}>
                <strong>{i.title}</strong>
                <br />
                <span className="text-xs">{catById(i.category).label}</span>
                <br />
                <span className="text-xs">{statusById(i.status).label}</span>
                {i.location_name && (
                  <>
                    <br />
                    <span className="text-xs">Near {i.location_name}</span>
                  </>
                )}
              </Popup>
            )}
          </Marker>
        ))}

        {draftPin && (
          <Marker
            position={[draftPin.lat, draftPin.lng]}
            icon={pinIcon('#0E2238', { draft: true })}
            draggable
            eventHandlers={{ dragend: (e) => { const p = e.target.getLatLng(); onPick(p.lat, p.lng, true) } }}
          />
        )}
      </MapContainer>
    </div>
  )
}
