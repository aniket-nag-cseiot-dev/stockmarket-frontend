import { Heart, RefreshCw, Wallet } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import PageHeader from '../../components/PageHeader';
import StockBadge from '../../components/StockBadge';
import Skeleton from '../../components/Skeleton';
import TradeModal from '../../components/TradeModal';
import { authService } from '../../services/authService';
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
    change,
    volume: stock.volume ? Number(stock.volume).toLocaleString('en-IN') : '2.1M',
    sector: stock.sector ?? 'Market',
    source: stock.source ?? 'DATABASE',
  };
}

export default function WatchlistPage() {
  const [stocks, setStocks] = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [tradeModal, setTradeModal] = useState(null);
  const [orderLoading, setOrderLoading] = useState(false);
  const [walletBalance, setWalletBalance] = useState(sessionService.getWalletBalance());

  const watchlistStocks = useMemo(() => {
    const symbols = watchlist.map((item) => item.stockSymbol);
    return stocks.map(normalizeStock).filter((stock) => symbols.includes(stock.symbol));
  }, [stocks, watchlist]);

  const loadData = async () => {
    setLoading(true);
    setMessage('');

    try {
      const [stocksResponse, watchlistResponse] = await Promise.all([
        stockService.getLive(),
        watchlistService.getAll(),
      ]);
      setStocks(stocksResponse.data);
      setWatchlist(watchlistResponse.data);
      await refreshWallet();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Authentication required to synchronize target assets.');
    } finally {
      setLoading(false);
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
    loadData();
  }, []);

  const removeFromWatchlist = async (stock) => {
    try {
      const response = await watchlistService.remove(stock.symbol);
      setWatchlist(watchlist.filter((item) => item.stockSymbol !== stock.symbol));
      setMessage(response.data);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to remove asset from priority tracking.');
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

  return (
    <div className="space-y-8 font-sans text-white">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#1e1e1e]">
        <div>
          <h1 className="text-4xl font-serif tracking-wide">Target Watchlist</h1>
          <p className="text-sm text-zinc-500 mt-2 font-light">Monitor priority assets isolated from the broader market registry.</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="hidden items-center gap-2 border border-[#333] bg-[#121212] px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-zinc-300 sm:flex">
            <Wallet size={14} className="text-[#d4af37]" /> 
            <span className="font-serif text-sm">₹{walletBalance.toLocaleString('en-IN')}</span>
          </div>
          <button 
            onClick={loadData} 
            className="inline-flex items-center gap-2 bg-[#d4af37] text-black px-6 py-2.5 text-xs font-bold uppercase tracking-widest hover:bg-white transition-colors"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> {loading ? 'Syncing...' : 'Sync Targets'}
          </button>
        </div>
      </div>

      {message && (
        <div className="border-l-2 border-[#d4af37] bg-[#d4af37]/10 p-4">
          <p className="text-sm text-[#d4af37] uppercase tracking-widest font-semibold">{message}</p>
        </div>
      )}

      {loading && (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 border border-[#1e1e1e] bg-[#0a0a0a] animate-pulse"></div>
          ))}
        </div>
      )}

      {!loading && watchlistStocks.length === 0 ? (
        <section className="border border-dashed border-[#333] bg-[#050505] p-16 text-center flex flex-col items-center">
          <div className="grid h-20 w-20 place-items-center border border-[#1e1e1e] bg-[#121212] text-zinc-600 mb-6">
            <Heart size={32} strokeWidth={1} />
          </div>
          <h2 className="text-2xl font-serif text-white">No Priority Assets Detected</h2>
          <p className="mt-4 text-xs font-light uppercase tracking-widest text-zinc-500 max-w-md mx-auto">
            Navigate to the market directory and designate assets for monitoring to populate this telemetry view.
          </p>
        </section>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {watchlistStocks.map((stock) => (
            <article 
              key={stock.symbol} 
              className="group flex flex-col justify-between border border-[#1e1e1e] bg-[#0a0a0a] p-6 hover:border-[#d4af37] transition-colors relative overflow-hidden"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#1e1e1e] pb-4 mb-4">
                <div>
                  <h2 className="text-3xl font-serif text-white group-hover:text-[#d4af37] transition-colors">{stock.symbol}</h2>
                  <p className="mt-1 text-[10px] uppercase tracking-widest text-zinc-500 line-clamp-1">{stock.name}</p>
                </div>
                <StockBadge value={stock.change} />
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
              
              <div className="grid grid-cols-[1fr_1fr_auto] gap-3 border-t border-[#1e1e1e] pt-6">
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
                <button 
                  onClick={() => removeFromWatchlist(stock)} 
                  className="border border-[#333] bg-[#121212] px-4 py-2.5 text-[#d4af37] hover:bg-red-950/20 hover:text-red-500 hover:border-red-900/50 transition-colors flex items-center justify-center" 
                  aria-label="Remove from watchlist"
                >
                  <Heart size={16} fill="currentColor" />
                </button>
              </div>
            </article>
          ))}
        </div>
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