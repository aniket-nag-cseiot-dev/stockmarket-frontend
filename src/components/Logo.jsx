import { TrendingUp } from 'lucide-react';

export default function Logo({ light = false }) {
  return (
    <div className="flex items-center gap-4 transition-opacity hover:opacity-80">
      <div className="grid h-12 w-12 place-items-center border border-[#d4af37] bg-[#121212] text-[#d4af37]">
        <TrendingUp size={24} strokeWidth={1.5} />
      </div>
      <div className="flex flex-col items-start">
        <span className={`font-serif text-2xl font-bold tracking-widest uppercase leading-none ${light ? 'text-white' : 'text-[#050505]'}`}>
          StockPulse
        </span>
        <span className="text-[0.65rem] uppercase tracking-[0.3em] text-[#d4af37] font-semibold mt-1">
          Market Management
        </span>
      </div>
    </div>
  );
}