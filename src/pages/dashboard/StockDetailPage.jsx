import { ArrowLeft, Bot, Building2, ExternalLink, Gauge, Heart, Newspaper, RefreshCw, ShieldAlert, ShieldCheck, Sparkles, Target, Wallet, Zap } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../../components/PageHeader';
import StockBadge from '../../components/StockBadge';
import TradeModal from '../../components/TradeModal';
import StockPriceChart from '../../components/charts/StockPriceChart';
import { authService } from '../../services/authService';
import { aiAnalysisService } from '../../services/aiAnalysisService';
import { sessionService } from '../../services/sessionService';
import { stockService } from '../../services/stockService';
import { tradingService } from '../../services/tradingService';
import { watchlistService } from '../../services/watchlistService';

function normalizeStock(stock) {
  const current = Number(stock.currentPrice ?? stock.price ?? 0);
  const previous = Number(stock.previousClose ?? current);
  const change = Number(stock.changePercentage ?? (previous > 0 ? (((current - previous) / previous) * 100).toFixed(2) : stock.change ?? 0));

  return {
    symbol: stock.stockSymbol ?? stock.symbol,
    name: stock.companyName ?? stock.name,
    price: current,
    previousClose: previous,
    absoluteChange: Number(stock.change ?? current - previous),
    change,
    volume: stock.volume ? Number(stock.volume).toLocaleString('en-IN') : '2.1M',
    sector: stock.sector ?? 'Market',
    source: stock.source ?? 'DATABASE',
    latestTradingDay: stock.latestTradingDay,
    trend: stock.marketTrend ?? (change >= 0 ? 'UP' : 'DOWN'),
  };
}

