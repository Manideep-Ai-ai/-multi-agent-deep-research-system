import { useState } from 'react'
import { FaChevronDown } from 'react-icons/fa6'

const FAQS = [
  {
    q: 'Is the critique loop actually real, or just a status label?',
    a: 'It’s real. The critique agent returns a structured confidence score and gap list (via CrewAI’s typed output, not parsed free text). If confidence is below the threshold, the system re-runs the search and retrieval agents with that exact gap list fed back in as a hint, up to a configurable retry limit — you can watch each pass in the trace panel above.',
  },
  {
    q: 'What does "internal RAG" mean here, specifically?',
    a: 'Before trusting the open web, the retrieval agent searches a local ChromaDB vector index built from a real document corpus (embedded with a local sentence-transformers model, no API key needed for retrieval itself). It’s a real semantic search, not a keyword match — and it’s the exact gap between what the project’s README used to claim and what the code actually did before this was built.',
  },
  {
    q: 'Why does a run take 30-90 seconds?',
    a: 'Every pass is multiple real LLM calls across 4 agents — search, retrieval, critique, and (once confidence clears the bar) the writer. A retry pass means running search and retrieval again. There’s no shortcut here without faking the pipeline.',
  },
  {
    q: 'What happens if the confidence never clears the threshold?',
    a: 'The loop stops after the configured retry limit and hands whatever it has to the writer agent anyway — it doesn’t hang forever, and the final confidence score is still shown honestly in the report header.',
  },
]

export default function FaqSection() {
  const [open, setOpen] = useState<number | null>(0)

  return (
    <section id="faq" className="max-w-3xl mx-auto px-5 py-16">
      <h2 className="font-display text-xl font-semibold mb-8">FAQ</h2>
      <div className="space-y-3">
        {FAQS.map((item, i) => (
          <div key={item.q} className="border border-border bg-panel rounded-xl overflow-hidden">
            <button
              onClick={() => setOpen(open === i ? null : i)}
              className="w-full flex items-center justify-between gap-4 p-5 text-left"
            >
              <span className="font-medium">{item.q}</span>
              <FaChevronDown className={`shrink-0 text-text-dim transition-transform ${open === i ? 'rotate-180' : ''}`} size={14} />
            </button>
            {open === i && <p className="px-5 pb-5 text-sm text-text-dim leading-relaxed">{item.a}</p>}
          </div>
        ))}
      </div>
    </section>
  )
}
