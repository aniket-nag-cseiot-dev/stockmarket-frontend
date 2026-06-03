import { Activity, BadgeIndianRupee, Database, Edit3, Plus, RefreshCw, Save, ShieldCheck, Trash2, Users, X, ReceiptText, ChartCandlestick } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import MetricCard from '../../components/MetricCard';
import PageHeader from '../../components/PageHeader';
import { adminService } from '../../services/adminService';
import { sessionService } from '../../services/sessionService';

const emptyForm = {
  stockSymbol: '',
  companyName: '',
  currentPrice: '',
  previousClose: '',
  marketTrend: 'UP',
  sector: '',
  volume: '',
};

const formatMoney = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

function toPayload(form) {
  return {
    stockSymbol: form.stockSymbol,
    companyName: form.companyName,
    currentPrice: Number(form.currentPrice),
    previousClose: form.previousClose ? Number(form.previousClose) : Number(form.currentPrice),
    marketTrend: form.marketTrend,
    sector: form.sector,
    volume: form.volume ? Number(form.volume) : 0,
  };
}

// Updated terminology to match the APEX luxury theme
const sectionTitles = {
  overview: ['System Overview', 'Monitor users, assets, ledgers, and market maintenance from one place.'],
  stocks: ['Asset Directory', 'Register, modify, delete, and seed assets for the trading terminal.'],
  prices: ['Market Control', 'Override asset pricing manually for controlled market scenarios.'],
  users: ['Client Roster', 'Review registered clients and their system liquidity.'],
  transactions: ['Master Ledger', 'Audit executed buy and sell orders across the platform.'],
};

