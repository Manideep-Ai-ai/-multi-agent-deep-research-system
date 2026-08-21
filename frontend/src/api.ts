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
}

export interface HealthResponse {
  status: string
  llm_configured: boolean
}

const API_BASE = window.location.origin

export async function checkHealth(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE}/health`)
  if (!res.ok) throw new Error(`health check failed: ${res.status}`)
  return res.json()
}

export async function startResearch(query: string): Promise<JobStatus> {
  const res = await fetch(`${API_BASE}/research`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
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
