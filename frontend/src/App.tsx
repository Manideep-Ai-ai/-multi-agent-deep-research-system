import Header from './components/Header'
import Hero from './components/Hero'
import ResearchSection from './components/ResearchSection'
import HowItWorks from './components/HowItWorks'
import FaqSection from './components/FaqSection'
import Footer from './components/Footer'

export default function App() {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-text">
      <Header />
      <main className="flex-1">
        <Hero />
        <ResearchSection />
        <HowItWorks />
        <FaqSection />
      </main>
      <Footer />
    </div>
  )
}
