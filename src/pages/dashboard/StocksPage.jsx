import { Heart, RefreshCw, Search, SlidersHorizontal, Wallet } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import StockBadge from '../../components/StockBadge';
import Skeleton from '../../components/Skeleton';
import TradeModal from '../../components/TradeModal';
import { stocks as fallbackStocks } from '../../assets/marketData';
import { stockService } from '../../services/stockService';
import { tradingService } from '../../services/tradingService';
import { sessionService } from '../../services/sessionService';
import { watchlistService } from '../../services/watchlistService';
import { authService } from '../../services/authService';

function normalizeStock(stock) {
  const current = Number(stock.currentPrice ?? stock.price ?? 0);
  const previous = Number(stock.previousClose ?? current);
  const change = Number(stock.changePercentage ?? (previous > 0 ? (((current - previous) / previous) * 100).toFixed(2) : stock.change ?? 0));

  return {
    symbol: stock.stockSymbol ?? stock.symbol,
    name: stock.companyName ?? stock.name,
    price: current,
    change,
    volume: stock.volume ? Number(stock.volume).toLocaleString('en-IN') : '2.1M',
    sector: stock.sector ?? 'Market',
    source: stock.source ?? 'DATABASE',
    latestTradingDay: stock.latestTradingDay,
  };
}

