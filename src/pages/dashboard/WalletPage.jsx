import { ArrowDownLeft, ArrowUpRight, BadgeIndianRupee, CreditCard, History, Landmark, RefreshCw, WalletCards } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import MetricCard from '../../components/MetricCard';
import PageHeader from '../../components/PageHeader';
import { sessionService } from '../../services/sessionService';
import { walletService } from '../../services/walletService';

const formatMoney = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const typeLabels = {
  DEPOSIT: 'Deposit',
  WITHDRAW: 'Withdraw',
  BUY_DEBIT: 'Buy Debit',
  SELL_CREDIT: 'Sell Credit',
};

// Updated to APEX Gold & Obsidian luxury theme colors
const typeStyles = {
  DEPOSIT: 'border-[#d4af37]/30 text-[#d4af37]',
  WITHDRAW: 'border-red-500/30 text-red-500',
  BUY_DEBIT: 'border-red-500/30 text-red-500',
  SELL_CREDIT: 'border-[#d4af37]/30 text-[#d4af37]',
};

function QuickAmountButton({ value, onClick }) {
  return (
    <button
      type="button"
      onClick={() => onClick(value)}
      className="border border-[#333] bg-[#121212] px-3 py-2.5 text-[10px] font-bold uppercase tracking-widest text-zinc-400 transition-colors hover:border-[#d4af37] hover:text-[#d4af37]"
    >
      {formatMoney(value)}
    </button>
  );
}

