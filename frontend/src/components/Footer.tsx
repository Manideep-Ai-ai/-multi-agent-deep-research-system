import { FaGithub, FaLinkedin } from 'react-icons/fa6'
import MonitorIcon from './MonitorIcon'

const PRODUCT_LINKS = [
  { label: 'Ask a question', href: '#research' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'FAQ', href: '#faq' },
]

const STACK = ['CrewAI', 'ChromaDB', 'sentence-transformers', 'FastAPI', 'React']

const SOCIALS = [
  { label: 'GitHub', href: 'https://github.com/Manideep-Ai-ai', icon: FaGithub },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/rekha-v-manideep-reddy-024976297', icon: FaLinkedin },
]

export default function Footer() {
  return (
    <footer className="border-t border-border mt-8">
      <div className="max-w-5xl mx-auto px-5 py-14 grid sm:grid-cols-2 md:grid-cols-4 gap-10">
        <div className="col-span-2">
          <div className="font-display flex items-center gap-2 font-semibold text-lg mb-3">
            <MonitorIcon className="text-accent" size={22} />
            Atlas
          </div>
          <p className="text-text-dim text-sm max-w-xs leading-relaxed">
            A real multi-agent research pipeline — search, internal retrieval, a genuine critique
            loop, and a cited report. No mock output.
          </p>
        </div>

        <div>
          <h4 className="font-mono text-xs text-text-dim uppercase tracking-widest mb-4">Product</h4>
          <ul className="space-y-2.5 text-sm">
            {PRODUCT_LINKS.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="text-text-dim hover:text-text transition-colors">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="font-mono text-xs text-text-dim uppercase tracking-widest mb-4">Stack</h4>
          <div className="flex flex-wrap gap-2">
            {STACK.map((s) => (
              <span key={s} className="font-mono text-xs bg-panel-raised border border-border rounded-full px-2.5 py-1 text-text-dim">
                {s}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="max-w-5xl mx-auto px-5 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-mono text-xs text-text-dim">© {new Date().getFullYear()} Manideep Rekha</p>
          <div className="flex gap-3">
            {SOCIALS.map(({ label, href, icon: Icon }) => (
              <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} className="text-text-dim hover:text-accent transition-colors p-2 -m-2">
                <Icon size={18} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
