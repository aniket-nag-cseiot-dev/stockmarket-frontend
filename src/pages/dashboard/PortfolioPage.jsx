import { BadgeIndianRupee, Bot, Gauge, PieChart, RefreshCw, ShieldAlert, Sparkles, Target, TrendingUp, Wallet, Zap } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import MetricCard from '../../components/MetricCard';
import PageHeader from '../../components/PageHeader';
import TradeModal from '../../components/TradeModal';
import AllocationPieChart from '../../components/charts/AllocationPieChart';
import PortfolioLineChart from '../../components/charts/PortfolioLineChart';
import { allocationData, stocks as fallbackStocks } from '../../assets/marketData';
import { portfolioService } from '../../services/portfolioService';
import { sessionService } from '../../services/sessionService';
import { tradingService } from '../../services/tradingService';
import { authService } from '../../services/authService';
import { aiAnalysisService } from '../../services/aiAnalysisService';

const formatMoney = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

function parseAiJson(text) {
  if (!text) {
    return null;
  }

  const cleaned = String(text)
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch (error) {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');

    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch (nestedError) {
        return null;
      }
    }

    return null;
  }
}

function modalStockFromHolding(holding) {
  return {
    symbol: holding.stockSymbol,
    name: holding.companyName,
    price: Number(holding.currentPrice || holding.averagePrice || 0),
  };
}

