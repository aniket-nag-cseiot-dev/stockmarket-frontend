import { Activity, BadgeIndianRupee, BriefcaseBusiness, TrendingUp } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import MetricCard from '../../components/MetricCard';
import PageHeader from '../../components/PageHeader';
import StockBadge from '../../components/StockBadge';
import PortfolioLineChart from '../../components/charts/PortfolioLineChart';
import { stocks as fallbackStocks, transactions as fallbackTransactions } from '../../assets/marketData';
import { portfolioService } from '../../services/portfolioService';
import { stockService } from '../../services/stockService';
import { transactionService } from '../../services/transactionService';
import { sessionService } from '../../services/sessionService';

const formatMoney = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

function normalizeStock(stock) {
  const current = Number(stock.currentPrice ?? stock.price ?? 0);
  const previous = Number(stock.previousClose ?? current);
  const change = previous > 0 ? Number((((current - previous) / previous) * 100).toFixed(2)) : Number(stock.change ?? 0);

  return {
    symbol: stock.stockSymbol ?? stock.symbol,
    name: stock.companyName ?? stock.name,
    price: current,
    change,
    sector: stock.sector ?? 'Market',
  };
}

export default function DashboardOverview() {
  const [portfolio, setPortfolio] = useState(null);
  const [stockRows, setStockRows] = useState(fallbackStocks);
  const [transactionRows, setTransactionRows] = useState(fallbackTransactions);

  useEffect(() => {
    const email = sessionService.getEmail();

    portfolioService.getByEmail(email).then((response) => setPortfolio(response.data)).catch(() => {});
    stockService.getAll().then((response) => {
      if (response.data.length) {
        setStockRows(response.data);
      }
    }).catch(() => {});
    transactionService.getByEmail(email).then((response) => setTransactionRows(response.data)).catch(() => {});
  }, []);

  const stocks = useMemo(() => stockRows.map(normalizeStock), [stockRows]);
  const transactions = transactionRows.map((txn) => ({
    id: txn.id,
    stock: txn.stockSymbol ?? txn.stock,
    type: txn.transactionType ? `${txn.transactionType.charAt(0)}${txn.transactionType.slice(1).toLowerCase()}` : txn.type,
    qty: txn.quantity ?? txn.qty,
    amount: txn.totalAmount ? `₹${Number(txn.totalAmount).toLocaleString('en-IN')}` : txn.amount,
    status: txn.status ? `${txn.status.charAt(0)}${txn.status.slice(1).toLowerCase()}` : txn.status,
  }));

  return (
    <div className="space-y-8 font-sans text-white">
      <PageHeader 
        title="Command Center" 
        subtitle="Track portfolio equity, market momentum, watchlists, and recent activity from the terminal." 
      />
      
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total Equity" value={formatMoney(portfolio?.currentValue)} change={`${Number(portfolio?.profitLossPercentage || 0).toFixed(2)}%`} icon={BriefcaseBusiness} />
        <MetricCard label="Total P/L" value={formatMoney(portfolio?.profitLoss)} change={`${Number(portfolio?.profitLossPercentage || 0).toFixed(2)}%`} trend={Number(portfolio?.profitLoss || 0) >= 0 ? 'up' : 'down'} icon={TrendingUp} />
        <MetricCard label="Invested Capital" value={formatMoney(portfolio?.investedValue)} change="+Secured" icon={BadgeIndianRupee} />
        <MetricCard label="Active Positions" value={portfolio?.holdings?.length ?? 0} change="+Live" icon={Activity} />
      </div>

      <div className="mt-8 grid gap-8 xl:grid-cols-[1.55fr_0.9fr]">
        <section className="border border-[#1e1e1e] bg-[#0a0a0a] p-8">
          <div className="mb-8 flex items-center justify-between border-b border-[#1e1e1e] pb-4">
            <div>
              <h2 className="text-2xl font-serif text-white">Performance Telemetry</h2>
              <p className="text-[10px] uppercase tracking-widest text-zinc-500 mt-1">Portfolio value vs market momentum</p>
            </div>
            <span className="border border-[#d4af37]/30 bg-[#d4af37]/10 px-3 py-1.5 text-[10px] uppercase tracking-widest font-bold text-[#d4af37]">Outperforming</span>
          </div>
          {/* Note: PortfolioLineChart remains logically the same, but sits in this sharp dark container */}
          <div className="h-[300px] w-full">
            <PortfolioLineChart />
          </div>
        </section>

        <section className="border border-[#1e1e1e] bg-[#0a0a0a] p-8">
          <h2 className="text-2xl font-serif text-white mb-8 border-b border-[#1e1e1e] pb-4">Watchlist</h2>
          <div className="space-y-2">
            {stocks.slice(0, 5).map((stock) => (
              <div key={stock.symbol} className="flex items-center justify-between border-b border-[#1e1e1e] py-4 last:border-0 hover:bg-[#121212] px-2 transition-colors">
                <div>
                  <p className="font-serif text-lg text-white">{stock.symbol}</p>
                  <p className="text-[10px] uppercase tracking-widest text-zinc-500">{stock.name}</p>
                </div>
                <div className="text-right flex flex-col items-end gap-1">
                  <p className="font-light text-white text-base">₹{stock.price.toLocaleString('en-IN')}</p>
                  <StockBadge value={stock.change} />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="mt-8 grid gap-8 xl:grid-cols-2">
        <section className="border border-[#1e1e1e] bg-[#0a0a0a] p-8">
          <h2 className="text-2xl font-serif text-white mb-8 border-b border-[#1e1e1e] pb-4">Recent Ledger Activity</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#1e1e1e]">
                  <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Instrument</th>
                  <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Action</th>
                  <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal text-right">Size</th>
                  <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal text-right">Value</th>
                  <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.slice(0, 4).map((txn) => (
                  <tr key={txn.id} className="border-b border-[#1e1e1e] hover:bg-[#121212] transition-colors last:border-0">
                    <td className="py-5 font-serif text-base text-white">{txn.stock}</td>
                    <td className="py-5">
                      <span className={`text-[10px] uppercase tracking-widest font-bold ${txn.type === 'Buy' ? 'text-[#d4af37]' : 'text-red-500'}`}>
                        {txn.type}
                      </span>
                    </td>
                    <td className="py-5 font-light text-right">{txn.qty}</td>
                    <td className="py-5 font-light text-white text-right">{txn.amount}</td>
                    <td className="py-5 text-right">
                      <span className="border border-[#d4af37]/30 text-[#d4af37] px-2 py-1 text-[10px] uppercase tracking-widest font-bold">
                        {txn.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="border border-[#1e1e1e] bg-[#0a0a0a] p-8">
          <h2 className="text-2xl font-serif text-white mb-8 border-b border-[#1e1e1e] pb-4">Market Movers</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {stocks.map((stock) => (
              <div key={stock.symbol} className="border border-[#1e1e1e] bg-[#121212] p-5 hover:border-[#333] transition-colors">
                <div className="flex items-start justify-between mb-2">
                  <p className="font-serif text-xl text-white">{stock.symbol}</p>
                  <StockBadge value={stock.change} />
                </div>
                <p className="text-[10px] uppercase tracking-widest text-zinc-500">{stock.sector}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}