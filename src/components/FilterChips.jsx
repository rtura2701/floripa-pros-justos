import {
  Coffee,
  Compass,
  Music,
  Navigation,
  ShoppingBag,
  Waves,
} from 'lucide-react'
import { CATEGORIES, FILTER_CHIPS } from '../constants/island'

function ChipIcon({ id, active }) {
  const cls = `h-3.5 w-3.5 shrink-0 ${active ? 'text-white' : ''}`
  switch (id) {
    case 'praia':
      return <Waves className={cls} style={!active ? { color: CATEGORIES.praia.color } : undefined} />
    case 'cafe':
      return <Coffee className={cls} style={!active ? { color: CATEGORIES.cafe.color } : undefined} />
    case 'bar_samba':
      return <Music className={cls} style={!active ? { color: CATEGORIES.bar_samba.color } : undefined} />
    case 'feirinha':
      return (
        <ShoppingBag
          className={cls}
          style={!active ? { color: CATEGORIES.feirinha.color } : undefined}
        />
      )
    case 'outdoor':
      return <Compass className={cls} style={!active ? { color: CATEGORIES.outdoor.color } : undefined} />
    case 'perto':
      return <Navigation className={cls} style={!active ? { color: '#0E9AA7' } : undefined} />
    default:
      return null
  }
}

export default function FilterChips({ activeCategory, onSelectCategory, loading }) {
  return (
    <div
      className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 px-1"
      role="tablist"
      aria-label="Filtros rápidos da Ilha"
    >
      {FILTER_CHIPS.map((chip) => {
        const isActive = activeCategory === chip.id
        const activeBg =
          chip.id === 'perto'
            ? '#0E9AA7'
            : CATEGORIES[chip.id]?.color || '#0E9AA7'

        return (
          <button
            key={chip.id}
            type="button"
            disabled={loading}
            onClick={() => onSelectCategory(chip.id)}
            style={isActive ? { backgroundColor: activeBg, borderColor: activeBg } : undefined}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer border shadow-sm ${
              isActive
                ? 'text-white shadow-md scale-[1.02]'
                : 'bg-white/95 backdrop-blur-sm text-[#0F2942] border-[#E7E0D3] hover:border-[#0E9AA7]/50 hover:bg-[#FAF8F5]'
            } disabled:opacity-60`}
          >
            <ChipIcon id={chip.id} active={isActive} />
            <span>{chip.label}</span>
          </button>
        )
      })}
    </div>
  )
}