export default function StocksPage() {
  const navigate = useNavigate();
  const [stockRows, setStockRows] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [watchlist, setWatchlist] = useState([]);
  const [tradeModal, setTradeModal] = useState(null);
  const [orderLoading, setOrderLoading] = useState(false);
  const [walletBalance, setWalletBalance] = useState(sessionService.getWalletBalance());

  const visibleStocks = useMemo(() => {
    const normalized = stockRows.map(normalizeStock);
    if (!query.trim()) {
      return normalized;
    }

    return normalized.filter((stock) =>
      `${stock.symbol} ${stock.name} ${stock.sector}`.toLowerCase().includes(query.toLowerCase()),
    );
  }, [stockRows, query]);

  const loadStocks = async () => {
    setLoading(true);
    setMessage('');

    try {
      const response = await stockService.getLive();
      setStockRows(response.data.length ? response.data : fallbackStocks);
    } catch (error) {
      setStockRows(fallbackStocks);
      setMessage('Live API not reachable or rate limit hit, displaying archived datacore.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStocks();
    loadWatchlist();
    refreshWallet();
  }, []);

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

  const seedStocks = async () => {
    try {
      const response = await stockService.addSamples();
      setMessage(response.data);
      await loadStocks();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to seed system registry.');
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
      setMessage(error.response?.data?.message || `${tradeModal.type} order failed. Verify clearance and liquidity.`);
    } finally {
      setOrderLoading(false);
    }
  };

  const toggleWatchlist = async (stock) => {
    try {
      if (watchlist.includes(stock.symbol)) {
        const response = await watchlistService.remove(stock.symbol);
        setWatchlist(watchlist.filter((symbol) => symbol !== stock.symbol));
        setMessage(response.data);
      } else {
        const response = await watchlistService.add(stock.symbol);
        setWatchlist([...watchlist, stock.symbol]);
        setMessage(response.data);
      }
    } catch (error) {
      setMessage(error.response?.data?.message || 'Authentication required to modify watch priorities.');
    }
  };

  const stopCardNavigation = (event) => {
    event.stopPropagation();
  };

  return (
    <div className="space-y-8 font-sans text-white">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#1e1e1e]">
        <div>
          <h1 className="text-4xl font-serif tracking-wide">Market Directory</h1>
          <p className="text-sm text-zinc-500 mt-2 font-light">Search, compare, and act on market opportunities across the active registry.</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="hidden items-center gap-2 border border-[#333] bg-[#121212] px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-zinc-300 sm:flex">
            <Wallet size={14} className="text-[#d4af37]" /> 
            <span className="font-serif text-sm">₹{walletBalance.toLocaleString('en-IN')}</span>
          </div>
          <button 
            onClick={loadStocks} 
            className="inline-flex items-center gap-2 bg-[#d4af37] text-black px-6 py-2.5 text-xs font-bold uppercase tracking-widest hover:bg-white transition-colors"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> {loading ? 'Syncing...' : 'Sync Feed'}
          </button>
          <button className="inline-flex items-center gap-2 border border-[#333] bg-[#121212] px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-zinc-300 hover:text-[#d4af37] hover:border-[#d4af37] transition-colors">
            <SlidersHorizontal size={14} /> Filters
          </button>
        </div>
      </div>

      <div className="flex items-center gap-4 border border-[#333] bg-[#121212] px-6 py-4 focus-within:border-[#d4af37] transition-colors">
        <Search className="text-zinc-500" size={18} />
        <input 
          className="w-full bg-transparent text-sm text-white outline-none placeholder:text-zinc-600 uppercase tracking-widest" 
          placeholder="Search Registry by Symbol, Entity, or Sector" 
          value={query} 
          onChange={(event) => setQuery(event.target.value)} 
        />
      </div>

      {message && (
        <div className="flex flex-col gap-4 border-l-2 border-[#d4af37] bg-[#d4af37]/10 p-5 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm text-[#d4af37] uppercase tracking-widest font-semibold">{message}</span>
          <button 
            onClick={seedStocks} 
            className="border border-[#d4af37] px-4 py-2 text-[10px] uppercase tracking-widest font-bold text-[#d4af37] hover:bg-[#d4af37] hover:text-black transition-colors"
          >
            Inject Samples
          </button>
        </div>
      )}

      {loading && (
        <div className="grid gap-6 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 border border-[#1e1e1e] bg-[#0a0a0a] animate-pulse"></div>
          ))}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {visibleStocks.map((stock) => (
          <article
            key={stock.symbol}
            onClick={() => navigate(`/dashboard/stocks/${stock.symbol}`)}
            className="group flex flex-col justify-between cursor-pointer border border-[#1e1e1e] bg-[#0a0a0a] p-6 hover:border-[#d4af37] transition-colors relative overflow-hidden"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#1e1e1e] pb-4 mb-4">
              <div>
                <h2 className="text-3xl font-serif text-white group-hover:text-[#d4af37] transition-colors">{stock.symbol}</h2>
                <p className="mt-1 text-[10px] uppercase tracking-widest text-zinc-500 line-clamp-1">{stock.name}</p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <button 
                  onClick={(event) => { stopCardNavigation(event); toggleWatchlist(stock); }} 
                  className="p-1 transition-colors" 
                  aria-label="Toggle watchlist"
                >
                  <Heart 
                    size={18} 
                    className={watchlist.includes(stock.symbol) ? 'text-[#d4af37]' : 'text-zinc-600 hover:text-white'} 
                    fill={watchlist.includes(stock.symbol) ? 'currentColor' : 'none'} 
                  />
                </button>
                <StockBadge value={stock.change} />
              </div>
            </div>

            <div className="flex items-end justify-between mb-6">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-1">Live Quote</p>
                <p className="text-2xl font-serif text-white">₹{stock.price.toLocaleString('en-IN')}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-widest text-zinc-400">Vol: {stock.volume}</p>
                <p className={`mt-1 text-[9px] font-bold uppercase tracking-widest ${stock.source === 'ALPHA_VANTAGE' ? 'text-[#d4af37]' : 'text-zinc-600'}`}>
                  {stock.source === 'ALPHA_VANTAGE' ? 'API Active' : 'Cached Data'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-[#1e1e1e] pt-6" onClick={stopCardNavigation}>
              <button 
                onClick={() => setTradeModal({ stock, type: 'BUY' })} 
                className="border border-[#333] bg-[#121212] px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-zinc-300 hover:bg-[#d4af37] hover:text-black hover:border-[#d4af37] transition-colors"
              >
                Buy
              </button>
              <button 
                onClick={() => setTradeModal({ stock, type: 'SELL' })} 
                className="border border-red-900/30 bg-red-950/20 px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-red-500 hover:bg-red-500 hover:text-white transition-colors"
              >
                Sell
              </button>
            </div>
          </article>
        ))}
      </div>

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