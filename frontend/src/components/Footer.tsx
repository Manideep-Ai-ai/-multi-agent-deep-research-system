import { FaCircleNodes, FaGithub, FaLinkedin } from 'react-icons/fa6'

const SOCIALS = [
  { label: 'GitHub', href: 'https://github.com/Manideep-Ai-ai', icon: FaGithub },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/rekha-v-manideep-reddy-024976297', icon: FaLinkedin },
]

export default function Footer() {
  return (
    <footer className="border-t border-border mt-8">
      <div className="max-w-5xl mx-auto px-5 py-10 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 font-semibold mb-1.5">
            <FaCircleNodes className="text-accent" size={18} />
            Atlas
          </div>
          <p className="font-mono text-xs text-text-dim">CrewAI · ChromaDB · FastAPI · React</p>
        </div>

        <div className="flex gap-3">
          {SOCIALS.map(({ label, href, icon: Icon }) => (
            <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} className="text-text-dim hover:text-accent transition-colors p-2 -m-2">
              <Icon size={20} />
            </a>
          ))}
        </div>
      </div>
      <div className="max-w-5xl mx-auto px-5 pb-8 font-mono text-xs text-text-dim">
        © {new Date().getFullYear()} Manideep Rekha
      </div>
    </footer>
  )
}
