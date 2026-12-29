import {
  Bookmark,
  Coffee,
  Compass,
  Landmark,
  Music,
  Navigation,
  ShoppingBag,
  Sunrise,
  Utensils,
  Waves,
} from 'lucide-react'
import { CATEGORIES, FILTER_CHIPS } from '../constants/island'

function getChipAccent(id) {
  if (id === 'perto') return { color: '#0070F3', bgSoft: '#E5F1FF' }
  if (id === 'salvos') return { color: '#F02D65', bgSoft: '#FFE8F0' }
  return CATEGORIES[id] || { color: '#0070F3', bgSoft: '#E5F1FF' }
}

function ChipIcon({ id, active }) {
  const { color } = getChipAccent(id)
  const iconColor = active ? '#FFFFFF' : color
  const cls = 'h-5 w-5 sm:h-4 sm:w-4 shrink-0 transition-transform duration-200'

  switch (id) {
    case 'praia':
      return <Waves className={cls} style={{ color: iconColor }} />
    case 'mirantes':
      return <Sunrise className={cls} style={{ color: iconColor }} />
    case 'cultura':
      return <Landmark className={cls} style={{ color: iconColor }} />
    case 'gastronomia':
      return <Utensils className={cls} style={{ color: iconColor }} />
    case 'cafe':
      return <Coffee className={cls} style={{ color: iconColor }} />
    case 'bar_samba':
      return <Music className={cls} style={{ color: iconColor }} />
    case 'feirinha':
      return <ShoppingBag className={cls} style={{ color: iconColor }} />
    case 'outdoor':
      return <Compass className={cls} style={{ color: iconColor }} />
    case 'perto':
      return <Navigation className={cls} style={{ color: iconColor }} />
    case 'salvos':
      return <Bookmark className={cls} style={{ color: iconColor }} />
    default:
      return null
  }
}

export default function FilterChips({
  activeCategory,
  onSelectCategory,
  loading,
  variant = 'stories',
  savedCount = 0,
}) {
  if (variant === 'pills') {
    return (
      <div
        className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 px-1"
        role="tablist"
        aria-label="Filtros rápidos da Ilha"
      >
        {FILTER_CHIPS.map((chip) => {
          const isActive = activeCategory === chip.id
          const { color } = getChipAccent(chip.id)

          return (
            <button
              key={chip.id}
              type="button"
              disabled={loading}
              onClick={() => onSelectCategory(chip.id)}
              style={isActive ? { backgroundColor: color, borderColor: color } : undefined}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-all cursor-pointer border shadow-sm ${
                isActive
                  ? 'text-white shadow-md scale-[1.03]'
                  : 'bg-white/95 backdrop-blur-sm text-[#0B1F3A] border-[#D4E4FA] hover:border-[#0070F3] hover:bg-[#F3F8FF]'
              } disabled:opacity-60`}
            >
              <ChipIcon id={chip.id} active={isActive} />
              <span>{chip.label}</span>
              {chip.id === 'salvos' && savedCount > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    isActive ? 'bg-white/25 text-white' : 'bg-[#FFE8F0] text-[#B51746]'
                  }`}
                >
                  {savedCount}
                </span>
              )}
            </button>
          )
        })}
      </div>
    )
  }

  // Estilo Stories (Mobile Feed)
  return (
    <div
      className="flex items-start gap-2.5 overflow-x-auto no-scrollbar px-3.5 py-2.5"
      role="tablist"
      aria-label="Categorias da Ilha"
    >
      {FILTER_CHIPS.map((chip) => {
        const isActive = activeCategory === chip.id
        const { color, bgSoft } = getChipAccent(chip.id)

        return (
          <button
            key={chip.id}
            type="button"
            disabled={loading}
            onClick={() => onSelectCategory(chip.id)}
            className="group relative flex shrink-0 flex-col items-center gap-1.5 w-[64px] cursor-pointer disabled:opacity-60"
          >
            <div
              className={`relative flex h-14 w-14 items-center justify-center rounded-full p-[2.5px] transition-all duration-200 ${
                isActive ? 'scale-105 shadow-md' : 'group-active:scale-95'
              }`}
              style={{
                background: isActive
                  ? color
                  : `linear-gradient(135deg, ${color}, #FF9F1C)`,
              }}
            >
              <div
                className="flex h-full w-full items-center justify-center rounded-full border-2 border-white transition-colors"
                style={{ backgroundColor: isActive ? color : bgSoft }}
              >
                <ChipIcon id={chip.id} active={isActive} />
              </div>

              {chip.id === 'salvos' && savedCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F02D65] px-1 text-[10px] font-bold text-white ring-2 ring-white tabular-nums">
                  {savedCount}
                </span>
              )}
            </div>
            <span
              className={`text-[11px] leading-tight text-center transition-colors ${
                isActive ? 'font-bold text-[#0070F3]' : 'font-semibold text-[#243E63]'
              }`}
            >
              {chip.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
