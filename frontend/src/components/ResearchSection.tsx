import { useEffect, useRef, useState } from 'react'
import { FaMagnifyingGlass, FaCircleCheck, FaCircleExclamation, FaCircleQuestion } from 'react-icons/fa6'
import { checkHealth, getResearch, startResearch, type JobStatus } from '../api'
import { getSessionLlm, setSessionLlm } from '../sessionLlm'

const EXAMPLE_QUERIES = [
  'Should we migrate from AWS ECS to Kubernetes?',
  'What is the current state of on-device LLM inference?',
  'Analyze the tradeoffs between RAG and fine-tuning in 2026',
]

const POLL_INTERVAL_MS = 2500

type LlmStatus = 'checking' | 'configured' | 'missing'

export default function ResearchSection() {
  const [llmStatus, setLlmStatus] = useState<LlmStatus>('checking')
  const [query, setQuery] = useState('')
  const [job, setJob] = useState<JobStatus | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pollRef = useRef<number | null>(null)

  useEffect(() => {
    if (getSessionLlm()) {
      setLlmStatus('configured')
      return
    }
    checkHealth()
      .then((h) => setLlmStatus(h.llm_configured ? 'configured' : 'missing'))
      .catch(() => setLlmStatus('missing'))
  }, [])

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [])

  const poll = (jobId: string) => {
    pollRef.current = window.setInterval(async () => {
      try {
        const updated = await getResearch(jobId)
        setJob(updated)
        if (updated.status !== 'running' && pollRef.current) {
          clearInterval(pollRef.current)
          pollRef.current = null
        }
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'lost connection while polling')
        if (pollRef.current) clearInterval(pollRef.current)
      }
    }, POLL_INTERVAL_MS)
  }

  const handleSubmit = async () => {
    if (query.trim().length < 8) {
      setError('Ask a real question (at least 8 characters).')
      return
    }
    setSubmitting(true)
    setError(null)
    setJob(null)
    try {
      const session = getSessionLlm()
      const started = await startResearch(query.trim(), session ? { apiKey: session.apiKey, model: session.model } : null)
      setJob(started)
      // The server may have swapped a cached model that the provider no
      // longer serves - persist the corrected one so the next run in this
      // session doesn't hit the same swap again.
      if (session && started.model_used && started.model_used !== session.model) {
        setSessionLlm({ ...session, model: started.model_used })
      }
      if (started.status === 'running') poll(started.job_id)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'request failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section id="research" className="max-w-3xl mx-auto px-5 py-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
        <h2 className="font-display text-xl font-semibold">Ask something</h2>
        {llmStatus === 'missing' && (
          <div className="flex items-center gap-2 font-mono text-xs text-text-dim">
            <span className="w-2 h-2 rounded-full bg-amber" />
            No server key set — <a href="#" onClick={(e) => { e.preventDefault(); document.querySelector<HTMLButtonElement>('[aria-label="Tool settings"]')?.click() }} className="underline hover:text-text">add your own</a>
          </div>
        )}
      </div>

      <div className="border border-border bg-panel rounded-xl p-6">
        <textarea
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. Should we migrate from AWS ECS to Kubernetes?"
          rows={3}
          className="w-full bg-panel-raised border border-border rounded-lg p-3 text-sm text-text placeholder:text-text-dim/60 focus:outline-none focus:border-accent resize-y"
        />

        <div className="flex flex-wrap gap-2 mt-3">
          {EXAMPLE_QUERIES.map((q) => (
            <button
              key={q}
              onClick={() => setQuery(q)}
              className="text-xs px-3 py-1.5 rounded-full border border-border text-text-dim hover:text-text hover:border-text-dim transition-colors"
            >
              {q}
            </button>
          ))}
        </div>

        <button
          onClick={handleSubmit}
          disabled={submitting || job?.status === 'running'}
          className="mt-4 w-full py-3 rounded-full bg-accent text-white font-medium disabled:opacity-40 hover:bg-accent-dim transition-colors flex items-center justify-center gap-2"
        >
          <FaMagnifyingGlass size={13} />
          {job?.status === 'running' ? 'Researching…' : 'Run research crew'}
        </button>

        {error && <p className="mt-3 text-sm text-red">{error}</p>}
      </div>

      {job && (
        <div className="mt-6 space-y-4">
          {job.requested_model && job.model_used && job.requested_model !== job.model_used && (
            <div className="border border-amber/30 bg-panel rounded-xl p-4 text-xs text-text-dim flex items-start gap-2">
              <FaCircleQuestion className="text-amber mt-0.5 shrink-0" size={13} />
              <span>
                <span className="font-mono text-text-dim/80">{job.requested_model}</span> was no longer available
                from your key's provider, so this run used <span className="font-mono text-text">{job.model_used}</span> instead.
              </span>
            </div>
          )}

          {job.status === 'running' && (
            <div className="border border-border bg-panel rounded-xl p-6 flex items-center gap-3 text-text-dim">
              <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
              Search → retrieval → critique loop running across 4 real agents. Usually 30-90s.
            </div>
          )}

          {job.trace && job.trace.length > 0 && (
            <div className="border border-border bg-panel rounded-xl p-6">
              <h3 className="text-sm font-medium text-text-dim mb-4">Critique loop trace</h3>
              <div className="space-y-3">
                {job.trace.map((loop) => (
                  <div key={loop.loop} className="border border-border bg-panel-raised rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-xs text-text-dim">pass {loop.loop}</span>
                      <span className="font-mono text-xs text-accent">confidence {(loop.confidence * 100).toFixed(0)}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-border overflow-hidden mb-3">
                      <div className="h-full bg-accent rounded-full transition-all duration-500" style={{ width: `${loop.confidence * 100}%` }} />
                    </div>
                    {loop.gaps.length > 0 && (
                      <div className="text-xs text-text-dim">
                        <FaCircleQuestion className="inline mr-1.5 text-amber" size={11} />
                        Gaps flagged: {loop.gaps.join('; ')}
                      </div>
                    )}
                    {loop.conflicts.length > 0 && (
                      <div className="text-xs text-text-dim mt-1">
                        <FaCircleExclamation className="inline mr-1.5 text-red" size={11} />
                        Conflicts: {loop.conflicts.join('; ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {job.status === 'done' && job.report && (
            <div className="border border-border bg-panel rounded-xl p-6">
              <div className="flex items-center gap-2 text-accent font-medium mb-4">
                <FaCircleCheck /> Report
                {job.final_confidence !== null && (
                  <span className="font-mono text-xs text-text-dim font-normal ml-auto">
                    final confidence {(job.final_confidence * 100).toFixed(0)}%
                  </span>
                )}
              </div>
              <div className="text-sm text-text-dim whitespace-pre-wrap leading-relaxed">{job.report}</div>
            </div>
          )}

          {job.status === 'error' && (
            <div className="border border-red/30 bg-panel rounded-xl p-6 text-red text-sm flex items-center gap-2">
              <FaCircleExclamation /> {job.error}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
