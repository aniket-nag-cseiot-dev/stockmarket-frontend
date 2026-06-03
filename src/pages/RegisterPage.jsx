import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { useState } from 'react';
import Logo from '../components/Logo';
import { authService } from '../services/authService';
import { sessionService } from '../services/sessionService';

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const updateField = (field, value) => {
    setForm({ ...form, [field]: value });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage('');

    if (form.password !== form.confirmPassword) {
      setMessage('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      const response = await authService.register({
        name: form.name,
        email: form.email,
        password: form.password,
      });

      if (String(response.data.message).toLowerCase().includes('successfully')) {
        sessionService.setUser(response.data);
        navigate('/dashboard');
      } else {
        setMessage(response.data.message);
      }
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to register. Please check backend server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#050505] font-sans">
      {/* Left Column - Form */}
      <div className="flex flex-1 flex-col justify-center px-8 sm:px-16 lg:flex-none lg:w-[45%] border-r border-[#1e1e1e] bg-[#0a0a0a] relative z-10">
        
        {/* Subtle Back Button */}
        <div className="absolute top-8 left-8 sm:left-16">
          <Link to="/" className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-zinc-500 hover:text-[#d4af37] transition-colors">
            <ArrowLeft size={14} />
            Home
          </Link>
        </div>

        <div className="mx-auto w-full max-w-md mt-12">
          <Logo className="mb-12" />
          
          <h2 className="text-3xl font-serif text-white mb-2 tracking-wide">Client Application</h2>
          <p className="text-zinc-500 text-sm mb-8">Establish your Apex Wealth profile.</p>

          <form className="space-y-5" onSubmit={handleSubmit} autoComplete="off">
            {[
              { label: 'Legal Name', field: 'name', type: 'text', placeholder: 'John Doe', autoComplete: 'off' },
              { label: 'Email Address', field: 'email', type: 'email', placeholder: 'client@apex.com', autoComplete: 'off' },
            ].map(({ label, field, type, placeholder, autoComplete }) => (
              <label key={label} className="block">
                <span className="block text-xs uppercase tracking-widest text-zinc-400 mb-2">{label}</span>
                <input 
                  className="block w-full bg-[#121212] border border-[#333] text-white p-3.5 text-sm focus:border-[#d4af37] outline-none transition-colors" 
                  type={type} 
                  name={`apex-register-${field}`} 
                  autoComplete={autoComplete} 
                  placeholder={placeholder} 
                  value={form[field]} 
                  onChange={(event) => updateField(field, event.target.value)} 
                  required 
                />
              </label>
            ))}

            <label className="block">
              <span className="block text-xs uppercase tracking-widest text-zinc-400 mb-2">Secure Password</span>
              <div className="relative flex items-center border border-[#333] bg-[#121212] focus-within:border-[#d4af37] transition-colors">
                <input 
                  className="block w-full bg-transparent text-white p-3.5 text-sm outline-none" 
                  type={showPassword ? 'text' : 'password'} 
                  name="apex-register-passcode" 
                  autoComplete="new-password" 
                  placeholder="••••••••" 
                  value={form.password} 
                  onChange={(event) => updateField('password', event.target.value)} 
                  minLength={6} 
                  required 
                />
                <button 
                  type="button" 
                  onClick={() => setShowPassword((value) => !value)} 
                  className="absolute right-4 text-zinc-500 hover:text-[#d4af37] transition-colors" 
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            <label className="block">
              <span className="block text-xs uppercase tracking-widest text-zinc-400 mb-2">Confirm Password</span>
              <input 
                className="block w-full bg-[#121212] border border-[#333] text-white p-3.5 text-sm focus:border-[#d4af37] outline-none transition-colors" 
                type="password" 
                name="apex-register-confirm-passcode" 
                autoComplete="new-password" 
                placeholder="••••••••" 
                value={form.confirmPassword} 
                onChange={(event) => updateField('confirmPassword', event.target.value)} 
                required 
              />
            </label>

            {message && (
              <div className="border-l-2 border-red-500 bg-red-500/10 p-4 mt-6">
                <p className="text-sm text-red-200">{message}</p>
              </div>
            )}

            <button 
              disabled={loading} 
              className="w-full bg-[#d4af37] text-black py-4 text-sm uppercase tracking-widest font-bold hover:bg-white transition-colors disabled:opacity-50 mt-8"
            >
              {loading ? 'Processing...' : 'Submit Application'}
            </button>
          </form>

          <div className="mt-8 pt-8 border-t border-[#1e1e1e]">
            <p className="text-xs text-zinc-500 uppercase tracking-widest">
              Existing Client? <Link className="text-[#d4af37] font-bold hover:text-white transition-colors" to="/login">Authenticate Here</Link>
            </p>
          </div>
        </div>
      </div>
      
      {/* Right Column - Visual Abstract */}
      <div className="relative hidden w-0 flex-1 lg:block bg-[#050505] overflow-hidden">
        <div className="absolute top-0 right-0 p-16">
          <div className="h-64 w-64 border-t border-r border-[#d4af37] opacity-20"></div>
        </div>
        <div className="absolute bottom-0 left-0 p-16">
          <div className="h-64 w-64 border-b border-l border-[#d4af37] opacity-20"></div>
        </div>
        
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-16 z-10">
          <h1 className="text-5xl font-serif text-white mb-8 leading-tight">Institutional<br/>Architecture.</h1>
          
          <div className="space-y-4 text-left max-w-sm">
            {['Encrypted Portfolio Analytics', 'Zero-Latency Trade Execution', 'Institutional Market Data', 'Secure Ledger Operations'].map((item) => (
              <div key={item} className="flex items-center gap-4 border-b border-[#1e1e1e] pb-4">
                <CheckCircle2 size={16} className="text-[#d4af37]" /> 
                <span className="text-sm font-light text-zinc-300 tracking-wide">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}