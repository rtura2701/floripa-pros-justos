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
  const color = active ? '#FFFFFF' : id === 'perto' ? '#0E9AA7' : CATEGORIES[id]?.color || '#0E9AA7'
  const cls = 'h-5 w-5 sm:h-4 sm:w-4 shrink-0 transition-transform duration-200'
  switch (id) {
    case 'praia':
      return <Waves className={cls} style={{ color }} />
    case 'cafe':
      return <Coffee className={cls} style={{ color }} />
    case 'bar_samba':
      return <Music className={cls} style={{ color }} />
    case 'feirinha':
      return <ShoppingBag className={cls} style={{ color }} />
    case 'outdoor':
      return <Compass className={cls} style={{ color }} />
    case 'perto':
      return <Navigation className={cls} style={{ color }} />
    default:
      return null
  }
}

export default function FilterChips({ activeCategory, onSelectCategory, loading, variant = 'stories' }) {
  if (variant === 'pills') {
    return (
      <div
        className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 px-1"
        role="tablist"
        aria-label="Filtros rápidos da Ilha"
      >
        {FILTER_CHIPS.map((chip) => {
          const isActive = activeCategory === chip.id
          const activeBg =
            chip.id === 'perto' ? '#0E9AA7' : CATEGORIES[chip.id]?.color || '#0E9AA7'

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

  // Estilo Stories (Mobile Feed)
  return (
    <div
      className="flex items-start gap-3 overflow-x-auto no-scrollbar px-3.5 py-2.5"
      role="tablist"
      aria-label="Categorias da Ilha"
    >
      {FILTER_CHIPS.map((chip) => {
        const isActive = activeCategory === chip.id
        const accentColor =
          chip.id === 'perto' ? '#0E9AA7' : CATEGORIES[chip.id]?.color || '#0E9AA7'
        const softBg =
          chip.id === 'perto' ? '#E8F6F8' : CATEGORIES[chip.id]?.bgSoft || '#E8F6F8'

        return (
          <button
            key={chip.id}
            type="button"
            disabled={loading}
            onClick={() => onSelectCategory(chip.id)}
            className="group flex shrink-0 flex-col items-center gap-1.5 w-[64px] cursor-pointer disabled:opacity-60"
          >
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-full p-[2.5px] transition-all duration-200 ${
                isActive ? 'scale-105 shadow-md' : 'group-active:scale-95'
              }`}
              style={{
                background: isActive
                  ? accentColor
                  : `linear-gradient(135deg, ${accentColor}88, #E8982A88)`,
              }}
            >
              <div
                className="flex h-full w-full items-center justify-center rounded-full border-2 border-[#FAF8F5] transition-colors"
                style={{ backgroundColor: isActive ? accentColor : softBg }}
              >
                <ChipIcon id={chip.id} active={isActive} />
              </div>
            </div>
            <span
              className={`text-[11px] leading-tight text-center transition-colors ${
                isActive ? 'font-bold text-[#0F2942]' : 'font-medium text-[#294661]'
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
