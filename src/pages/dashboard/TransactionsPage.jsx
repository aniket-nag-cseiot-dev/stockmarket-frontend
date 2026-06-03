import { ArrowDownLeft, ArrowUpRight, CalendarClock, ChevronLeft, ChevronRight, Download, Filter, Hash, IndianRupee, Package, ReceiptText, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import PageHeader from '../../components/PageHeader';
import { transactions as fallbackTransactions } from '../../assets/marketData';
import { transactionService } from '../../services/transactionService';

const statusClass = {
  Completed: 'border-[#d4af37]/30 text-[#d4af37]',
  Pending: 'border-amber-500/30 text-amber-500',
  Failed: 'border-red-500/30 text-red-500',
};

const formatMoney = (value) => {
  if (typeof value === 'string') {
    return value;
  }

  return `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
};

const titleCase = (value) => {
  if (!value) {
    return '';
  }

  const normalized = String(value).toLowerCase();
  return `${normalized.charAt(0).toUpperCase()}${normalized.slice(1)}`;
};

const parseAmount = (amount) => Number(String(amount || 0).replace(/[₹,\s]/g, '')) || 0;

function normalizeTransaction(txn) {
  const type = titleCase(txn.transactionType ?? txn.type);
  const rawAmount = txn.totalAmount ?? txn.amount;
  const totalAmount = typeof rawAmount === 'string' ? parseAmount(rawAmount) : Number(rawAmount || 0);
  const quantity = Number(txn.quantity ?? txn.qty ?? 0);
  const price = txn.price ?? (quantity > 0 && totalAmount > 0 ? totalAmount / quantity : 0);
  const stockSymbol = txn.stockSymbol ?? txn.stock;

  return {
    id: typeof txn.id === 'number' ? `TXN-${txn.id}` : txn.id,
    stock: stockSymbol,
    companyName: txn.companyName ?? stockSymbol,
    type,
    qty: quantity,
    price,
    totalAmount,
    amountLabel: formatMoney(rawAmount),
    status: titleCase(txn.status) || 'Completed',
    date: txn.transactionDate ? new Date(txn.transactionDate).toLocaleString('en-IN') : txn.date,
    timestamp: txn.transactionDate ?? txn.date,
    walletImpact: type === 'Buy' ? -totalAmount : totalAmount,
  };
}

function DetailItem({ icon: Icon, label, value, accent = false }) {
  return (
    <div className="border border-[#1e1e1e] bg-[#121212] p-6 hover:border-[#333] transition-colors">
      <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-4">
        <Icon size={16} className={accent ? 'text-[#d4af37]' : 'text-zinc-600'} strokeWidth={1.5} />
        {label}
      </div>
      <p className="break-words text-xl font-serif text-white">{value}</p>
    </div>
  );
}

function TransactionDetailModal({ transaction, onClose }) {
  if (!transaction) {
    return null;
  }

  const isBuy = transaction.type === 'Buy';
  const impactClass = transaction.walletImpact < 0 ? 'border-red-900/50 bg-red-950/10' : 'border-[#d4af37]/30 bg-[#d4af37]/5';
  const impactTextClass = transaction.walletImpact < 0 ? 'text-red-500' : 'text-[#d4af37]';

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 px-4 py-6 backdrop-blur-md">
      <div className="w-full max-w-3xl overflow-hidden border border-[#1e1e1e] bg-[#0a0a0a] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#1e1e1e] bg-[#050505] p-8">
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <span className={`inline-flex items-center gap-2 border px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${isBuy ? 'border-[#d4af37]/30 text-[#d4af37]' : 'border-red-500/30 text-red-500'}`}>
                {isBuy ? <ArrowDownLeft size={14} /> : <ArrowUpRight size={14} />}
                {transaction.type} Order
              </span>
              <span className={`border px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${statusClass[transaction.status] || 'border-[#333] text-zinc-400'}`}>
                {transaction.status}
              </span>
            </div>
            <h2 className="text-3xl font-serif text-white">{transaction.stock}</h2>
            <p className="mt-2 text-xs uppercase tracking-widest text-zinc-500">{transaction.companyName}</p>
          </div>
          <button onClick={onClose} className="border border-[#333] bg-[#121212] p-2 text-zinc-500 hover:text-[#d4af37] hover:border-[#d4af37] transition-colors" aria-label="Close transaction details">
            <X size={18} strokeWidth={1} />
          </button>
        </div>

        <div className="p-8">
          <div className="grid gap-6 md:grid-cols-3">
            <DetailItem icon={Hash} label="Transaction ID" value={transaction.id} accent />
            <DetailItem icon={Package} label="Size" value={transaction.qty} />
            <DetailItem icon={IndianRupee} label="Execution Price" value={formatMoney(transaction.price)} />
            <DetailItem icon={ReceiptText} label="Gross Value" value={formatMoney(transaction.totalAmount)} accent />
            <DetailItem icon={CalendarClock} label="System Timestamp" value={transaction.date} />
            
            <div className={`border p-6 ${impactClass}`}>
              <div className={`flex items-center gap-3 text-[10px] font-bold uppercase tracking-widest ${impactTextClass} mb-4`}>
                {transaction.walletImpact < 0 ? <ArrowUpRight size={16} strokeWidth={1.5} /> : <ArrowDownLeft size={16} strokeWidth={1.5} />}
                Liquidity Impact
              </div>
              <p className="text-2xl font-serif text-white">
                {transaction.walletImpact < 0 ? '-' : '+'}{formatMoney(Math.abs(transaction.walletImpact))}
              </p>
            </div>
          </div>

          <div className="mt-8 border border-[#1e1e1e] bg-[#121212] p-6 text-[10px] uppercase tracking-widest leading-relaxed text-zinc-400 text-center">
            {isBuy
              ? 'This buy order debited your capital ledger and registered assets to your portfolio.'
              : 'This sell order credited your capital ledger and liquidated assets from your portfolio.'}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TransactionsPage() {
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState('All');
  const [message, setMessage] = useState('');
  const [selectedTransaction, setSelectedTransaction] = useState(null);

  useEffect(() => {
    const loadTransactions = async () => {
      try {
        const response = await transactionService.getMine();
        setRows(response.data);
      } catch (error) {
        setRows(fallbackTransactions);
        setMessage('System databank unreachable, displaying archived ledger.');
      }
    };

    loadTransactions();
  }, []);

  const transactions = rows.map(normalizeTransaction).filter((txn) => filter === 'All' || txn.type === filter);

  return (
    <div className="space-y-8 font-sans text-white">
      <PageHeader
        title="Master Ledger"
        subtitle="Filter and review execution history, capital impact, and cryptographic transaction stamps."
        action={
          <button className="inline-flex items-center gap-2 border border-[#333] bg-[#121212] px-6 py-2.5 text-xs font-bold uppercase tracking-widest text-zinc-300 hover:text-[#d4af37] hover:border-[#d4af37] transition-colors">
            <Download size={14} /> Export Log
          </button>
        }
      />

      {message && (
        <div className="border-l-2 border-[#d4af37] bg-[#d4af37]/10 p-4">
          <p className="text-sm text-[#d4af37] uppercase tracking-widest font-semibold">{message}</p>
        </div>
      )}

      <section className="border border-[#1e1e1e] bg-[#0a0a0a] p-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#1e1e1e] pb-6">
          <div className="flex gap-4">
            {['All', 'Buy', 'Sell'].map((item) => (
              <button 
                key={item} 
                onClick={() => setFilter(item)} 
                className={`px-6 py-2.5 text-xs font-bold uppercase tracking-widest transition-colors ${
                  filter === item 
                    ? 'bg-[#d4af37] text-black' 
                    : 'border border-[#333] bg-[#121212] text-zinc-400 hover:border-[#d4af37] hover:text-[#d4af37]'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
          <button className="inline-flex items-center justify-center gap-2 border border-[#333] bg-[#121212] px-6 py-2.5 text-xs font-bold uppercase tracking-widest text-zinc-400 hover:text-white transition-colors">
            <Filter size={14} /> Refine Search
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#1e1e1e]">
                <th className="pb-4 pl-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Transaction ID</th>
                <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Instrument</th>
                <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Direction</th>
                <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal text-right">Size</th>
                <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal text-right">Gross Value</th>
                <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal text-right">Timestamp</th>
                <th className="pb-4 pr-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((txn) => (
                <tr
                  key={txn.id}
                  onClick={() => setSelectedTransaction(txn)}
                  className="cursor-pointer border-b border-[#1e1e1e] transition-colors hover:bg-[#121212] last:border-0"
                >
                  <td className="px-4 py-5 font-mono text-xs text-zinc-300">{txn.id}</td>
                  <td className="py-5 font-serif text-base text-white group-hover:text-[#d4af37]">{txn.stock}</td>
                  <td className="py-5">
                    <span className={`text-[10px] font-bold uppercase tracking-widest ${txn.type === 'Buy' ? 'text-[#d4af37]' : 'text-red-500'}`}>
                      {txn.type}
                    </span>
                  </td>
                  <td className="py-5 font-light text-right">{txn.qty}</td>
                  <td className="py-5 font-light text-white text-right">{txn.amountLabel}</td>
                  <td className="py-5 text-[10px] uppercase tracking-widest text-zinc-500 text-right">{txn.date}</td>
                  <td className="px-4 py-5 text-right">
                    <span className={`border px-2 py-1 text-[9px] font-bold uppercase tracking-widest ${statusClass[txn.status]}`}>
                      {txn.status}
                    </span>
                  </td>
                </tr>
              ))}
              {transactions.length === 0 && (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-xs uppercase tracking-widest text-zinc-600">
                    No ledger entries match the current criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {transactions.length > 0 && (
          <div className="mt-8 flex items-center justify-between border-t border-[#1e1e1e] pt-6">
            <p className="text-[10px] uppercase tracking-widest text-zinc-500">Displaying Range: 1 - {Math.min(transactions.length, 5)} of {transactions.length}</p>
            <div className="flex gap-2">
              <button className="border border-[#333] bg-[#121212] p-2 text-zinc-500 hover:text-white transition-colors">
                <ChevronLeft size={16} />
              </button>
              <button className="bg-[#d4af37] px-4 py-2 text-xs font-bold text-black">1</button>
              <button className="border border-[#333] bg-[#121212] p-2 text-zinc-500 hover:text-white transition-colors">
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </section>

      <TransactionDetailModal transaction={selectedTransaction} onClose={() => setSelectedTransaction(null)} />
    </div>
  );
}