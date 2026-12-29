import { useEffect, useMemo } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, TileLayer, Tooltip, useMap } from 'react-leaflet'
import { Compass } from 'lucide-react'
import { CATEGORIES, ISLAND_BOUNDS } from '../constants/island'

function getPinSvgPath(category) {
  switch (category) {
    case 'praia':
      return '<path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>'
    case 'cafe':
      return '<path d="M10 2v2"/><path d="M14 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/><path d="M6 2v2"/>'
    case 'bar_samba':
      return '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'
    case 'feirinha':
      return '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>'
    case 'outdoor':
      return '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>'
    default:
      return '<circle cx="12" cy="12" r="4"/>'
  }
}

function createCategoryIcon(category, isSelected) {
  const cat = CATEGORIES[category] || CATEGORIES.praia
  const size = isSelected ? 40 : 32
  const ring = isSelected
    ? `box-shadow: 0 0 0 4px rgba(14,154,167,0.28), 0 6px 14px rgba(15,41,66,0.3); transform: scale(1.06);`
    : `box-shadow: 0 4px 10px rgba(15,41,66,0.24);`

  return L.divIcon({
    className: 'ilha-pin-wrapper',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `
      <div style="
        width:${size}px;
        height:${size}px;
        border-radius:9999px;
        background:${cat.color};
        border:2.5px solid #FFFFFF;
        display:flex;
        align-items:center;
        justify-content:center;
        color:#FFFFFF;
        transition:transform 0.2s ease;
        ${ring}
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="${isSelected ? 19 : 15}" height="${
          isSelected ? 19 : 15
        }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          ${getPinSvgPath(category)}
        </svg>
      </div>
    `,
  })
}

const USER_LOCATION_ICON = L.divIcon({
  className: 'ilha-pin-wrapper',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  html: `
    <div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;">
      <div class="user-gps-pulse" style="position:absolute;width:24px;height:24px;border-radius:9999px;background:rgba(14,154,167,0.35);"></div>
      <div style="width:14px;height:14px;border-radius:9999px;background:#0E9AA7;border:2.5px solid #FFFFFF;box-shadow:0 2px 6px rgba(15,41,66,0.35);"></div>
    </div>
  `,
})

function MapController({ places, selectedPlace, userLocation, resetTrigger, visible }) {
  const map = useMap()

  // Garante redimensionamento limpo entre mobile/desktop e troca de aba Feed <-> Mapa
  useEffect(() => {
    if (!visible) return
    const timer = setTimeout(() => {
      map.invalidateSize()
    }, 180)
    return () => clearTimeout(timer)
  }, [map, visible])

  // Centraliza no pino selecionado
  useEffect(() => {
    if (!selectedPlace || !visible) return
    const isMobile = window.innerWidth < 1024
    const targetZoom = Math.max(map.getZoom(), 13)
    if (isMobile) {
      map.flyTo([selectedPlace.lat - 0.01, selectedPlace.lon], targetZoom, {
        duration: 0.6,
      })
    } else {
      map.flyTo([selectedPlace.lat, selectedPlace.lon], targetZoom, {
        duration: 0.6,
      })
    }
  }, [selectedPlace, map, visible])

  // Ajusta bounds quando chega uma nova lista de locais
  useEffect(() => {
    if (!places || places.length === 0 || selectedPlace || !visible) return
    if (places.length === 1) {
      map.flyTo([places[0].lat, places[0].lon], 13, { duration: 0.6 })
      return
    }
    const bounds = L.latLngBounds(places.map((p) => [p.lat, p.lon]))
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14, animate: true })
    }
  }, [places, map, selectedPlace, visible])

  // Centraliza no GPS se solicitado
  useEffect(() => {
    if (userLocation && resetTrigger > 0 && visible) {
      map.flyTo([userLocation.lat, userLocation.lon], 14, { duration: 0.7 })
    }
  }, [userLocation, resetTrigger, map, visible])

  return null
}

function ResetIslandButton() {
  const map = useMap()
  return (
    <button
      type="button"
      onClick={() => map.flyTo(ISLAND_BOUNDS.center, 11, { duration: 0.6 })}
      title="Enquadrar toda a Ilha de Florianópolis"
      className="absolute right-3 top-[64px] z-[400] flex items-center gap-1.5 rounded-full bg-white/95 backdrop-blur-sm border border-[#E7E0D3] px-3 py-2 text-xs font-semibold text-[#0F2942] shadow-md hover:border-[#0E9AA7] hover:text-[#0E9AA7] transition-colors cursor-pointer"
    >
      <Compass className="h-3.5 w-3.5 text-[#0E9AA7]" />
      <span className="hidden sm:inline">Ver toda a Ilha</span>
    </button>
  )
}

export default function MapView({
  places,
  selectedPlace,
  onSelectPlace,
  userLocation,
  gpsFlyTrigger,
  visible = true,
}) {
  const markerIcons = useMemo(() => {
    const map = new Map()
    for (const p of places) {
      const isSelected = selectedPlace?.id === p.id
      map.set(p.id, createCategoryIcon(p.category, isSelected))
    }
    return map
  }, [places, selectedPlace])

  return (
    <div className="relative z-0 isolate h-full w-full">
      <MapContainer
        center={ISLAND_BOUNDS.center}
        zoom={11}
        minZoom={11}
        maxZoom={18}
        maxBounds={ISLAND_BOUNDS.leafletBounds}
        maxBoundsViscosity={0.92}
        zoomControl={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />

        <MapController
          places={places}
          selectedPlace={selectedPlace}
          userLocation={userLocation}
          resetTrigger={gpsFlyTrigger}
          visible={visible}
        />

        <ResetIslandButton />

        {userLocation && (
          <Marker
            position={[userLocation.lat, userLocation.lon]}
            icon={USER_LOCATION_ICON}
          >
            <Tooltip direction="top" offset={[0, -10]}>
              Sua localização
            </Tooltip>
          </Marker>
        )}

        {places.map((place) => (
          <Marker
            key={place.id}
            position={[place.lat, place.lon]}
            icon={markerIcons.get(place.id)}
            zIndexOffset={selectedPlace?.id === place.id ? 600 : 100}
            eventHandlers={{
              click: () => onSelectPlace(place),
            }}
          >
            <Tooltip direction="top" offset={[0, -16]}>
              <span className="font-semibold text-[#0F2942]">{place.name}</span>
            </Tooltip>
          </Marker>
        ))}
      </MapContainer>
    </div>
  )
}
