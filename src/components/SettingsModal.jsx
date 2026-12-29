import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { clearGeminiKey, getStoredGeminiKey, saveGeminiKey } from '../services/gemini'

export default function SettingsModal({ isOpen, onClose, onKeyUpdated }) {
  const stored = getStoredGeminiKey()
  const [inputKey, setInputKey] = useState(
    stored.source === 'localStorage' ? stored.key : ''
  )
  const [showKey, setShowKey] = useState(false)
  const [savedNotice, setSavedNotice] = useState('')

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleSave = (e) => {
    e.preventDefault()
    saveGeminiKey(inputKey)
    onKeyUpdated()
    setSavedNotice(
      inputKey.trim()
        ? 'Chave salva no navegador! Assistente IA ativado.'
        : 'Chave removida. Busca padrão via OpenStreetMap mantida.'
    )
    setTimeout(() => {
      setSavedNotice('')
      onClose()
    }, 900)
  }

  const handleClear = () => {
    setInputKey('')
    clearGeminiKey()
    onKeyUpdated()
    setSavedNotice('Chave removida do navegador.')
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[2000] flex items-end sm:items-center justify-center bg-[#0F2942]/45 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#FAF8F5] border border-[#E7E0D3] shadow-2xl overflow-hidden animate-in fade-in duration-150"
      >
        {/* Cabeçalho */}
        <div className="flex items-center justify-between bg-white px-5 py-4 border-b border-[#E7E0D3]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F6F8] text-[#0E9AA7]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 id="settings-title" className="font-editorial text-lg font-bold text-[#0F2942]">
                Assistente IA (Opcional)
              </h2>
              <p className="text-xs text-[#556E85]">Gemini API gratuita · Sem cartão</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#556E85] hover:bg-[#F3EFE7] hover:text-[#0F2942] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4">
          <div className="rounded-2xl bg-white border border-[#E7E0D3] p-3.5 text-xs text-[#294661] space-y-1.5 leading-relaxed">
            <p>
              Com uma chave gratuita do <strong>Google AI Studio</strong>, o Floripa pros Justos entende pedidos
              naturais como <em>"quero tomar um café perto da Lagoa"</em> ou{' '}
              <em>"onde tem um samba hoje?"</em>.
            </p>
            <p className="text-[#556E85]">
              Sua chave fica salva apenas no <strong>localStorage</strong> deste aparelho e nunca é
              enviada ao GitHub. Sem chave, os filtros e a busca no OpenStreetMap continuam
              funcionando normalmente.
            </p>
          </div>

          {/* Status atual */}
          <div className="flex items-center justify-between text-xs px-1">
            <span className="text-[#556E85] font-medium">Status atual:</span>
            {stored.key ? (
              <span className="inline-flex items-center gap-1 font-semibold text-[#1E6945] bg-[#E7F5EE] px-2.5 py-1 rounded-full">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Ativa ({stored.source === 'env' && !inputKey ? 'variável .env' : 'localStorage'})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-semibold text-[#A8660C] bg-[#FDF3E3] px-2.5 py-1 rounded-full">
                Modo OpenStreetMap (sem IA)
              </span>
            )}
          </div>

          {/* Input da chave */}
          <div className="space-y-1.5">
            <label
              htmlFor="gemini-api-key"
              className="block text-xs font-semibold text-[#0F2942]"
            >
              Chave da Gemini API
            </label>
            <div className="relative flex items-center">
              <KeyRound className="absolute left-3.5 h-4 w-4 text-[#556E85]" />
              <input
                id="gemini-api-key"
                type={showKey ? 'text' : 'password'}
                value={inputKey}
                onChange={(e) => setInputKey(e.target.value)}
                placeholder="AIzaSy..."
                autoComplete="off"
                className="w-full rounded-xl bg-white border border-[#E7E0D3] pl-10 pr-10 py-2.5 text-sm text-[#0F2942] placeholder:text-[#556E85]/60 focus:outline-none focus:border-[#0E9AA7] focus:ring-2 focus:ring-[#0E9AA7]/20"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                aria-label={showKey ? 'Ocultar chave' : 'Mostrar chave'}
                className="absolute right-3 text-[#556E85] hover:text-[#0F2942] cursor-pointer"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E9AA7] hover:text-[#0B828E] underline underline-offset-2"
          >
            Gerar chave gratuita no Google AI Studio
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          {savedNotice && (
            <div className="rounded-xl bg-[#E7F5EE] border border-[#BCE2CE] px-3 py-2 text-xs font-medium text-[#1E6945]">
              {savedNotice}
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            {stored.source === 'localStorage' && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E7E0D3] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#C84B45] hover:bg-[#FCECEB] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Limpar
              </button>
            )}
            <button
              type="submit"
              className="flex-1 rounded-xl bg-[#0E9AA7] hover:bg-[#0B828E] text-white py-2.5 px-4 text-sm font-semibold shadow-sm transition-colors cursor-pointer"
            >
              Salvar chave
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
