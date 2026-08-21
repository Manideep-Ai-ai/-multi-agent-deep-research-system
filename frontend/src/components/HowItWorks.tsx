import { FaMagnifyingGlass, FaDatabase, FaUserCheck, FaPenNib } from 'react-icons/fa6'

const STEPS = [
  { icon: FaMagnifyingGlass, title: 'Search', body: 'Finds 8-10 credible sources on the open web for the question.' },
  { icon: FaDatabase, title: 'Retrieval', body: 'Checks an internal document corpus (ChromaDB, local embeddings) before cross-referencing the web sources.' },
  { icon: FaUserCheck, title: 'Critique', body: 'Scores its own confidence 0-1 and lists specific gaps — retries search+retrieval if below threshold.' },
  { icon: FaPenNib, title: 'Write', body: 'Synthesizes the vetted findings into a cited report, once confidence clears the bar.' },
]

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="max-w-5xl mx-auto px-5 py-16">
      <h2 className="font-display text-xl font-semibold mb-8">How it works</h2>
      <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4">
        {STEPS.map(({ icon: Icon, title, body }, i) => (
          <div key={title} className="border border-border bg-panel rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <span className="font-mono text-xs text-text-dim">0{i + 1}</span>
              <Icon className="text-accent" size={16} />
            </div>
            <h3 className="font-medium mb-1.5">{title}</h3>
            <p className="text-sm text-text-dim leading-relaxed">{body}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
