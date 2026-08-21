import { FaArrowRight } from 'react-icons/fa6'

export default function Hero() {
  return (
    <section id="hero" className="relative max-w-3xl mx-auto px-5 pt-16 pb-20 text-center">
      <p className="font-mono text-xs text-accent mb-4 tracking-widest uppercase">search → internal RAG → critique loop → report</p>
      <h1 className="text-4xl md:text-5xl font-semibold tracking-tight leading-tight mb-5">
        Four real agents. One cited report.
      </h1>
      <p className="text-text-dim text-lg mb-8 max-w-lg mx-auto">
        Ask a real research question. A search agent and a retrieval agent (checking an internal
        document corpus, not just the web) hand off to a critique agent that scores its own
        confidence — and retries with the actual gaps it found, up to a real retry limit, before
        a writer agent commits to a report.
      </p>
      <a
        href="#research"
        className="group inline-flex items-center gap-2 bg-accent text-white font-medium px-6 py-3 rounded-full hover:bg-accent-dim transition-colors"
      >
        Ask a question
        <FaArrowRight className="transition-transform group-hover:translate-x-1" />
      </a>
    </section>
  )
}