export default function AdminPage({ section = 'overview' }) {
  const [stocks, setStocks] = useState([]);
  const [users, setUsers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [priceUpdates, setPriceUpdates] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const isAdmin = sessionService.isAdmin();
  const showOverview = section === 'overview';
  const showStockManager = section === 'stocks';
  const showPriceUpdates = section === 'prices';
  const stockTableMode = section === 'prices' ? 'prices' : 'manager';
  const showUsers = section === 'users';
  const showTransactions = section === 'transactions';
  const [pageTitle, pageSubtitle] = sectionTitles[section] || sectionTitles.overview;

  const loadAdminData = async () => {
    setLoading(true);
    setMessage('');

    try {
      const [stocksResponse, usersResponse, transactionsResponse] = await Promise.all([
        adminService.getStocks(),
        adminService.getUsers(),
        adminService.getTransactions(),
      ]);
      setStocks(stocksResponse.data);
      setUsers(usersResponse.data);
      setTransactions(transactionsResponse.data);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to load admin data. Login with admin account.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadAdminData();
    }
  }, [isAdmin]);

  const stats = useMemo(() => ({
    users: users.length,
    stocks: stocks.length,
    transactions: transactions.length,
    admins: users.filter((user) => user.role === 'ADMIN').length,
    walletBalance: users.reduce((total, user) => total + Number(user.walletBalance || 0), 0),
    sectors: new Set(stocks.map((stock) => stock.sector).filter(Boolean)).size,
    buyOrders: transactions.filter((transaction) => transaction.transactionType === 'BUY').length,
    sellOrders: transactions.filter((transaction) => transaction.transactionType === 'SELL').length,
  }), [users, stocks, transactions]);

  const updateField = (field, value) => {
    setForm({ ...form, [field]: value });
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const startEdit = (stock) => {
    setEditingId(stock.id);
    setForm({
      stockSymbol: stock.stockSymbol || '',
      companyName: stock.companyName || '',
      currentPrice: stock.currentPrice || '',
      previousClose: stock.previousClose || '',
      marketTrend: stock.marketTrend || 'UP',
      sector: stock.sector || '',
      volume: stock.volume || '',
    });
  };

  const saveStock = async (event) => {
    event.preventDefault();
    setMessage('');

    try {
      if (editingId) {
        await adminService.updateStock(editingId, toPayload(form));
        setMessage('Asset updated successfully.');
      } else {
        await adminService.addStock(toPayload(form));
        setMessage('Asset added successfully.');
      }
      resetForm();
      await loadAdminData();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to save stock.');
    }
  };

  const updatePrice = async (stock) => {
    const nextPrice = Number(priceUpdates[stock.id]);
    if (!nextPrice) {
      setMessage('Enter a valid price first.');
      return;
    }

    try {
      await adminService.updateStockPrice(stock.id, nextPrice);
      setPriceUpdates({ ...priceUpdates, [stock.id]: '' });
      setMessage(`${stock.stockSymbol} price updated.`);
      await loadAdminData();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to update price.');
    }
  };

  const deleteStock = async (stock) => {
    try {
      await adminService.deleteStock(stock.id);
      setMessage(`${stock.stockSymbol} deleted.`);
      await loadAdminData();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to delete stock.');
    }
  };

  const seedThirtyStocks = async () => {
    setLoading(true);
    setMessage('');

    try {
      const response = await adminService.seedThirtyStocks();
      setMessage(response.data);
      await loadAdminData();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to seed admin stocks.');
    } finally {
      setLoading(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="flex flex-col min-h-[60vh] items-center justify-center p-8 bg-[#0a0a0a]">
        <div className="border border-[#1e1e1e] bg-[#050505] p-12 text-center max-w-md w-full">
          <ShieldCheck className="mx-auto text-[#d4af37]" size={48} strokeWidth={1} />
          <h2 className="mt-6 text-3xl font-serif text-white tracking-wide">Restricted Access</h2>
          <p className="mt-4 text-sm text-zinc-400 font-light leading-relaxed">
            Administrative credentials are required to view this sector. Use the designated director account to proceed.
          </p>
          <div className="mt-8 border border-[#333] bg-[#121212] p-4 text-xs font-mono text-[#d4af37] tracking-widest uppercase">
            admin@stockpulse.com / admin123
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 font-sans text-white">
      <PageHeader
        title={pageTitle}
        subtitle={pageSubtitle}
        action={
          <div className="flex flex-wrap gap-4">
            {section === 'stocks' && (
              <button onClick={seedThirtyStocks} className="apex-button inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold bg-[#121212]">
                <Database size={14} /> Add 30 Assets
              </button>
            )}
            <button onClick={loadAdminData} className="inline-flex items-center gap-2 bg-[#d4af37] text-black px-6 py-2.5 text-xs font-bold uppercase tracking-widest hover:bg-white transition-colors">
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> {loading ? 'Syncing...' : 'Sync Data'}
            </button>
          </div>
        }
      />

      {message && (
        <div className="border-l-2 border-[#d4af37] bg-[#d4af37]/10 p-4">
          <p className="text-sm text-[#d4af37] uppercase tracking-widest font-semibold">{message}</p>
        </div>
      )}

      {showOverview && (
        <>
          <div className="grid gap-6 md:grid-cols-4">
            <MetricCard label="Total Clients" value={stats.users} change="+Managed" icon={Users} />
            <MetricCard label="System Capital" value={formatMoney(stats.walletBalance)} change="+Tracked" icon={BadgeIndianRupee} />
            <MetricCard label="Asset Registry" value={stats.stocks} change={`${stats.sectors} sectors`} icon={ChartCandlestick} />
            <MetricCard label="Ledger Entries" value={stats.transactions} change={`${stats.buyOrders} buy / ${stats.sellOrders} sell`} icon={ReceiptText} />
          </div>

          <div className="mt-8 grid gap-8 xl:grid-cols-[1fr_1fr]">
            <section className="border border-[#1e1e1e] bg-[#0a0a0a] p-8">
              <div className="flex items-center justify-between mb-8 border-b border-[#1e1e1e] pb-4">
                <h2 className="text-2xl font-serif text-white">Operations Telemetry</h2>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 bg-[#d4af37] animate-pulse"></div>
                  <span className="text-[10px] uppercase tracking-widest text-[#d4af37]">Live</span>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { label: 'Market Coverage', value: `${stats.stocks} instruments`, icon: Database },
                  { label: 'Client Exposure', value: formatMoney(stats.walletBalance), icon: BadgeIndianRupee },
                  { label: 'Director Access', value: `${stats.admins} accounts`, icon: ShieldCheck },
                  { label: 'Trade Audit Records', value: `${stats.transactions} entries`, icon: Activity },
                ].map(({ label, value, icon: Icon }) => (
                  <div key={label} className="border border-[#1e1e1e] bg-[#121212] p-5 hover:border-[#333] transition-colors">
                    <Icon className="text-[#d4af37] mb-4" size={20} strokeWidth={1.5} />
                    <p className="text-[10px] uppercase tracking-widest text-zinc-500 mb-1">{label}</p>
                    <p className="text-lg font-serif text-white">{value}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="border border-[#1e1e1e] bg-[#0a0a0a] p-8">
              <h2 className="text-2xl font-serif text-white mb-8 border-b border-[#1e1e1e] pb-4">Latest Ledger Entries</h2>
              <div className="space-y-4">
                {transactions.slice(0, 5).map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between border-b border-[#1e1e1e] pb-4 last:border-0 last:pb-0">
                    <div>
                      <p className="font-serif text-lg text-white">{transaction.stockSymbol}</p>
                      <p className="text-[10px] uppercase tracking-widest text-zinc-500">{transaction.userEmail}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-xs font-bold uppercase tracking-widest ${transaction.transactionType === 'BUY' ? 'text-[#d4af37]' : 'text-red-500'}`}>
                        {transaction.transactionType}
                      </p>
                      <p className="text-sm font-light text-white">{formatMoney(transaction.totalAmount)}</p>
                    </div>
                  </div>
                ))}
                {!transactions.length && <p className="text-xs uppercase tracking-widest text-zinc-600 text-center py-8">No transactions available.</p>}
              </div>
            </section>
          </div>
        </>
      )}

      {showStockManager && (
        <section className="mt-8 border border-[#1e1e1e] bg-[#0a0a0a] p-8">
          <div className="mb-8 flex items-center justify-between border-b border-[#1e1e1e] pb-4">
            <h2 className="text-2xl font-serif text-white">{editingId ? 'Modify Asset' : 'Register Asset'}</h2>
            {editingId && (
              <button onClick={resetForm} className="apex-button px-4 py-2 text-xs flex items-center gap-2">
                <X size={14} /> Cancel
              </button>
            )}
          </div>
          <form onSubmit={saveStock} className="grid gap-6 md:grid-cols-4">
            {[
              ['stockSymbol', 'Symbol'],
              ['companyName', 'Company'],
              ['currentPrice', 'Current Price'],
              ['previousClose', 'Previous Close'],
              ['sector', 'Sector'],
              ['volume', 'Volume'],
            ].map(([field, label]) => (
              <div key={field}>
                <label className="block text-[10px] uppercase tracking-widest text-zinc-500 mb-2">{label}</label>
                <input
                  type={field.includes('Price') || field === 'volume' ? 'number' : 'text'}
                  value={form[field]}
                  onChange={(event) => updateField(field, event.target.value)}
                  className="apex-input block w-full p-3 text-sm"
                  required={['stockSymbol', 'companyName', 'currentPrice'].includes(field)}
                />
              </div>
            ))}
            <div>
              <label className="block text-[10px] uppercase tracking-widest text-zinc-500 mb-2">Trend Direction</label>
              <select 
                value={form.marketTrend} 
                onChange={(event) => updateField('marketTrend', event.target.value)} 
                className="apex-input block w-full p-3 text-sm appearance-none"
              >
                <option value="UP">BULLISH (UP)</option>
                <option value="DOWN">BEARISH (DOWN)</option>
                <option value="FLAT">NEUTRAL (FLAT)</option>
              </select>
            </div>
            <div className="md:col-span-4 flex justify-end mt-4">
              <button className="bg-[#d4af37] text-black px-8 py-3 text-xs uppercase tracking-widest font-bold flex items-center gap-2 hover:bg-white transition-colors">
                {editingId ? <Save size={16} /> : <Plus size={16} />} {editingId ? 'Commit Changes' : 'Register Asset'}
              </button>
            </div>
          </form>
        </section>
      )}

      {(showStockManager || showPriceUpdates) && (
        <section className="mt-8 border border-[#1e1e1e] bg-[#0a0a0a] p-8">
          <div className="mb-8 border-b border-[#1e1e1e] pb-4">
            <h2 className="text-2xl font-serif text-white">{section === 'prices' ? 'Manual Price Updates' : 'Asset Directory'}</h2>
            <p className="mt-2 text-xs text-zinc-500 font-light uppercase tracking-widest">
              {section === 'prices'
                ? 'Change only the current price. Previous close and trend update automatically.'
                : 'Edit or delete assets from the trading universe.'}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className={`w-full text-left text-sm ${stockTableMode === 'prices' ? 'min-w-[760px]' : 'min-w-[860px]'}`}>
              <thead>
                <tr className="border-b border-[#1e1e1e]">
                  <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Asset Details</th>
                  <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Current</th>
                  <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Previous</th>
                  <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Trend</th>
                  <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Sector</th>
                  {stockTableMode === 'prices' && <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Override Value</th>}
                  <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Controls</th>
                </tr>
              </thead>
              <tbody>
                {stocks.map((stock) => (
                  <tr key={stock.id} className="border-b border-[#1e1e1e] hover:bg-[#121212] transition-colors">
                    <td className="py-5">
                      <p className="font-serif text-lg text-white">{stock.stockSymbol}</p>
                      <p className="text-[10px] uppercase tracking-widest text-zinc-500">{stock.companyName}</p>
                    </td>
                    <td className="py-5 font-light text-white">{formatMoney(stock.currentPrice)}</td>
                    <td className="py-5 font-light text-zinc-400">{formatMoney(stock.previousClose)}</td>
                    <td className="py-5">
                      <span className={`text-[10px] uppercase tracking-widest font-bold px-2 py-1 border ${stock.marketTrend === 'DOWN' ? 'text-red-500 border-red-500/30' : stock.marketTrend === 'UP' ? 'text-[#d4af37] border-[#d4af37]/30' : 'text-zinc-400 border-zinc-700'}`}>
                        {stock.marketTrend}
                      </span>
                    </td>
                    <td className="py-5 text-sm text-zinc-300">{stock.sector}</td>
                    {stockTableMode === 'prices' && (
                      <td className="py-5">
                        <div className="flex gap-3">
                          <input
                            type="number"
                            value={priceUpdates[stock.id] || ''}
                            onChange={(event) => setPriceUpdates({ ...priceUpdates, [stock.id]: event.target.value })}
                            placeholder="New price"
                            className="apex-input w-28 p-2 text-sm"
                          />
                          <button onClick={() => updatePrice(stock)} className="bg-[#1e1e1e] text-[#d4af37] px-4 py-2 text-[10px] uppercase tracking-widest font-bold hover:bg-[#d4af37] hover:text-black transition-colors">
                            Push
                          </button>
                        </div>
                      </td>
                    )}
                    <td className="py-5">
                      {stockTableMode === 'prices' ? (
                        <span className="text-[10px] uppercase tracking-widest text-zinc-600">Locked</span>
                      ) : (
                        <div className="flex gap-4">
                          <button onClick={() => startEdit(stock)} className="text-zinc-400 hover:text-[#d4af37] transition-colors"><Edit3 size={18} strokeWidth={1.5} /></button>
                          <button onClick={() => deleteStock(stock)} className="text-zinc-400 hover:text-red-500 transition-colors"><Trash2 size={18} strokeWidth={1.5} /></button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className={`mt-8 grid gap-8 ${showUsers && showTransactions ? 'xl:grid-cols-2' : ''}`}>
        {showUsers && (
          <section className="border border-[#1e1e1e] bg-[#0a0a0a] p-8">
            <h2 className="text-2xl font-serif text-white mb-8 border-b border-[#1e1e1e] pb-4">Client Roster</h2>
            <div className="grid gap-4 md:grid-cols-3 mb-8">
              <div className="border border-[#d4af37]/30 bg-[#d4af37]/5 p-5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#d4af37]">Total Capital</p>
                <p className="mt-2 text-2xl font-serif text-white">{formatMoney(stats.walletBalance)}</p>
              </div>
              <div className="border border-[#1e1e1e] bg-[#121212] p-5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Private Clients</p>
                <p className="mt-2 text-2xl font-serif text-white">{users.filter((user) => user.role !== 'ADMIN').length}</p>
              </div>
              <div className="border border-[#1e1e1e] bg-[#121212] p-5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Directors</p>
                <p className="mt-2 text-2xl font-serif text-white">{stats.admins}</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#1e1e1e]">
                    <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Identity</th>
                    <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Email</th>
                    <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Clearance</th>
                    <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Capital</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id} className="border-b border-[#1e1e1e] hover:bg-[#121212] transition-colors">
                      <td className="py-4 font-serif text-white text-base">{user.name}</td>
                      <td className="py-4 text-zinc-400">{user.email}</td>
                      <td className="py-4">
                        <span className={`text-[10px] uppercase tracking-widest font-bold px-2 py-1 border ${user.role === 'ADMIN' ? 'text-[#d4af37] border-[#d4af37]/30' : 'text-zinc-400 border-[#333]'}`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="py-4 font-light text-white">{formatMoney(user.walletBalance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {showTransactions && (
          <section className="border border-[#1e1e1e] bg-[#0a0a0a] p-8">
            <h2 className="text-2xl font-serif text-white mb-8 border-b border-[#1e1e1e] pb-4">Master Audit Log</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#1e1e1e]">
                    <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Account</th>
                    <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Instrument</th>
                    <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Action</th>
                    <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Size</th>
                    <th className="pb-4 text-[10px] uppercase tracking-widest text-zinc-500 font-normal">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.slice(0, 15).map((transaction) => (
                    <tr key={transaction.id} className="border-b border-[#1e1e1e] hover:bg-[#121212] transition-colors">
                      <td className="py-4 text-[10px] uppercase tracking-widest text-zinc-400">{transaction.userEmail}</td>
                      <td className="py-4 font-serif text-white text-base">{transaction.stockSymbol}</td>
                      <td className="py-4">
                        <span className={`text-[10px] font-bold uppercase tracking-widest ${transaction.transactionType === 'BUY' ? 'text-[#d4af37]' : 'text-red-500'}`}>
                          {transaction.transactionType}
                        </span>
                      </td>
                      <td className="py-4 font-light">{transaction.quantity}</td>
                      <td className="py-4 font-light text-white">{formatMoney(transaction.totalAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}