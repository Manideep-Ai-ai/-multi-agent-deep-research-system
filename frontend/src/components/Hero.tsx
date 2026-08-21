import { FaArrowRight } from 'react-icons/fa6'

export default function Hero() {
  return (
    <section id="hero" className="relative max-w-5xl mx-auto px-5 pt-16 pb-14">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <p className="font-mono text-xs text-accent mb-4 tracking-widest uppercase">search → internal RAG → critique loop → report</p>
        <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight leading-tight mb-5">
          Four real agents. One cited report.
        </h1>
        <p className="text-text-dim text-lg mb-8 max-w-lg mx-auto">
          Ask a real research question. A search agent and a retrieval agent hand off to a
          critique agent that scores its own confidence — and retries with the actual gaps it
          found — before a writer agent commits to a report.
        </p>
        <a
          href="#research"
          className="group inline-flex items-center gap-2 bg-accent text-white font-medium px-6 py-3 rounded-full hover:bg-accent-dim transition-colors"
        >
          Ask a question
          <FaArrowRight className="transition-transform group-hover:translate-x-1" />
        </a>
      </div>

      <div className="rounded-3xl overflow-hidden border border-border" style={{ aspectRatio: '16 / 8' }}>
        <img
          src="/hero-landscape.png"
          alt="A pixel-art sunrise through a stone arch, framing the idea of finding clarity through a search"
          className="w-full h-full object-cover"
          style={{ imageRendering: 'pixelated' }}
        />
      </div>
    </section>
  )
}
