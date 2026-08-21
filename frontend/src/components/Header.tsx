import { useState } from 'react'
import { FaGithub, FaLinkedin, FaBars, FaXmark } from 'react-icons/fa6'
import MonitorIcon from './MonitorIcon'
import ToolSettings from './ToolSettings'

const NAV_LINKS = [
  { label: 'Product', href: '#hero' },
  { label: 'Research', href: '#research' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'FAQ', href: '#faq' },
]

const SOCIALS = [
  { label: 'GitHub', href: 'https://github.com/Manideep-Ai-ai', icon: FaGithub },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/rekha-v-manideep-reddy-024976297', icon: FaLinkedin },
]

export default function Header() {
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-bg/95 backdrop-blur-sm">
      <div className="max-w-5xl mx-auto px-5 h-16 flex items-center justify-between">
        <a href="#hero" className="font-display flex items-center gap-2 font-semibold tracking-tight">
          <MonitorIcon className="text-accent" size={20} />
          Atlas
        </a>

        <nav className="hidden md:flex items-center gap-7 text-sm text-text-dim">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} className="hover:text-text transition-colors">
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-4">
          {SOCIALS.map(({ label, href, icon: Icon }) => (
            <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} className="text-text-dim hover:text-accent transition-colors p-2 -m-2">
              <Icon size={18} />
            </a>
          ))}
          <ToolSettings />
        </div>

        <button className="md:hidden text-text p-2 -m-2" onClick={() => setOpen((o) => !o)} aria-label={open ? 'close menu' : 'open menu'}>
          {open ? <FaXmark size={20} /> : <FaBars size={20} />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-border px-5 py-4 flex flex-col gap-4">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} onClick={() => setOpen(false)} className="text-text-dim">
              {link.label}
            </a>
          ))}
          <div className="flex items-center gap-5 pt-2 border-t border-border">
            {SOCIALS.map(({ label, href, icon: Icon }) => (
              <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} className="text-text-dim p-2 -m-2">
                <Icon size={18} />
              </a>
            ))}
            <ToolSettings />
          </div>
        </div>
      )}
    </header>
  )
}
