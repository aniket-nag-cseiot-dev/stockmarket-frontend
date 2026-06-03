import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Logo from '../components/Logo';
import { authService } from '../services/authService';
import { sessionService } from '../services/sessionService';

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ email: '', password: '' });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleClientId, setGoogleClientId] = useState(process.env.REACT_APP_GOOGLE_CLIENT_ID || '');
  const googleButtonRef = useRef(null);
  const navigate = useNavigate();

  const completeLogin = (data) => {
    sessionService.setUser(data);
    navigate(data.role === 'ADMIN' ? '/dashboard/admin' : '/dashboard');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const response = await authService.login(form);
      if (String(response.data.message).toLowerCase().includes('successful')) {
        completeLogin(response.data);
      } else {
        setMessage(response.data.message);
      }
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to login. Please check backend server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadGoogleConfig = async () => {
      if (googleClientId) {
        return;
      }

      try {
        const response = await authService.googleConfig();
        setGoogleClientId(response.data.clientId || '');
      } catch (error) {
        setGoogleClientId('');
      }
    };

    loadGoogleConfig();
  }, []);

  useEffect(() => {
    if (!googleClientId || !googleButtonRef.current) {
      return;
    }

    const initializeGoogle = () => {
      if (!window.google?.accounts?.id || !googleButtonRef.current) {
        return;
      }

      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          setLoading(true);
          setMessage('');

          try {
            const loginResponse = await authService.googleLogin(response.credential);
            completeLogin(loginResponse.data);
          } catch (error) {
            setMessage(error.response?.data?.message || 'Google login failed.');
          } finally {
            setLoading(false);
          }
        },
      });

      window.google.accounts.id.renderButton(googleButtonRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'rectangular',
        text: 'continue_with',
        width: 384,
      });
    };

    if (window.google?.accounts?.id) {
      initializeGoogle();
      return;
    }

    const existingScript = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existingScript) {
      existingScript.addEventListener('load', initializeGoogle, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initializeGoogle;
    document.body.appendChild(script);
  }, [googleClientId]);

  return (
    <div className="flex min-h-screen bg-[#050505] font-sans">
      {/* Left Column - Form */}
      <div className="flex flex-1 flex-col justify-center px-8 sm:px-16 lg:flex-none lg:w-[45%] border-r border-[#1e1e1e] bg-[#0a0a0a] relative z-10">
        
        {/* Subtle Back Button */}
        <div className="absolute top-8 left-8 sm:left-16">
          <Link to="/" className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-zinc-500 hover:text-[#d4af37] transition-colors">
            <ArrowLeft size={14} /> Home
          </Link>
        </div>

        <div className="mx-auto w-full max-w-md mt-12">
          <Logo className="mb-12" />
          
          <h2 className="text-3xl font-serif text-white mb-2 tracking-wide">Client Access</h2>
          <p className="text-zinc-500 text-sm mb-8">Authenticate to enter the Apex Terminal.</p>

          <form className="space-y-5" onSubmit={handleSubmit} autoComplete="off">
            <label className="block">
              <span className="block text-xs uppercase tracking-widest text-zinc-400 mb-2">Email Address</span>
              <input 
                className="block w-full bg-[#121212] border border-[#333] text-white p-3.5 text-sm focus:border-[#d4af37] outline-none transition-colors" 
                type="email" 
                name="apex-login-email" 
                autoComplete="off" 
                placeholder="client@apex.com" 
                value={form.email} 
                onChange={(event) => setForm({ ...form, email: event.target.value })} 
                required 
              />
            </label>

            <label className="block">
              <span className="block text-xs uppercase tracking-widest text-zinc-400 mb-2">Secure Password</span>
              <div className="relative flex items-center border border-[#333] bg-[#121212] focus-within:border-[#d4af37] transition-colors">
                <input 
                  className="block w-full bg-transparent text-white p-3.5 text-sm outline-none" 
                  type={showPassword ? 'text' : 'password'} 
                  name="apex-login-passcode" 
                  autoComplete="new-password" 
                  placeholder="••••••••" 
                  value={form.password} 
                  onChange={(event) => setForm({ ...form, password: event.target.value })} 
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

            <div className="flex items-center justify-between text-xs uppercase tracking-widest mt-4">
              <label className="flex items-center gap-2 text-zinc-500 cursor-pointer hover:text-zinc-300 transition-colors">
                <input type="checkbox" className="h-4 w-4 accent-[#d4af37] bg-[#121212] border-[#333]" /> 
                Remember me
              </label>
              <a className="text-[#d4af37] font-bold hover:text-white transition-colors" href="#">Reset Access</a>
            </div>

            {message && (
              <div className="border-l-2 border-red-500 bg-red-500/10 p-4 mt-6">
                <p className="text-sm text-red-200">{message}</p>
              </div>
            )}

            <button 
              disabled={loading} 
              className="w-full bg-[#d4af37] text-black py-4 text-sm uppercase tracking-widest font-bold hover:bg-white transition-colors disabled:opacity-50 mt-8"
            >
              {loading ? 'Authenticating...' : 'Enter Terminal'}
            </button>
          </form>

          <div className="my-8 flex items-center gap-4">
            <div className="h-px flex-1 bg-[#1e1e1e]" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-600">Institutional SSO</span>
            <div className="h-px flex-1 bg-[#1e1e1e]" />
          </div>

          {/* Google Button Wrapper */}
          {googleClientId ? (
            <div ref={googleButtonRef} className="flex justify-center [&>div]:!w-full [&_iframe]:!w-full" />
          ) : (
            <p className="border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 uppercase tracking-widest text-center">
              SSO Configuration Required
            </p>
          )}

          <div className="mt-10 pt-8 border-t border-[#1e1e1e]">
            <p className="text-xs text-zinc-500 uppercase tracking-widest">
              Not a client? <Link className="text-[#d4af37] font-bold hover:text-white transition-colors" to="/register">Apply Here</Link>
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
          <h1 className="text-5xl font-serif text-white mb-6 leading-tight">Terminal<br/>Active.</h1>
          <p className="text-zinc-400 max-w-sm font-light leading-relaxed">
            Secure connection established. Monitoring global markets and portfolio telemetry with absolute precision.
          </p>
          
          <div className="mt-12 border border-[#1e1e1e] bg-[#0a0a0a]/80 backdrop-blur p-6 w-72 text-left">
            <p className="text-[10px] uppercase tracking-widest text-zinc-500 mb-2">System Status</p>
            <div className="flex items-center gap-3">
              <div className="h-2 w-2 bg-[#d4af37] animate-pulse"></div>
              <p className="text-sm font-bold text-[#d4af37] uppercase tracking-widest">Secure & Encrypted</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}