export interface SessionLlm {
  provider: string
  apiKey: string
  model: string
}

const STORAGE_KEY = 'atlas_session_llm'

export function getSessionLlm(): SessionLlm | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as SessionLlm) : null
  } catch {
    return null
  }
}

export function setSessionLlm(llm: SessionLlm): void {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(llm))
}

export function clearSessionLlm(): void {
  sessionStorage.removeItem(STORAGE_KEY)
}