export default function PortfolioPage() {
  const [portfolio, setPortfolio] = useState(null);
  const [message, setMessage] = useState('');
  const [tradeModal, setTradeModal] = useState(null);
  const [orderLoading, setOrderLoading] = useState(false);
  const [walletBalance, setWalletBalance] = useState(sessionService.getWalletBalance());
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState(null);

  const loadPortfolio = async () => {
    try {
      const response = await portfolioService.getMine();
      setPortfolio(response.data);
    } catch (error) {
      setMessage('Authenticate and complete a buy order to establish your portfolio.');
    }
  };

  const refreshWallet = async () => {
    try {
      const response = await authService.me();
      sessionService.setWalletBalance(response.data.walletBalance);
      setWalletBalance(Number(response.data.walletBalance || 0));
    } catch (error) {
      setWalletBalance(sessionService.getWalletBalance());
    }
  };

  useEffect(() => {
    loadPortfolio();
    refreshWallet();
  }, []);

  const holdings = portfolio?.holdings ?? [];
  const realizedPositions = portfolio?.realizedPositions ?? [];
  const displayAllocation = useMemo(() => {
    if (!portfolio?.sectorAllocation?.length) {
      return allocationData;
    }

    // Changed purely visual colors to match the APEX Gold/Bronze theme
    const colors = ['#d4af37', '#a18b2c', '#f3e5ab', '#635318', '#382f0d'];
    return portfolio.sectorAllocation.map((item, index) => ({
      ...item,
      fill: colors[index % colors.length],
    }));
  }, [portfolio]);

  const placeSellOrder = async (quantity) => {
    if (!tradeModal) {
      return;
    }

    setOrderLoading(true);
    try {
      const response = await tradingService.sell({
        stockSymbol: tradeModal.stock.symbol,
        quantity,
      });
      setMessage(response.data);
      setTradeModal(null);
      await loadPortfolio();
      await refreshWallet();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Sell order failed.');
    } finally {
      setOrderLoading(false);
    }
  };

  const generateAiAnalysis = async () => {
    setAiLoading(true);
    setMessage('');

    try {
      const response = await aiAnalysisService.analyzePortfolio();
      setAiAnalysis(response.data);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to generate portfolio AI analysis.');
    } finally {
      setAiLoading(false);
    }
  };

  const parsedAnalysis = useMemo(() => {
    return parseAiJson(aiAnalysis?.analysis);
  }, [aiAnalysis]);

  const rawAnalysis = aiAnalysis?.analysis && !parsedAnalysis ? String(aiAnalysis.analysis) : '';

  return (
    <div className="space-y-8 font-sans text-white">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#1e1e1e]">
        <div>
          <h1 className="text-4xl font-serif tracking-wide">Client Portfolio</h1>
          <p className="text-sm text-zinc-500 mt-2 font-light">Review holdings, allocation, yield, and long-term performance.</p>
        </div>
        <button 
          onClick={() => { loadPortfolio(); refreshWallet(); }} 
          className="inline-flex items-center gap-2 bg-[#d4af37] text-black px-6 py-2.5 text-xs font-bold uppercase tracking-widest hover:bg-white transition-colors"
        >
          <RefreshCw size={14} /> Sync Data
        </button>
      </div>

      {message && (
        <div className="border-l-2 border-[#d4af37] bg-[#d4af37]/10 p-4">
          <p className="text-sm text-[#d4af37] uppercase tracking-widest font-semibold">{message}</p>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-3 xl:grid-cols-6">
        <MetricCard label="Current Value" value={formatMoney(portfolio?.currentValue)} change={`${Number(portfolio?.profitLossPercentage || 0).toFixed(2)}%`} icon={Wallet} />
        <MetricCard label="Unrealized P/L" value={formatMoney(portfolio?.unrealizedProfitLoss)} change={`${Number(portfolio?.unrealizedProfitLossPercentage || 0).toFixed(2)}% open`} icon={TrendingUp} trend={Number(portfolio?.unrealizedProfitLoss || 0) >= 0 ? 'up' : 'down'} />
        <MetricCard label="Realized P/L" value={formatMoney(portfolio?.realizedProfitLoss)} change={`${Number(portfolio?.realizedProfitLossPercentage || 0).toFixed(2)}% sold`} icon={BadgeIndianRupee} trend={Number(portfolio?.realizedProfitLoss || 0) >= 0 ? 'up' : 'down'} />
        <MetricCard label="Total Return" value={formatMoney(portfolio?.totalReturn)} change={`${Number(portfolio?.totalReturnPercentage || 0).toFixed(2)}%`} icon={Zap} trend={Number(portfolio?.totalReturn || 0) >= 0 ? 'up' : 'down'} />
        <MetricCard label="Diversification" value={`${displayAllocation.length} sectors`} change={`${portfolio?.holdingCount || holdings.length} holdings`} icon={PieChart} />
        <MetricCard label="Liquidity" value={formatMoney(walletBalance)} change="+Available" icon={BadgeIndianRupee} />
      </div>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="border border-[#1e1e1e] bg-[#0a0a0a] p-8 hover:border-[#333] transition-colors">
          <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Capital Invested</p>
          <p className="mt-4 text-3xl font-serif text-white">{formatMoney(portfolio?.investedValue)}</p>
          <p className="mt-4 text-xs font-light leading-relaxed text-zinc-500 border-t border-[#1e1e1e] pt-4">Cost basis of currently held shares.</p>
        </div>
        <div className="border border-[#1e1e1e] bg-[#0a0a0a] p-8 hover:border-[#333] transition-colors">
          <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Realized Sale Value</p>
          <p className="mt-4 text-3xl font-serif text-white">{formatMoney(portfolio?.realizedSaleValue)}</p>
          <p className="mt-4 text-xs font-light leading-relaxed text-zinc-500 border-t border-[#1e1e1e] pt-4">Cash generated from completed sell orders.</p>
        </div>
        <div className="border border-[#1e1e1e] bg-[#0a0a0a] p-8 hover:border-[#333] transition-colors">
          <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Realized Cost Basis</p>
          <p className="mt-4 text-3xl font-serif text-white">{formatMoney(portfolio?.realizedCostBasis)}</p>
          <p className="mt-4 text-xs font-light leading-relaxed text-zinc-500 border-t border-[#1e1e1e] pt-4">FIFO buy cost matched against sold shares.</p>
        </div>
      </section>

      <div className="grid gap-8 xl:grid-cols-[1fr_1.35fr]">
        <section className="border border-[#1e1e1e] bg-[#0a0a0a] p-8">
          <h2 className="text-2xl font-serif text-white mb-8 border-b border-[#1e1e1e] pb-4">Allocation</h2>
          <div className="h-[250px] mb-8">
            <AllocationPieChart data={displayAllocation} />
          </div>
          <div className="grid gap-4 border-t border-[#1e1e1e] pt-6">
            {displayAllocation.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-3 font-light text-zinc-300">
                  <span className="h-1.5 w-1.5" style={{ backgroundColor: item.fill }} /> {item.name}
                </span>
                <span className="text-zinc-500 font-mono text-xs">{item.value}%</span>
              </div>
            ))}
          </div>
        </section>
        
        <section className="border border-[#1e1e1e] bg-[#0a0a0a] p-8">
          <h2 className="text-2xl font-serif text-white mb-8 border-b border-[#1e1e1e] pb-4">Performance Graph</h2>
          <div className="h-[300px] w-full">
            <PortfolioLineChart />
          </div>
        </section>
      </div>

      <section className="border border-[#1e1e1e] bg-[#0a0a0a] p-8">
        <h2 className="text-2xl font-serif text-white mb-8 border-b border-[#1e1e1e] pb-4">Active Holdings</h2>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {(holdings.length ? holdings : fallbackStocks.slice(0, 3)).map((stock, index) => (
            <div key={stock.stockSymbol ?? stock.symbol} className="border border-[#1e1e1e] bg-[#121212] p-6 hover:border-[#333] transition-colors">
              <p className="font-serif text-2xl text-white">{stock.stockSymbol ?? stock.symbol}</p>
              <p className="mt-1 text-[10px] uppercase tracking-widest text-zinc-500">{stock.companyName ?? stock.name}</p>
              
              <div className="mt-6 flex justify-between text-sm border-b border-[#1e1e1e] pb-2">
                <span className="text-xs uppercase tracking-widest text-zinc-500">Size</span>
                <span className="font-light text-white">{stock.quantity ?? (index + 2) * 4}</span>
              </div>
              <div className="mt-3 flex justify-between text-sm border-b border-[#1e1e1e] pb-2">
                <span className="text-xs uppercase tracking-widest text-zinc-500">Value</span>
                <span className="font-light text-white">{formatMoney(stock.currentValue ?? (stock.price * (index + 2) * 4))}</span>
              </div>
              <div className="mt-3 flex justify-between text-sm">
                <span className="text-xs uppercase tracking-widest text-zinc-500">P/L</span>
                <span className={`font-bold ${Number(stock.profitLoss ?? stock.change) >= 0 ? 'text-[#d4af37]' : 'text-red-500'}`}>
                  {stock.profitLoss !== undefined ? formatMoney(stock.profitLoss) : `${stock.change}%`}
                </span>
              </div>
              
              {stock.stockSymbol && (
                <button
                  onClick={() => setTradeModal({ stock: modalStockFromHolding(stock), type: 'SELL' })}
                  className="mt-6 w-full border border-red-500/50 text-red-500 px-4 py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-red-500 hover:text-white transition-colors"
                >
                  Liquidate Position
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="border border-[#1e1e1e] bg-[#0a0a0a] p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end mb-8 border-b border-[#1e1e1e] pb-4">
          <div>
            <h2 className="text-2xl font-serif text-white">Realized Profit/Loss</h2>
            <p className="mt-2 text-xs font-light uppercase tracking-widest text-zinc-500">Sold-share performance calculated using FIFO cost basis.</p>
          </div>
          <span className={`border px-4 py-2 text-sm font-bold tracking-widest ${Number(portfolio?.realizedProfitLoss || 0) >= 0 ? 'border-[#d4af37]/30 text-[#d4af37]' : 'border-red-500/30 text-red-500'}`}>
            {formatMoney(portfolio?.realizedProfitLoss)}
          </span>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#1e1e1e]">
                <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Instrument</th>
                <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Qty Sold</th>
                <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Avg Buy</th>
                <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Avg Sell</th>
                <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Sale Value</th>
                <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Realized P/L</th>
              </tr>
            </thead>
            <tbody>
              {realizedPositions.length ? realizedPositions.map((position) => (
                <tr key={position.stockSymbol} className="border-b border-[#1e1e1e] hover:bg-[#121212] transition-colors">
                  <td className="py-5">
                    <p className="font-serif text-base text-white">{position.stockSymbol}</p>
                    <p className="text-[10px] uppercase tracking-widest text-zinc-500">{position.companyName}</p>
                  </td>
                  <td className="py-5 font-light text-white">{position.quantitySold}</td>
                  <td className="py-5 font-light text-zinc-400">{formatMoney(position.averageBuyPrice)}</td>
                  <td className="py-5 font-light text-zinc-400">{formatMoney(position.averageSellPrice)}</td>
                  <td className="py-5 font-light text-white">{formatMoney(position.saleValue)}</td>
                  <td className={`py-5 font-bold ${Number(position.profitLoss || 0) >= 0 ? 'text-[#d4af37]' : 'text-red-500'}`}>
                    {formatMoney(position.profitLoss)} <span className="text-[10px] font-normal tracking-widest">({Number(position.profitLossPercentage || 0).toFixed(2)}%)</span>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td className="py-8 text-center text-xs uppercase tracking-widest text-zinc-600" colSpan="6">
                    No closed positions. Realized P/L appears after liquidating shares.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="border border-[#1e1e1e] bg-[#0a0a0a]">
        <div className="border-b border-[#1e1e1e] bg-[#050505] p-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-6">
              <div className="grid h-16 w-16 place-items-center border border-[#d4af37] bg-[#121212] text-[#d4af37]">
                <Bot size={28} strokeWidth={1.5} />
              </div>
              <div>
                <h2 className="text-3xl font-serif text-white">System Intelligence</h2>
                <p className="mt-2 text-xs font-light uppercase tracking-widest text-zinc-500">Algorithmic analysis of diversification, risk, and strategy.</p>
              </div>
            </div>
            <button
              onClick={generateAiAnalysis}
              disabled={aiLoading}
              className="inline-flex items-center justify-center gap-2 bg-[#d4af37] text-black px-8 py-3.5 text-xs font-bold uppercase tracking-widest disabled:opacity-50 hover:bg-white transition-colors"
            >
              <Sparkles size={16} /> {aiLoading ? 'Processing...' : aiAnalysis ? 'Regenerate Analysis' : 'Run Diagnostics'}
            </button>
          </div>
        </div>

        <div className="p-8">
          {!aiAnalysis && !aiLoading && (
            <div className="grid gap-6 md:grid-cols-3">
              {[
                { icon: PieChart, title: 'Diversification', text: 'Detect concentration limits across sectors and active holdings.' },
                { icon: ShieldAlert, title: 'Risk Parameters', text: 'Summarize portfolio risk exposure from current capital allocation.' },
                { icon: Target, title: 'Actionable Intelligence', text: 'Generate targeted watch areas and strategic follow-ups.' },
              ].map(({ icon: Icon, title, text }) => (
                <div key={title} className="border border-[#1e1e1e] bg-[#121212] p-6 hover:border-[#333] transition-colors">
                  <Icon className="text-[#d4af37]" size={24} strokeWidth={1.5} />
                  <h3 className="mt-6 font-serif text-xl text-white">{title}</h3>
                  <p className="mt-2 text-xs font-light leading-relaxed text-zinc-400">{text}</p>
                </div>
              ))}
            </div>
          )}
          
          {aiLoading && (
            <div className="space-y-4">
              <div className="h-4 w-3/4 animate-pulse bg-[#1e1e1e]" />
              <div className="h-4 w-full animate-pulse bg-[#1e1e1e]" />
              <div className="h-4 w-2/3 animate-pulse bg-[#1e1e1e]" />
            </div>
          )}
          
          {rawAnalysis && (
            <div className="border border-[#1e1e1e] bg-[#121212] p-8">
              <div className="mb-6 flex flex-wrap gap-4 border-b border-[#333] pb-6">
                <span className="border border-[#d4af37]/30 bg-[#d4af37]/5 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#d4af37]">Engine: {aiAnalysis.model}</span>
                <span className="border border-zinc-700 bg-zinc-900 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-zinc-400">Simulation Only</span>
              </div>
              <h3 className="text-xl font-serif text-white">Diagnostic Output</h3>
              <pre className="mt-6 whitespace-pre-wrap bg-[#050505] border border-[#333] p-6 text-sm font-light leading-relaxed text-zinc-300">
                {rawAnalysis}
              </pre>
            </div>
          )}
          
          {parsedAnalysis && (
            <div>
              <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center border-b border-[#1e1e1e] pb-6">
                <div className="flex flex-wrap gap-4">
                  <span className="border border-[#d4af37]/30 bg-[#d4af37]/5 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#d4af37]">Engine: {aiAnalysis.model}</span>
                  <span className={`border px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${parsedAnalysis.riskLevel === 'High' ? 'border-red-500/30 text-red-500' : parsedAnalysis.riskLevel === 'Low' ? 'border-[#d4af37]/30 text-[#d4af37]' : 'border-amber-500/30 text-amber-500'}`}>
                    Risk Parameter: {parsedAnalysis.riskLevel || 'Standard'}
                  </span>
                  <span className="border border-zinc-700 bg-zinc-900 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-zinc-400">Simulation Only</span>
                </div>
                <span className="inline-flex items-center gap-2 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                  <Gauge size={14} /> Telemetry Complete
                </span>
              </div>

              <div className="grid gap-6 xl:grid-cols-2">
                <div className="border border-[#1e1e1e] bg-[#121212] p-8">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#d4af37]">Executive Summary</p>
                  <p className="mt-4 text-xl font-serif leading-relaxed text-white">{parsedAnalysis.summary}</p>
                </div>
                <div className="border border-[#1e1e1e] bg-[#121212] p-8">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#d4af37]">Yield Diagnostics</p>
                  <p className="mt-4 text-sm font-light leading-relaxed text-zinc-300">{parsedAnalysis.returnRead || parsedAnalysis.diversification}</p>
                </div>
              </div>

              <div className="mt-6 border border-[#1e1e1e] bg-[#121212] p-8">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#d4af37]">Diversification Metrics</p>
                <p className="mt-4 text-sm font-light leading-relaxed text-zinc-300">{parsedAnalysis.diversification}</p>
              </div>

              <div className="mt-6 grid gap-6 md:grid-cols-2">
                <div className="border border-red-900/30 bg-[#121212] p-8">
                  <h3 className="text-lg font-serif text-red-500">Overexposure Warnings</h3>
                  <div className="mt-6 flex flex-wrap gap-3">
                    {(parsedAnalysis.overexposure || []).map((item) => (
                      <span key={item} className="border border-red-900 bg-red-950/20 px-4 py-2 text-[10px] uppercase tracking-widest text-red-200">{item}</span>
                    ))}
                  </div>
                </div>
                <div className="border border-[#d4af37]/30 bg-[#121212] p-8">
                  <h3 className="text-lg font-serif text-[#d4af37]">Structural Strengths</h3>
                  <div className="mt-6 grid gap-3">
                    {(parsedAnalysis.strengths || []).map((item) => (
                      <div key={item} className="border border-[#333] bg-[#0a0a0a] px-4 py-3 text-xs font-light text-zinc-300">{item}</div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 grid gap-6 md:grid-cols-2">
                <div className="border border-[#1e1e1e] bg-[#121212] p-8">
                  <h3 className="text-lg font-serif text-white">Target Watch Areas</h3>
                  <div className="mt-6 grid gap-3">
                    {(parsedAnalysis.watchAreas || []).map((item) => (
                      <div key={item} className="border border-[#333] bg-[#0a0a0a] px-4 py-3 text-xs font-light text-zinc-300">{item}</div>
                    ))}
                  </div>
                </div>
                <div className="border border-[#1e1e1e] bg-[#121212] p-8">
                  <h3 className="text-lg font-serif text-white">Strategic Next Steps</h3>
                  <div className="mt-6 grid gap-3">
                    {(parsedAnalysis.nextSteps || []).map((item) => (
                      <div key={item} className="border border-[#333] bg-[#0a0a0a] px-4 py-3 text-xs font-light text-zinc-300">{item}</div>
                    ))}
                  </div>
                </div>
              </div>

              <p className="mt-8 border border-zinc-800 bg-zinc-900 px-6 py-4 text-[10px] uppercase tracking-widest text-zinc-500 text-center">
                {parsedAnalysis.disclaimer}
              </p>
            </div>
          )}
        </div>
      </section>
      
      <TradeModal
        stock={tradeModal?.stock}
        type={tradeModal?.type}
        walletBalance={walletBalance}
        loading={orderLoading}
        onClose={() => setTradeModal(null)}
        onConfirm={placeSellOrder}
      />
    </div>
  );
}