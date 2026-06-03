import { Link } from 'react-router-dom';
import Logo from '../components/Logo';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col font-sans border-t-4 border-[#d4af37]">
      <nav className="flex items-center justify-between px-8 py-8 md:px-16">
        <Logo />
        <div className="flex items-center gap-8">
          <Link to="/login" className="text-xs uppercase tracking-widest text-zinc-400 hover:text-white transition-colors">
            Client Login
          </Link>
          <Link to="/register" className="apex-button px-6 py-2.5 text-xs font-bold">
            Become a Client
          </Link>
        </div>
      </nav>

      <main className="flex-1 flex flex-col justify-center px-8 md:px-16 max-w-7xl mx-auto w-full">
        <div className="max-w-3xl">
          <h2 className="text-[#d4af37] text-xs uppercase tracking-[0.3em] font-semibold mb-6">
            Private Equity & Trading
          </h2>
          <h1 className="text-6xl md:text-8xl font-serif text-white leading-[1.1]">
            Elevate <br/>
            Your <span className="apex-gold-gradient italic">Legacy.</span>
          </h1>
          <p className="mt-8 text-lg text-zinc-400 font-light max-w-xl leading-relaxed">
            Apex provides exclusive market access, institutional-grade execution, and AI-driven portfolio insights for the sophisticated investor.
          </p>
          
          <div className="mt-12 flex flex-wrap gap-6">
            <Link to="/register" className="bg-[#d4af37] text-black px-10 py-4 text-sm uppercase tracking-widest font-bold hover:bg-white transition-colors">
              Request Access
            </Link>
            <Link to="/login" className="border border-zinc-700 px-10 py-4 text-sm uppercase tracking-widest font-bold text-white hover:border-[#d4af37] hover:text-[#d4af37] transition-colors">
              Access Terminal
            </Link>
          </div>
        </div>
      </main>

      <footer className="border-t border-[#1e1e1e] py-8 px-8 md:px-16 flex justify-between items-center text-xs text-zinc-600 uppercase tracking-widest">
        <span>© {new Date().getFullYear()} Apex Wealth</span>
        <span>Secure Environment</span>
      </footer>
    </div>
  );
}