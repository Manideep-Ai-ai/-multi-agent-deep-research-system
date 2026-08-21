import { useState } from 'react'
import { createPortal } from 'react-dom'
import { FaGear, FaXmark, FaCircleCheck, FaCircleExclamation, FaTrash } from 'react-icons/fa6'
import { validateKey } from '../api'
import { clearSessionLlm, getSessionLlm, setSessionLlm, type SessionLlm } from '../sessionLlm'

const PROVIDER_LABELS: Record<string, string> = {
  openai: 'OpenAI',
  gemini: 'Google Gemini',
  xai: 'xAI (Grok)',
  anthropic: 'Anthropic (Claude)',
}

export default function ToolSettings() {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState<SessionLlm | null>(getSessionLlm())
  const [input, setInput] = useState('')
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [candidateModels, setCandidateModels] = useState<string[]>([])
  const [candidateProvider, setCandidateProvider] = useState<string | null>(null)
  const [candidateModel, setCandidateModel] = useState('')
  const [manualProvider, setManualProvider] = useState('')

  const handleValidate = async () => {
    if (!input.trim()) return
    setChecking(true)
    setError(null)
    setCandidateModels([])
    try {
      const result = await validateKey(input.trim(), manualProvider || undefined)
      if (!result.valid || !result.provider) {
        setError(result.error || 'This key could not be verified.')
        return
      }
      setCandidateProvider(result.provider)
      setCandidateModels(result.models)
      setCandidateModel(result.default_model || result.models[0])
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'validation request failed')
    } finally {
      setChecking(false)
    }
  }

  const handleUse = () => {
    if (!candidateProvider || !candidateModel) return
    const session: SessionLlm = { provider: candidateProvider, apiKey: input.trim(), model: candidateModel }
    setSessionLlm(session)
    setActive(session)
    setInput('')
    setCandidateModels([])
    setCandidateProvider(null)
  }

  const handleClear = () => {
    clearSessionLlm()
    setActive(null)
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Tool settings"
        className="text-text-dim hover:text-accent transition-colors p-2 -m-2 relative"
      >
        <FaGear size={18} />
        {active && <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-accent" />}
      </button>

      {open && createPortal(
        <div className="fixed inset-0 z-30 flex justify-end">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-sm h-full bg-panel border-l border-border p-6 overflow-y-auto">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-lg font-semibold">Tool settings</h3>
              <button onClick={() => setOpen(false)} aria-label="Close" className="text-text-dim hover:text-text p-2 -m-2">
                <FaXmark size={18} />
              </button>
            </div>
            <p className="text-xs text-text-dim leading-relaxed mb-6">
              Paste your own OpenAI, Google Gemini, xAI (Grok), or Anthropic (Claude) key to run the crew yourself. The
              provider is auto-detected from the key's format and verified with one real call to
              that provider. Used only for your browser session — never written to a server file or
              database, and cleared when you close this tab.
            </p>

            {active ? (
              <div className="border border-border bg-panel-raised rounded-xl p-4">
                <div className="flex items-center gap-2 text-accent text-sm font-medium mb-1">
                  <FaCircleCheck size={14} />
                  Using your {PROVIDER_LABELS[active.provider] || active.provider} key
                </div>
                <p className="font-mono text-xs text-text-dim mb-4">{active.model}</p>
                <button
                  onClick={handleClear}
                  className="text-xs flex items-center gap-1.5 text-red hover:opacity-80 transition-opacity"
                >
                  <FaTrash size={11} /> Clear key
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <input
                  type="password"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="sk-..., AIza..., xai-..., or sk-ant-..."
                  className="w-full bg-panel-raised border border-border rounded-lg p-3 text-sm font-mono text-text placeholder:text-text-dim/60 focus:outline-none focus:border-accent"
                />
                {error && error.includes('provider manually') && (
                  <select
                    value={manualProvider}
                    onChange={(e) => setManualProvider(e.target.value)}
                    className="w-full bg-panel-raised border border-border rounded-lg p-2.5 text-sm text-text focus:outline-none focus:border-accent"
                  >
                    <option value="">Auto-detect provider</option>
                    <option value="openai">OpenAI</option>
                    <option value="gemini">Google Gemini</option>
                    <option value="xai">xAI (Grok)</option>
                    <option value="anthropic">Anthropic (Claude)</option>
                  </select>
                )}

                <button
                  onClick={handleValidate}
                  disabled={checking || !input.trim()}
                  className="w-full py-2.5 rounded-full bg-accent text-white text-sm font-medium disabled:opacity-40 hover:bg-accent-dim transition-colors"
                >
                  {checking ? 'Verifying…' : 'Verify key'}
                </button>

                {error && (
                  <p className="text-xs text-red flex items-center gap-1.5">
                    <FaCircleExclamation size={12} /> {error}
                  </p>
                )}

                {candidateModels.length > 0 && candidateProvider && (
                  <div className="border border-border bg-panel-raised rounded-xl p-4 space-y-3">
                    <div className="flex items-center gap-2 text-accent text-sm font-medium">
                      <FaCircleCheck size={14} />
                      {PROVIDER_LABELS[candidateProvider] || candidateProvider} key verified
                    </div>
                    <label className="block text-xs text-text-dim">
                      Model ({candidateModels.length} available)
                      <select
                        value={candidateModel}
                        onChange={(e) => setCandidateModel(e.target.value)}
                        className="mt-1 w-full bg-bg border border-border rounded-lg p-2 text-xs font-mono text-text focus:outline-none focus:border-accent"
                      >
                        {candidateModels.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </label>
                    <button
                      onClick={handleUse}
                      className="w-full py-2 rounded-full bg-accent text-white text-sm font-medium hover:bg-accent-dim transition-colors"
                    >
                      Use this key
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