export default function WalletPage() {
  const [wallet, setWallet] = useState({ balance: sessionService.getWalletBalance(), transactions: [] });
  const [mode, setMode] = useState('deposit');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const loadWallet = async () => {
    try {
      const response = await walletService.get();
      setWallet(response.data);
      sessionService.setWalletBalance(response.data.balance);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to load wallet.');
    }
  };

  useEffect(() => {
    loadWallet();
  }, []);

  const totals = useMemo(() => {
    return (wallet.transactions || []).reduce(
      (summary, transaction) => {
        const amountValue = Number(transaction.amount || 0);
        if (amountValue > 0) {
          summary.credits += amountValue;
        } else {
          summary.debits += Math.abs(amountValue);
        }
        return summary;
      },
      { credits: 0, debits: 0 }
    );
  }, [wallet.transactions]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const payload = {
        amount: Number(amount),
        description: description || (mode === 'deposit' ? 'Wallet deposit' : 'Wallet withdrawal'),
      };
      const response = mode === 'deposit' ? await walletService.deposit(payload) : await walletService.withdraw(payload);
      setWallet(response.data);
      sessionService.setWalletBalance(response.data.balance);
      setAmount('');
      setDescription('');
      setMessage(mode === 'deposit' ? 'Capital deposited successfully.' : 'Capital withdrawn successfully.');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Ledger action failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 font-sans text-white">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#1e1e1e]">
        <div>
          <h1 className="text-4xl font-serif tracking-wide">Capital Ledger</h1>
          <p className="text-sm text-zinc-500 mt-2 font-light">Manage liquidity, transfer funds, and review all cryptographic ledger records.</p>
        </div>
        <button 
          onClick={loadWallet} 
          className="inline-flex items-center gap-2 bg-[#d4af37] text-black px-6 py-2.5 text-xs font-bold uppercase tracking-widest hover:bg-white transition-colors"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> {loading ? 'Syncing...' : 'Sync Ledger'}
        </button>
      </div>

      {message && (
        <div className="border-l-2 border-[#d4af37] bg-[#d4af37]/10 p-4">
          <p className="text-sm text-[#d4af37] uppercase tracking-widest font-semibold">{message}</p>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        <MetricCard label="System Liquidity" value={formatMoney(wallet.balance)} change="Available Capital" icon={WalletCards} />
        <MetricCard label="Total Inflow" value={formatMoney(totals.credits)} change="Deposits & Liquidations" icon={ArrowDownLeft} trend="up" />
        <MetricCard label="Total Outflow" value={formatMoney(totals.debits)} change="Withdrawals & Acquisitions" icon={ArrowUpRight} trend="down" />
      </div>

      <div className="mt-8 grid gap-8 xl:grid-cols-[0.85fr_1.35fr]">
        <section className="border border-[#1e1e1e] bg-[#0a0a0a] p-8">
          <div className="flex items-center gap-6 border-b border-[#1e1e1e] pb-6 mb-8">
            <div className="grid h-14 w-14 place-items-center border border-[#d4af37] bg-[#121212] text-[#d4af37]">
              <BadgeIndianRupee size={24} strokeWidth={1.5} />
            </div>
            <div>
              <h2 className="text-2xl font-serif text-white">Transfer Capital</h2>
              <p className="mt-1 text-[10px] uppercase tracking-widest text-zinc-500">Inject or extract system liquidity.</p>
            </div>
          </div>

          <div className="flex border border-[#333] bg-[#121212] p-1 mb-8">
            {[
              { key: 'deposit', label: 'Deposit', icon: ArrowDownLeft },
              { key: 'withdraw', label: 'Withdraw', icon: ArrowUpRight },
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setMode(key)}
                className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 text-[10px] font-bold uppercase tracking-widest transition-colors ${
                  mode === key ? 'bg-[#d4af37] text-black' : 'text-zinc-500 hover:text-white'
                }`}
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-[10px] uppercase tracking-widest text-zinc-500 mb-2" htmlFor="walletAmount">Transfer Size</label>
              <div className="flex items-center gap-3 border border-[#333] bg-[#121212] px-4 py-3 focus-within:border-[#d4af37] transition-colors">
                <BadgeIndianRupee size={16} className="text-zinc-600" />
                <input
                  id="walletAmount"
                  type="number"
                  min="1"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  className="w-full bg-transparent text-sm font-serif text-white outline-none"
                  placeholder="0.00"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[1000, 5000, 10000].map((value) => (
                <QuickAmountButton key={value} value={value} onClick={setAmount} />
              ))}
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-widest text-zinc-500 mb-2" htmlFor="walletDescription">Ledger Memo</label>
              <div className="flex items-center gap-3 border border-[#333] bg-[#121212] px-4 py-3 focus-within:border-[#d4af37] transition-colors">
                <CreditCard size={16} className="text-zinc-600" />
                <input
                  id="walletDescription"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  className="w-full bg-transparent text-xs font-light text-white outline-none"
                  placeholder="Optional reference note"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-4 text-xs font-bold uppercase tracking-widest transition-colors disabled:opacity-50 mt-4 ${
                mode === 'deposit' 
                  ? 'bg-[#d4af37] text-black hover:bg-white' 
                  : 'border border-red-500/50 bg-red-950/20 text-red-500 hover:bg-red-500 hover:text-white'
              }`}
            >
              {loading ? 'Processing...' : mode === 'deposit' ? 'Execute Deposit' : 'Execute Withdrawal'}
            </button>
          </form>
        </section>

        <section className="border border-[#1e1e1e] bg-[#0a0a0a] p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end mb-8 border-b border-[#1e1e1e] pb-6">
            <div>
              <h2 className="text-2xl font-serif text-white">Audit Log</h2>
              <p className="mt-2 text-[10px] uppercase tracking-widest text-zinc-500">Immutable record of all capital movements.</p>
            </div>
            <span className="inline-flex items-center gap-2 border border-[#333] bg-[#121212] px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
              <History size={12} /> {(wallet.transactions || []).length} Entries
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#1e1e1e]">
                  <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Action</th>
                  <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Memo</th>
                  <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Source</th>
                  <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal text-right">Impact</th>
                  <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal text-right">Settled Balance</th>
                  <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {(wallet.transactions || []).length ? wallet.transactions.map((transaction) => {
                  const amountValue = Number(transaction.amount || 0);
                  return (
                    <tr key={transaction.id} className="border-b border-[#1e1e1e] transition-colors hover:bg-[#121212] last:border-0">
                      <td className="py-5">
                        <span className={`border px-2 py-1 text-[9px] font-bold uppercase tracking-widest ${typeStyles[transaction.transactionType] || 'border-[#333] text-zinc-500'}`}>
                          {typeLabels[transaction.transactionType] || transaction.transactionType}
                        </span>
                      </td>
                      <td className="py-5 font-light text-white text-xs">{transaction.description}</td>
                      <td className="py-5 text-zinc-500">
                        <span className="inline-flex items-center gap-2 text-[10px] uppercase tracking-widest font-bold">
                          <Landmark size={12} className="text-zinc-600" />
                          {transaction.referenceSymbol || transaction.referenceType || 'Terminal'}
                        </span>
                      </td>
                      <td className={`py-5 text-right font-serif text-base ${amountValue >= 0 ? 'text-[#d4af37]' : 'text-red-500'}`}>
                        {amountValue >= 0 ? '+' : '-'}{formatMoney(Math.abs(amountValue))}
                      </td>
                      <td className="py-5 text-right font-serif text-white">{formatMoney(transaction.balanceAfter)}</td>
                      <td className="py-5 text-right text-[10px] uppercase tracking-widest text-zinc-500">{new Date(transaction.createdAt).toLocaleString('en-IN')}</td>
                    </tr>
                  );
                }) : (
                  <tr>
                    <td className="py-8 text-center text-xs uppercase tracking-widest text-zinc-600" colSpan="6">
                      No ledger activity detected. Inject capital or execute a trade to begin.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}