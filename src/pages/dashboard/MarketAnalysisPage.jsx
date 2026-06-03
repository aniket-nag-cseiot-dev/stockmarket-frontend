import { Activity, BarChart3, Globe2, Radar } from 'lucide-react';
import { useEffect, useState } from 'react';
import MetricCard from '../../components/MetricCard';
import PageHeader from '../../components/PageHeader';
import MarketBarChart from '../../components/charts/MarketBarChart';
import PortfolioLineChart from '../../components/charts/PortfolioLineChart';
import { marketService } from '../../services/marketService';

export default function MarketAnalysisPage() {
  const [analysis, setAnalysis] = useState(null);

  useEffect(() => {
    marketService.getAnalysis().then((response) => setAnalysis(response.data)).catch(() => {});
  }, []);

  const totalStocks = analysis?.totalStocks || 0;
  const gainers = analysis?.gainers || 0;
  const breadth = totalStocks ? `${Math.round((gainers / totalStocks) * 100)}% bullish` : '64% bullish';
  const mood = analysis?.marketMood || 'BULLISH';

  return (
    <div className="space-y-8 font-sans text-white">
      <PageHeader 
        title="Market Intelligence" 
        subtitle="Algorithmic market telemetry, sentiment indicators, and asset range diagnostics." 
      />
      
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Market Breadth" value={breadth} change={`${gainers} Advancing`} icon={Activity} />
        <MetricCard label="Volatility Index" value="12.8 VIX" change="-1.4%" trend="down" icon={Radar} />
        <MetricCard label="Market Sentiment" value={mood} change="+Live Feed" icon={Globe2} />
        <MetricCard label="Tracked Assets" value={totalStocks || 6} change={`${analysis?.losers ?? 2} Declining`} icon={BarChart3} />
      </div>

      <div className="mt-8 grid gap-8 xl:grid-cols-2">
        <section className="border border-[#1e1e1e] bg-[#0a0a0a] p-8">
          <div className="mb-8 flex items-center justify-between border-b border-[#1e1e1e] pb-4">
            <h2 className="text-2xl font-serif text-white">Index Telemetry</h2>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 bg-[#d4af37] animate-pulse"></div>
              <span className="text-[10px] uppercase tracking-widest text-[#d4af37]">Active</span>
            </div>
          </div>
          <div className="h-[300px] w-full">
            <PortfolioLineChart />
          </div>
        </section>
        
        <section className="border border-[#1e1e1e] bg-[#0a0a0a] p-8">
          <h2 className="text-2xl font-serif text-white mb-8 border-b border-[#1e1e1e] pb-4">Volume & Range Analysis</h2>
          <div className="h-[300px] w-full">
            <MarketBarChart />
          </div>
        </section>
      </div>

      <section className="mt-8 grid gap-6 md:grid-cols-3">
        {(analysis?.movers?.length 
          ? analysis.movers.slice(0, 3).map((stock) => `${stock.stockSymbol} ${Number(stock.changePercentage) >= 0 ? 'leading momentum' : 'under pressure'}`) 
          : ['IT and auto leading momentum', 'Banking consolidating near support', 'Energy shows steady accumulation']
        ).map((text, idx) => (
          <div key={idx} className="relative overflow-hidden border border-[#1e1e1e] bg-[#0a0a0a] p-8 hover:border-[#333] transition-colors">
            <div className="absolute top-0 left-0 w-1 h-full bg-[#d4af37]"></div>
            <div className="flex items-center gap-2 mb-4">
              <Activity size={14} className="text-[#d4af37]" />
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#d4af37]">Algorithmic Signal</p>
            </div>
            <p className="mt-2 text-lg font-serif text-white leading-snug">{text}</p>
            <p className="mt-4 text-xs font-light tracking-wide text-zinc-500 leading-relaxed border-t border-[#1e1e1e] pt-4">
              Real-time telemetry widget prepared for institutional websocket feeds.
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}