import { useRef, useState } from 'react'
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import PlaceCard from './PlaceCard'

const QUICK_PROMPTS = [
  'Quero tomar um café perto da Lagoa',
  'Me dê informações da Praia da Joaquina',
  'Onde tem um samba ou feirinha hoje?',
  'Trilha tranquila com mirante no Sul da Ilha',
]

export default function BottomSheet({
  sheetState, // 'collapsed' | 'half' | 'expanded'
  onChangeSheetState,
  query,
  onQueryChange,
  onSubmitQuery,
  loading,
  error,
  assistantReply,
  outOfIsland,
  hasGeminiKey,
  places,
  selectedPlace,
  onSelectPlace,
  userLocation,
  cardRefs,
  onOpenSettings,
}) {
  const dragStartY = useRef(null)
  const [dragDelta, setDragDelta] = useState(0)

  const handlePointerDown = (e) => {
    dragStartY.current = e.clientY
    setDragDelta(0)
  }

  const handlePointerMove = (e) => {
    if (dragStartY.current === null) return
    setDragDelta(e.clientY - dragStartY.current)
  }

  const handlePointerUp = () => {
    if (dragStartY.current === null) return
    const delta = dragDelta
    dragStartY.current = null
    setDragDelta(0)

    if (delta < -45) {
      // Arrastou para cima
      onChangeSheetState(sheetState === 'collapsed' ? 'half' : 'expanded')
    } else if (delta > 45) {
      // Arrastou para baixo
      onChangeSheetState(sheetState === 'expanded' ? 'half' : 'collapsed')
    }
  }

  const toggleHeaderTap = () => {
    if (sheetState === 'collapsed') onChangeSheetState('half')
    else if (sheetState === 'half') onChangeSheetState('expanded')
    else onChangeSheetState('collapsed')
  }

  const mobileHeightClass =
    sheetState === 'expanded'
      ? 'h-[84dvh]'
      : sheetState === 'half'
        ? 'h-[55dvh]'
        : 'h-[132px]'

  return (
    <aside
      className={`
        fixed inset-x-0 bottom-0 z-30 flex flex-col bg-[#FAF8F5] border-t border-[#E7E0D3]
        rounded-t-3xl shadow-[0_-12px_36px_-10px_rgba(15,41,66,0.18)]
        transition-[height] duration-300 ease-out
        ${mobileHeightClass}
        lg:static lg:inset-auto lg:h-full lg:w-[420px] lg:shrink-0 lg:rounded-none lg:border-t-0 lg:border-r lg:shadow-[6px_0_24px_-10px_rgba(15,41,66,0.1)]
      `}
    >
      {/* Alça de arraste (somente mobile) */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClick={toggleHeaderTap}
        className="flex flex-col items-center pt-2.5 pb-1.5 cursor-grab active:cursor-grabbing touch-none lg:hidden select-none"
      >
        <div className="h-1.5 w-11 rounded-full bg-[#D8CFC0]" />
        <div className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-[#556E85]">
          {sheetState === 'collapsed' ? (
            <>
              <ChevronUp className="h-3.5 w-3.5 text-[#0E9AA7]" />
              <span>
                {places.length} {places.length === 1 ? 'lugar na Ilha' : 'lugares na Ilha'} · Arraste ou toque
              </span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5 text-[#0E9AA7]" />
              <span>{sheetState === 'expanded' ? 'Recolher painel' : 'Expandir ou recolher'}</span>
            </>
          )}
        </div>
      </div>

      {/* Barra de Busca / Assistente IA */}
      <div className="px-3.5 sm:px-4 pt-1 lg:pt-4 pb-3 border-b border-[#E7E0D3]/80 bg-[#FAF8F5]">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            onSubmitQuery(query)
          }}
          className="flex items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#556E85]" />
            <input
              type="text"
              value={query}
              onFocus={() => {
                if (sheetState === 'collapsed') onChangeSheetState('half')
              }}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder={
                hasGeminiKey
                  ? 'Pergunte à IA ou busque na Ilha...'
                  : 'Buscar praia, café, bairro na Ilha...'
              }
              className="w-full rounded-2xl bg-white border border-[#E7E0D3] pl-10 pr-8 py-2.5 text-sm text-[#0F2942] placeholder:text-[#556E85]/70 shadow-2xs focus:outline-none focus:border-[#0E9AA7] focus:ring-2 focus:ring-[#0E9AA7]/20"
            />
            {query && (
              <button
                type="button"
                onClick={() => onQueryChange('')}
                aria-label="Limpar busca"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#556E85] hover:text-[#0F2942] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-2xl bg-[#0E9AA7] hover:bg-[#0B828E] disabled:opacity-50 px-3.5 text-xs font-bold text-white shadow-sm transition-colors cursor-pointer"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : hasGeminiKey ? (
              <>
                <Sparkles className="h-3.5 w-3.5 text-[#FDF3E3]" />
                <span>Perguntar</span>
              </>
            ) : (
              <span>Buscar</span>
            )}
          </button>
        </form>

        {/* Sugestões rápidas + aviso sutil caso não tenha Gemini key */}
        <div
          className={`mt-2.5 space-y-2 ${
            sheetState === 'collapsed' ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_PROMPTS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => {
                  onQueryChange(suggestion)
                  onSubmitQuery(suggestion)
                }}
                className="shrink-0 rounded-full bg-white border border-[#E7E0D3] px-2.5 py-1 text-[11px] font-medium text-[#294661] hover:border-[#0E9AA7] hover:text-[#0E9AA7] transition-colors cursor-pointer"
              >
                {suggestion}
              </button>
            ))}
          </div>

          {!hasGeminiKey && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex w-full items-center justify-between rounded-xl bg-[#FDF3E3]/80 border border-[#F6D9AE] px-3 py-1.5 text-left text-[11px] text-[#8C4E0E] hover:bg-[#FDF3E3] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#E8982A] shrink-0" />
                <span>Ative a Gemini API gratuita para pedidos em linguagem natural</span>
              </span>
              <span className="font-bold underline shrink-0 ml-2">Configurar</span>
            </button>
          )}
        </div>
      </div>

      {/* Conteúdo rolável: Resposta do assistente + Cards */}
      <div
        className={`flex-1 overflow-y-auto px-3.5 sm:px-4 py-3.5 space-y-3.5 ${
          sheetState === 'collapsed' ? 'hidden lg:block' : 'block'
        }`}
      >
        {/* Erro amigável */}
        {error && (
          <div className="flex items-start gap-2.5 rounded-2xl bg-[#FCECEB] border border-[#F3C5C3] p-3.5 text-xs text-[#9E332E]">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <p className="leading-relaxed">{error}</p>
          </div>
        )}

        {/* Resposta do assistente / aviso fora da Ilha */}
        {assistantReply && (
          <div
            className={`rounded-2xl border p-3.5 text-xs leading-relaxed ${
              outOfIsland
                ? 'bg-[#FDF3E3] border-[#F6D9AE] text-[#8C4E0E]'
                : 'bg-[#E8F6F8]/80 border-[#BBE6EB] text-[#0F2942]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-bold mb-1">
              {outOfIsland ? (
                <>
                  <MapPin className="h-3.5 w-3.5 text-[#E8982A]" />
                  <span>Atenção — Foco exclusivo na Ilha</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5 text-[#0E9AA7]" />
                  <span>Floripa pros Justos recomenda</span>
                </>
              )}
            </div>
            <p>{assistantReply}</p>
          </div>
        )}

        {/* Loading skeletons */}
        {loading && (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="rounded-2xl bg-white border border-[#E7E0D3] overflow-hidden animate-pulse"
              >
                <div className="h-32 bg-[#F3EFE7]" />
                <div className="p-4 space-y-2.5">
                  <div className="h-5 w-2/3 rounded bg-[#F3EFE7]" />
                  <div className="h-3.5 w-full rounded bg-[#FAF8F5]" />
                  <div className="h-3.5 w-5/6 rounded bg-[#FAF8F5]" />
                  <div className="h-8 w-full rounded-xl bg-[#FAF8F5]" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Lista de cards */}
        {!loading && places.length > 0 && (
          <div className="space-y-3.5 pb-6">
            {places.map((place) => (
              <PlaceCard
                key={place.id}
                place={place}
                isSelected={selectedPlace?.id === place.id}
                userLocation={userLocation}
                onSelect={onSelectPlace}
                cardRef={(el) => {
                  if (el) cardRefs.current.set(place.id, el)
                  else cardRefs.current.delete(place.id)
                }}
              />
            ))}
          </div>
        )}

        {/* Estado vazio */}
        {!loading && places.length === 0 && !error && !outOfIsland && (
          <div className="rounded-2xl bg-white border border-[#E7E0D3] p-6 text-center space-y-2">
            <MapPin className="h-8 w-8 mx-auto text-[#0E9AA7]" />
            <h3 className="font-editorial text-base font-bold text-[#0F2942]">
              Nenhum local encontrado na Ilha
            </h3>
            <p className="text-xs text-[#556E85] leading-relaxed">
              Tente outro termo ou toque em um dos filtros acima (Praias, Café, Bar & Samba,
              Feirinha, Outdoor).
            </p>
          </div>
        )}
      </div>
    </aside>
  )
}
