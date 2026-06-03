import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Bell,
  Bookmark,
  Database,
  LogOut,
  Menu,
  PieChart,
  ScrollText,
  Search,
  Settings,
  ShieldAlert,
  TrendingUp,
  UserCircle,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import Logo from '../components/Logo';
import { sessionService } from '../services/sessionService';

// Updated terminology and icons for a different feel
const userNavItems = [
  { label: 'Command Center', path: '/dashboard', icon: Activity, end: true },
  { label: 'Markets', path: '/dashboard/stocks', icon: TrendingUp },
  { label: 'Saved Assets', path: '/dashboard/watchlist', icon: Bookmark },
  { label: 'My Holdings', path: '/dashboard/portfolio', icon: PieChart },
  { label: 'Funds', path: '/dashboard/wallet', icon: Wallet },
  { label: 'History', path: '/dashboard/transactions', icon: ScrollText },
  { label: 'Insights', path: '/dashboard/analysis', icon: BarChart3 },
  { label: 'Account', path: '/dashboard/profile', icon: UserCircle },
];

const adminNavItems = [
  { label: 'System Hub', path: '/dashboard/admin', icon: Activity, end: true },
  { label: 'Asset Registry', path: '/dashboard/admin/stocks', icon: Database },
  { label: 'Price Feeds', path: '/dashboard/admin/prices', icon: TrendingUp },
  { label: 'Client Base', path: '/dashboard/admin/users', icon: Users },
  { label: 'Ledger', path: '/dashboard/admin/transactions', icon: ScrollText },
  { label: 'Security', path: '/dashboard/profile', icon: ShieldAlert },
];

function Sidebar({ open, onClose, onLogout }) {
  const isAdmin = sessionService.isAdmin();
  const navItems = isAdmin ? adminNavItems : userNavItems;

  return (
    <>
      {/* Mobile Backdrop */}
      <div 
        className={`fixed inset-0 z-30 bg-black/80 backdrop-blur-md lg:hidden ${open ? 'block' : 'hidden'}`} 
        onClick={onClose} 
      />
      
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 flex flex-col border-r border-[#1e1e1e] bg-[#050505] transition-transform duration-300 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-20 items-center justify-between px-8 border-b border-[#1e1e1e]">
          <Logo />
          <button className="text-zinc-500 hover:text-[#d4af37] transition-colors lg:hidden" onClick={onClose} aria-label="Close menu">
            <X size={24} strokeWidth={1} />
          </button>
        </div>
        
        <div className="px-8 pt-8 pb-4 text-[10px] uppercase tracking-[0.2em] font-bold text-zinc-600">
          {isAdmin ? 'System Administration' : 'Client Workspace'}
        </div>

        <nav className="flex-1 space-y-1 px-4 overflow-y-auto">
          {navItems.map(({ label, path, icon: Icon, end }) => (
            <NavLink
              key={path}
              to={path}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-4 px-4 py-3.5 text-xs uppercase tracking-widest font-semibold transition-all ${
                  isActive 
                    ? 'bg-[#d4af37] text-black shadow-[inset_4px_0_0_0_#ffffff]' 
                    : 'text-zinc-400 hover:bg-[#121212] hover:text-[#d4af37]'
                }`
              }
            >
              <Icon size={18} strokeWidth={isActive ? 2 : 1.5} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-[#1e1e1e] p-6 bg-[#0a0a0a]">
          <div className="flex items-center gap-4">
            <div className="grid h-12 w-12 place-items-center border border-[#d4af37] bg-[#121212] font-serif text-lg text-[#d4af37]">
              {sessionService.getName().charAt(0)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-serif text-white tracking-wide">{sessionService.getName()}</p>
              <p className="truncate text-[10px] uppercase tracking-widest text-[#d4af37] mt-1">{isAdmin ? 'Director' : 'Private Client'}</p>
            </div>
            <button 
              onClick={onLogout} 
              className="p-2 text-zinc-500 hover:text-white transition-colors" 
              aria-label="Logout"
            >
              <LogOut size={18} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const isAdmin = sessionService.isAdmin();

  const handleLogout = () => {
    sessionService.clear();
    navigate('/login');
  };

  useEffect(() => {
    if (isAdmin && location.pathname === '/dashboard') {
      navigate('/dashboard/admin', { replace: true });
    }
  }, [isAdmin, location.pathname, navigate]);

  return (
    <div className="min-h-screen bg-[#0a0a0a] lg:flex font-sans text-white">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} onLogout={handleLogout} />
      
      <div className="min-w-0 flex-1 flex flex-col">
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-[#1e1e1e] bg-[#050505]/95 px-6 backdrop-blur-md">
          <div className="flex items-center gap-6 flex-1">
            <button className="text-zinc-400 hover:text-[#d4af37] transition-colors lg:hidden" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
              <Menu size={24} strokeWidth={1} />
            </button>
            
            <div className="hidden flex-1 items-center gap-3 border border-[#333] bg-[#121212] px-4 py-3 md:flex focus-within:border-[#d4af37] transition-colors max-w-md">
              <Search size={16} className="text-zinc-500" />
              <input 
                className="w-full bg-transparent text-xs uppercase tracking-widest text-white outline-none placeholder:text-zinc-600" 
                placeholder={isAdmin ? 'Search Registry...' : 'Search Assets, Markets...'} 
              />
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="hidden lg:flex items-center gap-2 border-r border-[#1e1e1e] pr-6">
              <div className="h-2 w-2 bg-[#d4af37] animate-pulse"></div>
              <span className="text-[10px] uppercase tracking-widest text-[#d4af37] font-bold">Terminal Online</span>
            </div>

            <button className="relative text-zinc-500 hover:text-[#d4af37] transition-colors" aria-label="Notifications">
              <Bell size={20} strokeWidth={1.5} />
              <span className="absolute -top-1 -right-1 h-2 w-2 bg-[#d4af37]"></span>
            </button>
            
            <button className="text-zinc-500 hover:text-[#d4af37] transition-colors hidden sm:block" aria-label="Settings">
              <Settings size={20} strokeWidth={1.5} />
            </button>

            <div className="hidden items-center gap-3 sm:flex pl-2">
              <div className="flex flex-col text-right">
                <span className="text-xs font-serif text-white">{sessionService.getName().split(' ')[0]}</span>
                <span className="text-[9px] uppercase tracking-widest text-zinc-500">ID: {Math.floor(Math.random() * 9000) + 1000}</span>
              </div>
            </div>
          </div>
        </header>
        
        <motion.main
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="flex-1 p-6 sm:p-8 lg:p-12 overflow-x-hidden"
        >
          <Outlet />
        </motion.main>
      </div>
    </div>
  );
}