export interface CritiqueLoop {
  loop: number
  confidence: number
  gaps: string[]
  conflicts: string[]
}

export interface JobStatus {
  job_id: string
  status: 'running' | 'done' | 'error'
  query: string
  report: string | null
  trace: CritiqueLoop[] | null
  final_confidence: number | null
  error: string | null
  requested_model: string | null
  model_used: string | null
}

export interface HealthResponse {
  status: string
  llm_configured: boolean
}

export interface ValidateKeyResponse {
  provider: string | null
  valid: boolean
  models: string[]
  default_model: string | null
  error: string | null
  error_code: string | null
}

const API_BASE = window.location.origin

export async function checkHealth(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE}/health`)
  if (!res.ok) throw new Error(`health check failed: ${res.status}`)
  return res.json()
}

export async function validateKey(apiKey: string, provider?: string): Promise<ValidateKeyResponse> {
  const res = await fetch(`${API_BASE}/settings/validate-key`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_key: apiKey, ...(provider ? { provider } : {}) }),
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    const detail = Array.isArray(body.detail) ? body.detail[0]?.msg : body.detail
    throw new Error(detail || `validation failed: ${res.status}`)
  }
  return body
}

export async function startResearch(
  query: string,
  session?: { apiKey: string; model: string } | null,
): Promise<JobStatus> {
  const res = await fetch(`${API_BASE}/research`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query,
      ...(session ? { api_key: session.apiKey, model: session.model } : {}),
    }),
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    const detail = Array.isArray(body.detail) ? body.detail[0]?.msg : body.detail
    throw new Error(detail || `research failed: ${res.status}`)
  }
  return res.json()
}

export async function getResearch(jobId: string): Promise<JobStatus> {
  const res = await fetch(`${API_BASE}/research/${jobId}`)
  if (!res.ok) throw new Error(`fetch job failed: ${res.status}`)
  return res.json()
}