function formatNewsDate(value) {
  if (!value || value.length < 8) {
    return 'Latest';
  }

  const year = value.slice(0, 4);
  const month = value.slice(4, 6);
  const day = value.slice(6, 8);
  const hour = value.slice(9, 11) || '00';
  const minute = value.slice(11, 13) || '00';
  const date = new Date(`${year}-${month}-${day}T${hour}:${minute}:00Z`);

  if (Number.isNaN(date.getTime())) {
    return 'Latest';
  }

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function StockDetailPage() {
  const { symbol } = useParams();
  const navigate = useNavigate();
  const [stock, setStock] = useState(null);
  const [watchlist, setWatchlist] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [tradeModal, setTradeModal] = useState(null);
  const [orderLoading, setOrderLoading] = useState(false);
  const [walletBalance, setWalletBalance] = useState(sessionService.getWalletBalance());
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [news, setNews] = useState([]);
  const [newsLoading, setNewsLoading] = useState(false);
  const [newsMessage, setNewsMessage] = useState('');

  const isInWatchlist = useMemo(() => watchlist.includes(symbol?.toUpperCase()), [watchlist, symbol]);

  const loadStock = async () => {
    setLoading(true);
    setMessage('');

    try {
      const response = await stockService.getLiveBySymbol(symbol);
      setStock(normalizeStock(response.data));
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to load stock details.');
    } finally {
      setLoading(false);
    }
  };

  const loadWatchlist = async () => {
    try {
      const response = await watchlistService.getAll();
      setWatchlist(response.data.map((item) => item.stockSymbol));
    } catch (error) {
      setWatchlist([]);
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

  const loadNews = async () => {
    if (!symbol) {
      return;
    }

    setNewsLoading(true);
    setNewsMessage('');

    try {
      const response = await stockService.getNews(symbol);
      setNews(response.data || []);
      if (!response.data?.length) {
        setNewsMessage('No live news articles were returned for this asset right now.');
      }
    } catch (error) {
      setNews([]);
      setNewsMessage(error.response?.data?.message || 'Unable to load external market news. Please check your login session or integration keys.');
    } finally {
      setNewsLoading(false);
    }
  };

  useEffect(() => {
    loadStock();
    loadWatchlist();
    refreshWallet();
    loadNews();
  }, [symbol]);

  const toggleWatchlist = async () => {
    if (!stock) {
      return;
    }

    try {
      if (isInWatchlist) {
        const response = await watchlistService.remove(stock.symbol);
        setWatchlist(watchlist.filter((item) => item !== stock.symbol));
        setMessage(response.data);
      } else {
        const response = await watchlistService.add(stock.symbol);
        setWatchlist([...watchlist, stock.symbol]);
        setMessage(response.data);
      }
    } catch (error) {
      setMessage(error.response?.data?.message || 'Authenticate first to manage your watchlist.');
    }
  };

  const placeOrder = async (quantity) => {
    if (!tradeModal) {
      return;
    }

    setOrderLoading(true);
    try {
      const payload = {
        stockSymbol: tradeModal.stock.symbol,
        quantity,
      };
      const response = tradeModal.type === 'BUY' ? await tradingService.buy(payload) : await tradingService.sell(payload);
      setMessage(response.data);
      setTradeModal(null);
      await refreshWallet();
    } catch (error) {
      setMessage(error.response?.data?.message || `${tradeModal.type} order execution failed.`);
    } finally {
      setOrderLoading(false);
    }
  };

  const generateAiAnalysis = async () => {
    if (!stock) {
      return;
    }

    setAiLoading(true);
    setMessage('');

    try {
      const response = await aiAnalysisService.analyzeStock(stock.symbol);
      setAiAnalysis(response.data);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to generate AI analysis. Check your configuration and login session.');
    } finally {
      setAiLoading(false);
    }
  };

  const analysisLines = aiAnalysis?.analysis
    ? aiAnalysis.analysis.split('\n').map((line) => line.trim()).filter(Boolean)
    : [];

  const parsedAnalysis = useMemo(() => {
    if (!aiAnalysis?.analysis) {
      return null;
    }

    try {
      return JSON.parse(aiAnalysis.analysis);
    } catch (error) {
      return null;
    }
  }, [aiAnalysis]);

  return (
    <div className="space-y-8 font-sans text-white">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#1e1e1e]">
        <div>
          <h1 className="text-4xl font-serif tracking-wide">{stock ? `${stock.symbol} Terminal` : 'Asset Details'}</h1>
          <p className="text-sm text-zinc-500 mt-2 font-light">Inspect price action, quote source, entity context, and execute trades.</p>
        </div>
        <div className="flex flex-wrap gap-4">
          <button 
            onClick={() => navigate('/dashboard/stocks')} 
            className="inline-flex items-center gap-2 border border-[#333] bg-[#121212] px-6 py-2.5 text-xs font-bold uppercase tracking-widest text-zinc-300 hover:text-[#d4af37] hover:border-[#d4af37] transition-colors"
          >
            <ArrowLeft size={14} /> Directory
          </button>
          <button 
            onClick={loadStock} 
            className="inline-flex items-center gap-2 bg-[#d4af37] text-black px-6 py-2.5 text-xs font-bold uppercase tracking-widest hover:bg-white transition-colors"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> {loading ? 'Syncing...' : 'Sync Feed'}
          </button>
        </div>
      </div>

      {message && (
        <div className="border-l-2 border-[#d4af37] bg-[#d4af37]/10 p-4">
          <p className="text-sm text-[#d4af37] uppercase tracking-widest font-semibold">{message}</p>
        </div>
      )}

      {loading ? (
        <div className="border border-[#1e1e1e] bg-[#0a0a0a] p-12 text-center text-xs uppercase tracking-widest text-zinc-500 animate-pulse">
          Establishing secure link to asset datastream...
        </div>
      ) : stock ? (
        <>
          <section className="grid gap-8 xl:grid-cols-[1.4fr_0.8fr]">
            <div className="border border-[#1e1e1e] bg-[#0a0a0a] p-8">
              <div className="mb-8 flex flex-col justify-between gap-6 sm:flex-row sm:items-start border-b border-[#1e1e1e] pb-6">
                <div>
                  <div className="flex items-center gap-4">
                    <h2 className="text-5xl font-serif text-white">{stock.symbol}</h2>
                    <StockBadge value={stock.change} />
                  </div>
                  <p className="mt-2 text-xs uppercase tracking-widest text-zinc-500">{stock.name}</p>
                </div>
                <button 
                  onClick={toggleWatchlist} 
                  className={`inline-flex items-center gap-2 px-6 py-3 text-xs font-bold uppercase tracking-widest border transition-colors ${
                    isInWatchlist 
                      ? 'border-[#d4af37] bg-[#d4af37]/10 text-[#d4af37] hover:bg-[#d4af37]/20' 
                      : 'border-[#333] bg-[#121212] text-zinc-400 hover:text-[#d4af37] hover:border-[#d4af37]'
                  }`}
                >
                  <Heart size={14} fill={isInWatchlist ? 'currentColor' : 'none'} /> 
                  {isInWatchlist ? 'Tracked' : 'Track Asset'}
                </button>
              </div>
              <div className="h-[400px]">
                <StockPriceChart price={stock.price} change={stock.change} />
              </div>
            </div>

            <aside className="border border-[#1e1e1e] bg-[#0a0a0a] p-8 flex flex-col justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Live Quote</p>
                <p className="mt-2 text-5xl font-serif text-white">₹{stock.price.toLocaleString('en-IN')}</p>
                <p className={`mt-4 text-sm font-bold tracking-widest ${stock.change >= 0 ? 'text-[#d4af37]' : 'text-red-500'}`}>
                  {stock.absoluteChange >= 0 ? '+' : ''}{stock.absoluteChange.toFixed(2)} ({stock.change >= 0 ? '+' : ''}{stock.change}%)
                </p>

                <div className="mt-10 grid gap-4 border-t border-[#1e1e1e] pt-8">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[10px] uppercase tracking-widest text-zinc-500">Previous close</span>
                    <span className="font-light text-white">₹{stock.previousClose.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[10px] uppercase tracking-widest text-zinc-500">24h Volume</span>
                    <span className="font-light text-white">{stock.volume}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[10px] uppercase tracking-widest text-zinc-500">Sector</span>
                    <span className="font-light text-white">{stock.sector}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[10px] uppercase tracking-widest text-zinc-500">Feed Source</span>
                    <span className={`font-bold tracking-widest text-[10px] uppercase ${stock.source === 'ALPHA_VANTAGE' ? 'text-[#d4af37]' : 'text-zinc-400'}`}>
                      {stock.source === 'ALPHA_VANTAGE' ? 'Live API' : 'Cached Databank'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm mt-4 pt-4 border-t border-[#1e1e1e]">
                    <span className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-zinc-500">
                      <Wallet size={14} /> System Liquidity
                    </span>
                    <span className="font-serif text-[#d4af37] text-lg">₹{walletBalance.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              <div className="mt-10 grid grid-cols-2 gap-4">
                <button 
                  onClick={() => setTradeModal({ stock, type: 'BUY' })} 
                  className="bg-[#d4af37] text-black px-4 py-4 text-xs font-bold uppercase tracking-widest hover:bg-white transition-colors"
                >
                  Execute Buy
                </button>
                <button 
                  onClick={() => setTradeModal({ stock, type: 'SELL' })} 
                  className="border border-red-500/50 bg-red-950/20 text-red-500 px-4 py-4 text-xs font-bold uppercase tracking-widest hover:bg-red-500 hover:text-white transition-colors"
                >
                  Execute Sell
                </button>
              </div>
            </aside>
          </section>

          <section className="border border-[#1e1e1e] bg-[#0a0a0a]">
            <div className="flex flex-col justify-between gap-4 border-b border-[#1e1e1e] bg-[#050505] p-8 sm:flex-row sm:items-center">
              <div className="flex items-center gap-6">
                <div className="grid h-16 w-16 place-items-center border border-[#d4af37] bg-[#121212] text-[#d4af37]">
                  <Newspaper size={24} strokeWidth={1.5} />
                </div>
                <div>
                  <h2 className="text-2xl font-serif text-white">Live Intelligence Feed</h2>
                  <p className="mt-2 text-xs font-light uppercase tracking-widest text-zinc-500">Market coverage and sentiment analysis for {stock.symbol}.</p>
                </div>
              </div>
              <button 
                onClick={loadNews} 
                disabled={newsLoading} 
                className="inline-flex items-center justify-center gap-2 border border-[#333] bg-[#121212] px-6 py-3 text-xs font-bold uppercase tracking-widest text-zinc-300 hover:text-[#d4af37] hover:border-[#d4af37] transition-colors disabled:opacity-50"
              >
                <RefreshCw size={14} className={newsLoading ? 'animate-spin' : ''} /> {newsLoading ? 'Polling...' : 'Sync Feed'}
              </button>
            </div>

            <div className="p-8">
              {newsLoading && (
                <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
                  {[1, 2, 3, 4].map((item) => (
                    <div key={item} className="border border-[#1e1e1e] bg-[#121212] p-6">
                      <div className="h-32 animate-pulse bg-[#1e1e1e]" />
                      <div className="mt-6 h-4 w-3/4 animate-pulse bg-[#1e1e1e]" />
                      <div className="mt-4 h-3 w-full animate-pulse bg-[#1e1e1e]" />
                      <div className="mt-3 h-3 w-2/3 animate-pulse bg-[#1e1e1e]" />
                    </div>
                  ))}
                </div>
              )}

              {!newsLoading && newsMessage && (
                <p className="border border-amber-500/30 bg-amber-500/10 px-6 py-4 text-xs font-bold uppercase tracking-widest text-amber-500 text-center">
                  {newsMessage}
                </p>
              )}

              {!newsLoading && news.length > 0 && (
                <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
                  {news.map((item) => {
                    const sentiment = item.sentimentLabel || 'Neutral';
                    const sentimentClass = sentiment.toLowerCase().includes('bull')
                      ? 'border-[#d4af37]/30 text-[#d4af37]'
                      : sentiment.toLowerCase().includes('bear')
                        ? 'border-red-500/30 text-red-500'
                        : 'border-zinc-700 text-zinc-400';

                    return (
                      <a
                        key={`${item.url}-${item.publishedAt}`}
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="group flex min-h-full flex-col overflow-hidden border border-[#1e1e1e] bg-[#121212] transition-colors hover:border-[#d4af37]"
                      >
                        {item.bannerImage ? (
                          <img src={item.bannerImage} alt="" className="h-40 w-full object-cover grayscale opacity-80 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-500" loading="lazy" />
                        ) : (
                          <div className="grid h-40 place-items-center bg-[#050505] text-zinc-600 border-b border-[#1e1e1e]">
                            <Newspaper size={32} strokeWidth={1} />
                          </div>
                        )}
                        <div className="flex flex-1 flex-col p-6">
                          <div className="flex items-center justify-between gap-3 border-b border-[#1e1e1e] pb-4 mb-4">
                            <span className="truncate text-[10px] font-bold uppercase tracking-widest text-[#d4af37]">
                              {item.source || item.sourceDomain || 'System Feed'}
                            </span>
                            <span className={`shrink-0 border px-2 py-1 text-[9px] font-bold uppercase tracking-widest ${sentimentClass}`}>
                              {sentiment}
                            </span>
                          </div>
                          <h3 className="line-clamp-3 text-lg font-serif leading-snug text-white group-hover:text-[#d4af37] transition-colors">
                            {item.title}
                          </h3>
                          <p className="mt-3 line-clamp-3 text-xs font-light leading-relaxed text-zinc-400">
                            {item.summary}
                          </p>
                          <div className="mt-auto flex items-center justify-between gap-3 pt-6 text-[10px] uppercase tracking-widest font-bold text-zinc-600">
                            <span>{formatNewsDate(item.publishedAt)}</span>
                            <span className="inline-flex items-center gap-1 group-hover:text-[#d4af37] transition-colors">
                              Access <ExternalLink size={12} />
                            </span>
                          </div>
                        </div>
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          <section className="border border-[#1e1e1e] bg-[#0a0a0a]">
            <div className="flex flex-col justify-between gap-6 border-b border-[#1e1e1e] bg-[#050505] p-8 sm:flex-row sm:items-center">
              <div className="flex items-center gap-6">
                <div className="grid h-16 w-16 place-items-center border border-[#d4af37] bg-[#121212] text-[#d4af37]">
                  <Bot size={24} strokeWidth={1.5} />
                </div>
                <div>
                  <h2 className="text-2xl font-serif text-white">Algorithmic Datacore</h2>
                  <p className="mt-2 text-xs font-light uppercase tracking-widest text-zinc-500">Structured telemetry generated from quote, sector, and volume matrix.</p>
                </div>
              </div>
              <button
                onClick={generateAiAnalysis}
                disabled={aiLoading}
                className="inline-flex items-center justify-center gap-2 bg-[#d4af37] text-black px-6 py-3 text-xs font-bold uppercase tracking-widest disabled:opacity-50 hover:bg-white transition-colors"
              >
                <Sparkles size={14} /> {aiLoading ? 'Processing...' : aiAnalysis ? 'Regenerate Datacore' : 'Initialize Analysis'}
              </button>
            </div>

            <div className="p-8">
              {!aiAnalysis && !aiLoading && (
                <div className="grid gap-6 md:grid-cols-3">
                  {[
                    { icon: Zap, title: 'Momentum Read', text: 'Algorithm interprets price action and localized trend strength.' },
                    { icon: ShieldAlert, title: 'Risk Parameters', text: 'Identifies practical structural risks within the asset.' },
                    { icon: Target, title: 'Forward Watch', text: 'Converts raw market data into institutional next-step signals.' },
                  ].map(({ icon: Icon, title, text }) => (
                    <div key={title} className="border border-[#1e1e1e] bg-[#121212] p-6 hover:border-[#333] transition-colors">
                      <Icon className="text-[#d4af37] mb-6" size={24} strokeWidth={1.5} />
                      <h3 className="font-serif text-xl text-white mb-2">{title}</h3>
                      <p className="text-xs font-light leading-relaxed text-zinc-400">{text}</p>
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

              {aiAnalysis && parsedAnalysis && (
                <div>
                  <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center border-b border-[#1e1e1e] pb-6">
                    <div className="flex flex-wrap gap-4">
                      <span className="border border-[#d4af37]/30 bg-[#d4af37]/5 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#d4af37]">Engine: {aiAnalysis.model}</span>
                      <span className={`border px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${parsedAnalysis.sentiment === 'Bullish' ? 'border-[#d4af37]/30 text-[#d4af37]' : parsedAnalysis.sentiment === 'Bearish' ? 'border-red-500/30 text-red-500' : 'border-zinc-700 text-zinc-400'}`}>
                        Bias: {parsedAnalysis.sentiment || 'Neutral'}
                      </span>
                      <span className="border border-zinc-700 bg-zinc-900 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-zinc-400">Simulation Only</span>
                    </div>
                    <span className="inline-flex items-center gap-2 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                      <Gauge size={14} /> Confidence Threshold: {parsedAnalysis.confidence || 'Standard'}
                    </span>
                  </div>

                  <div className="grid gap-6 xl:grid-cols-2">
                    <div className="border border-[#1e1e1e] bg-[#121212] p-8">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#d4af37]">Telemetry Summary</p>
                      <p className="mt-4 text-xl font-serif leading-relaxed text-white">{parsedAnalysis.summary}</p>
                    </div>
                    <div className="border border-[#1e1e1e] bg-[#121212] p-8">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#d4af37]">Momentum Profile</p>
                      <p className="mt-4 text-sm font-light leading-relaxed text-zinc-300">{parsedAnalysis.momentum}</p>
                    </div>
                  </div>

                  <div className="mt-6 grid gap-6 md:grid-cols-2">
                    <div className="border border-red-900/30 bg-[#121212] p-8">
                      <div className="flex items-center gap-3 border-b border-[#333] pb-4 mb-6">
                        <ShieldAlert className="text-red-500" size={18} strokeWidth={1.5} />
                        <h3 className="font-serif text-lg text-red-500">Identified Risks</h3>
                      </div>
                      <div className="flex flex-wrap gap-3">
                        {(parsedAnalysis.risks || []).map((risk) => (
                          <span key={risk} className="border border-red-900 bg-red-950/20 px-4 py-2 text-[10px] uppercase tracking-widest text-red-200">{risk}</span>
                        ))}
                      </div>
                    </div>
                    <div className="border border-[#d4af37]/30 bg-[#121212] p-8">
                      <div className="flex items-center gap-3 border-b border-[#333] pb-4 mb-6">
                        <Target className="text-[#d4af37]" size={18} strokeWidth={1.5} />
                        <h3 className="font-serif text-lg text-[#d4af37]">Forward Trajectory</h3>
                      </div>
                      <div className="grid gap-3">
                        {(parsedAnalysis.watchNext || []).map((signal) => (
                          <div key={signal} className="border border-[#333] bg-[#0a0a0a] px-4 py-3 text-xs font-light text-zinc-300">{signal}</div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <p className="mt-8 border border-zinc-800 bg-zinc-900 px-6 py-4 text-[10px] uppercase tracking-widest text-zinc-500 text-center">
                    {parsedAnalysis.disclaimer}
                  </p>
                </div>
              )}

              {aiAnalysis && !parsedAnalysis && (
                <div>
                  <div className="mb-6 flex flex-wrap gap-4 border-b border-[#333] pb-6">
                    <p className="border border-[#d4af37]/30 bg-[#d4af37]/5 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#d4af37]">Engine: {aiAnalysis.model}</p>
                    <p className="border border-zinc-700 bg-zinc-900 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-zinc-400">Simulation Only</p>
                  </div>
                  <div className="border border-[#1e1e1e] bg-[#121212] p-8 space-y-4">
                    {analysisLines.map((line, index) => (
                      <p key={`${line}-${index}`} className="text-sm font-light leading-relaxed text-zinc-300">{line.replaceAll('#', '').replaceAll('*', '')}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="grid gap-6 md:grid-cols-3">
            {[
              { icon: Building2, title: 'Entity Registry', text: stock.name },
              { icon: ShieldCheck, title: 'Market Trajectory', text: stock.trend },
              { icon: Wallet, title: 'Last System Update', text: stock.latestTradingDay === 'Database fallback' ? 'Archived Quote' : stock.latestTradingDay || 'Unavailable' },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="border border-[#1e1e1e] bg-[#0a0a0a] p-8 hover:border-[#333] transition-colors">
                <Icon className="text-[#d4af37] mb-6" size={24} strokeWidth={1.5} />
                <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-2">{title}</p>
                <p className="font-serif text-xl text-white">{text}</p>
              </div>
            ))}
          </section>
        </>
      ) : (
        <div className="border border-[#1e1e1e] bg-[#0a0a0a] p-12 text-center font-serif text-xl text-zinc-500">Asset parameter not found in active directory.</div>
      )}

      <TradeModal
        stock={tradeModal?.stock}
        type={tradeModal?.type}
        walletBalance={walletBalance}
        loading={orderLoading}
        onClose={() => setTradeModal(null)}
        onConfirm={placeOrder}
      />
    </div>
  );
}