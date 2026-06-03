import { Bell, ChartCandlestick, CreditCard, Database, LogOut, Mail, ReceiptText, RefreshCw, ShieldCheck, UserRound, Users, Wallet } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/PageHeader';
import { authService } from '../../services/authService';
import { sessionService } from '../../services/sessionService';

const formatMoney = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export default function ProfilePage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState({
    name: sessionService.getName(),
    email: sessionService.getEmail(),
    walletBalance: sessionService.getWalletBalance(),
    role: sessionService.getRole(),
  });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const initials = useMemo(() => {
    return String(profile.name || 'User')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase();
  }, [profile.name]);

  const token = sessionService.getToken();
  const isAdmin = profile.role === 'ADMIN' || sessionService.isAdmin();

  const loadProfile = async () => {
    setLoading(true);
    setMessage('');

    try {
      const response = await authService.me();
      const nextProfile = {
        name: response.data.name,
        email: response.data.email,
        walletBalance: response.data.walletBalance,
        role: response.data.role,
      };
      sessionService.setUser(nextProfile);
      setProfile(nextProfile);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to load profile. Please login again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const logout = () => {
    sessionService.clear();
    navigate('/login');
  };

  return (
    <div className="space-y-8 font-sans text-white">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#1e1e1e]">
        <div>
          <h1 className="text-4xl font-serif tracking-wide">{isAdmin ? 'Director Profile' : 'Client Profile'}</h1>
          <p className="text-sm text-zinc-500 mt-2 font-light">
            {isAdmin ? 'Manage administrator identity, access, and platform control permissions.' : 'Manage your investor identity, system liquidity, and secure session.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-4">
          <button 
            onClick={loadProfile} 
            className="inline-flex items-center gap-2 border border-[#333] bg-[#121212] px-6 py-2.5 text-xs font-bold uppercase tracking-widest text-zinc-300 hover:text-[#d4af37] hover:border-[#d4af37] transition-colors"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> {loading ? 'Syncing...' : 'Sync Profile'}
          </button>
          <button 
            onClick={logout} 
            className="inline-flex items-center gap-2 border border-red-900/50 bg-red-950/20 px-6 py-2.5 text-xs font-bold uppercase tracking-widest text-red-500 hover:bg-red-500 hover:text-white transition-colors"
          >
            <LogOut size={14} /> Terminate Session
          </button>
        </div>
      </div>

      {message && (
        <div className="border-l-2 border-[#d4af37] bg-[#d4af37]/10 p-4">
          <p className="text-sm text-[#d4af37] uppercase tracking-widest font-semibold">{message}</p>
        </div>
      )}

      <div className="grid gap-8 xl:grid-cols-[0.8fr_1.2fr]">
        <section className="border border-[#1e1e1e] bg-[#0a0a0a] p-10 text-center flex flex-col items-center justify-center">
          <div className="grid h-28 w-28 place-items-center border border-[#d4af37] bg-[#121212] text-4xl font-serif text-[#d4af37]">
            {initials || 'U'}
          </div>
          <h2 className="mt-8 text-3xl font-serif text-white">{profile.name}</h2>
          <p className="mt-2 text-[10px] uppercase tracking-widest text-zinc-500">{profile.email}</p>
          
          {isAdmin ? (
            <div className="mt-10 w-full border border-[#d4af37]/30 bg-[#d4af37]/5 p-6">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#d4af37]">Clearance Level</p>
              <p className="mt-2 text-3xl font-serif text-white">DIRECTOR</p>
              <p className="mt-3 text-xs font-light text-zinc-400 border-t border-[#1e1e1e] pt-3">Platform Operations Authority</p>
            </div>
          ) : (
            <div className="mt-10 w-full border border-[#1e1e1e] bg-[#121212] p-6">
              <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">System Liquidity</p>
              <p className="mt-2 text-3xl font-serif text-[#d4af37]">{formatMoney(profile.walletBalance)}</p>
            </div>
          )}
        </section>

        <section className="border border-[#1e1e1e] bg-[#0a0a0a] p-8">
          <h2 className="text-2xl font-serif text-white mb-8 border-b border-[#1e1e1e] pb-4">Identity Details</h2>
          <div className="grid gap-6 sm:grid-cols-2">
            {[
              { icon: UserRound, label: 'Legal Name', value: profile.name },
              { icon: Mail, label: 'Registered Email', value: profile.email },
              { icon: ShieldCheck, label: 'Security Session', value: token ? 'Encrypted JWT Active' : 'Disconnected' },
              { icon: ShieldCheck, label: 'Role Designation', value: profile.role || 'CLIENT' },
              ...(isAdmin
                ? [
                    { icon: Database, label: 'System Scope', value: 'Assets, Clients, Ledgers' },
                    { icon: ReceiptText, label: 'Audit Access', value: 'Full Transaction Visibility' },
                  ]
                : [{ icon: Wallet, label: 'Available Capital', value: formatMoney(profile.walletBalance) }]),
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="border border-[#1e1e1e] bg-[#121212] p-6 hover:border-[#333] transition-colors">
                <Icon className="text-[#d4af37] mb-6" size={24} strokeWidth={1.5} />
                <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-2">{label}</p>
                <p className="font-serif text-lg text-white break-words">{value}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="mt-8 grid gap-8 md:grid-cols-3">
        {(isAdmin
          ? [
              { icon: Database, title: 'Asset Control', text: 'Register, modify, delete, and seed asset records for platform maintenance.' },
              { icon: Users, title: 'Client Oversight', text: 'View registered clients and read capital balances for audit workflows.' },
              { icon: ChartCandlestick, title: 'Market Override', text: 'Update system pricing manually without exposing investor environments.' },
              { icon: ReceiptText, title: 'Master Ledger', text: 'Review global buy and sell activity across all accounts from the terminal.' },
            ]
          : [
              { icon: ShieldCheck, title: 'Absolute Security', text: 'Encrypted JWT authentication secures all trading, portfolio, and profile telemetry.' },
              { icon: Bell, title: 'System Alerts', text: 'Algorithmic price triggers and transaction notifications are actively monitored.' },
              { icon: CreditCard, title: 'Capital Ledger', text: 'Executing trades dynamically locks capital; liquidating positions instantly settles funds.' },
            ]).map(({ icon: Icon, title, text }) => (
          <div key={title} className="border border-[#1e1e1e] bg-[#0a0a0a] p-8 hover:border-[#333] transition-colors">
            <Icon className="text-[#d4af37] mb-6" size={28} strokeWidth={1.5} />
            <h3 className="text-xl font-serif text-white mb-4">{title}</h3>
            <p className="text-xs font-light leading-relaxed text-zinc-400">{text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}