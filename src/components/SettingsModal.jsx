import { useEffect, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Loader2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import {
  clearGeminiKey,
  getStoredGeminiKey,
  saveGeminiKey,
  testGeminiKey,
} from '../services/gemini'

export default function SettingsModal({ isOpen, onClose, onKeyUpdated }) {
  const stored = getStoredGeminiKey()
  const [inputKey, setInputKey] = useState(
    stored.source === 'localStorage' ? stored.key : ''
  )
  const [showKey, setShowKey] = useState(false)
  const [savedNotice, setSavedNotice] = useState('')
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState(null)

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
        ? 'Chave salva! Agente de Viagem em Tempo Real ativado.'
        : 'Chave removida. Busca via OpenStreetMap e clima ao vivo mantidos.'
    )
    setTimeout(() => {
      setSavedNotice('')
      onClose()
    }, 900)
  }

  const handleTest = async () => {
    setTesting(true)
    setTestResult(null)
    const result = await testGeminiKey(inputKey)
    setTesting(false)
    setTestResult(result)
    if (result.ok && inputKey.trim()) {
      saveGeminiKey(inputKey)
      onKeyUpdated()
    }
  }

  const handleClear = () => {
    setInputKey('')
    setTestResult(null)
    clearGeminiKey()
    onKeyUpdated()
    setSavedNotice('Chave removida do navegador.')
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[2000] flex items-end sm:items-center justify-center bg-[#0B1F3A]/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#F3F8FF] border border-[#D4E4FA] shadow-2xl overflow-hidden"
      >
        {/* Cabeçalho */}
        <div className="flex items-center justify-between bg-white px-5 py-4 border-b border-[#DCE8F8]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-linear-to-br from-[#0070F3] to-[#00B8A9] text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 id="settings-title" className="font-editorial text-lg font-bold text-[#0B1F3A]">
                Agente de Viagem IA
              </h2>
              <p className="text-xs text-[#526B8D]">
                Gemini API gratuita + Pesquisa Web em Tempo Real
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#526B8D] hover:bg-[#F3F8FF] hover:text-[#0B1F3A] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4">
          <div className="rounded-2xl bg-white border border-[#D4E4FA] p-3.5 text-xs text-[#243E63] space-y-2 leading-relaxed">
            <p className="flex items-start gap-2">
              <Globe className="h-4 w-4 shrink-0 text-[#0070F3] mt-0.5" />
              <span>
                Com sua chave gratuita do <strong>Google AI Studio</strong>, o{' '}
                <strong>Floripa pros Justos</strong> vira um agente de viagem em tempo real: cruza{' '}
                <strong>clima/vento de agora</strong>, <strong>seu GPS</strong> e{' '}
                <strong>busca na web ao vivo</strong> (eventos, samba hoje, horários).
              </span>
            </p>
            <p className="text-[#526B8D]">
              A chave fica salva somente no <strong>localStorage</strong> do seu celular/navegador e
              nunca vai para o GitHub.
            </p>
          </div>

          {/* Status atual */}
          <div className="flex items-center justify-between text-xs px-1">
            <span className="text-[#526B8D] font-semibold">Status atual:</span>
            {stored.key ? (
              <span className="inline-flex items-center gap-1 font-bold text-[#007553] bg-[#E2F8F0] border border-[#9CE5CC] px-2.5 py-1 rounded-full">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Agente Ativo ({stored.source === 'env' && !inputKey ? '.env' : 'localStorage'})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-bold text-[#B26800] bg-[#FFF5DF] border border-[#FFE09E] px-2.5 py-1 rounded-full">
                Modo OpenStreetMap + Clima
              </span>
            )}
          </div>

          {/* Input da chave */}
          <div className="space-y-1.5">
            <label
              htmlFor="gemini-api-key"
              className="block text-xs font-bold text-[#0B1F3A]"
            >
              Chave gratuita da Gemini API
            </label>
            <div className="relative flex items-center">
              <KeyRound className="absolute left-3.5 h-4 w-4 text-[#526B8D]" />
              <input
                id="gemini-api-key"
                type={showKey ? 'text' : 'password'}
                value={inputKey}
                onChange={(e) => setInputKey(e.target.value)}
                placeholder="AIzaSy..."
                autoComplete="off"
                className="w-full rounded-xl bg-white border border-[#D4E4FA] pl-10 pr-10 py-2.5 text-sm text-[#0B1F3A] placeholder:text-[#526B8D]/60 focus:outline-none focus:border-[#0070F3] focus:ring-2 focus:ring-[#0070F3]/20"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                aria-label={showKey ? 'Ocultar chave' : 'Mostrar chave'}
                className="absolute right-3 text-[#526B8D] hover:text-[#0B1F3A] cursor-pointer"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0070F3] hover:text-[#005AD6] underline underline-offset-2"
            >
              Criar chave gratuita (AI Studio)
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <button
              type="button"
              onClick={handleTest}
              disabled={testing || (!inputKey.trim() && !stored.key)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#B8D7FF] px-3 py-1.5 text-xs font-bold text-[#005AD6] hover:bg-[#E5F1FF] disabled:opacity-50 cursor-pointer"
            >
              {testing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Testando...</span>
                </>
              ) : (
                <span>Testar conexão</span>
              )}
            </button>
          </div>

          {testResult && (
            <div
              className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                testResult.ok
                  ? 'bg-[#E2F8F0] border-[#9CE5CC] text-[#007553]'
                  : 'bg-[#FFE8F0] border-[#FFB3C9] text-[#B51746]'
              }`}
            >
              {testResult.ok ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              )}
              <span>{testResult.message}</span>
            </div>
          )}

          {savedNotice && (
            <div className="rounded-xl bg-[#E2F8F0] border border-[#9CE5CC] px-3 py-2 text-xs font-semibold text-[#007553]">
              {savedNotice}
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            {stored.source === 'localStorage' && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#FFD1DF] bg-white px-3.5 py-2.5 text-xs font-bold text-[#B51746] hover:bg-[#FFE8F0] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Limpar
              </button>
            )}
            <button
              type="submit"
              className="flex-1 rounded-xl bg-linear-to-r from-[#0070F3] to-[#0095E8] hover:opacity-95 text-white py-2.5 px-4 text-sm font-bold shadow-sm transition-opacity cursor-pointer"
            >
              Salvar chave
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
