import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import authService from '../../services/authService';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { Car as CarIcon, ArrowLeft, ShieldCheck, Zap, LineChart, Lock, AlertTriangle, Eye, EyeOff } from 'lucide-react';

const Login = () => {
  const [loginMethod, setLoginMethod] = useState('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState('phone');
  const navigate = useNavigate();

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await authService.loginWithEmail(email, password);
      navigate('/dashboard');
    } catch {
      setError('Invalid email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      await authService.sendOtp(phone);
      setStep('otp');
    } catch {
      setError('Failed to send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      await authService.verifyOtp(phone, otp);
      navigate('/dashboard');
    } catch {
      setError('Invalid OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 bg-slate-950 text-white flex-col justify-between min-h-screen overflow-hidden relative">
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <svg width="480" height="480" viewBox="0 0 480 480" className="opacity-60">
            <circle cx="240" cy="240" r="200" fill="none" stroke="#FFFFFF" strokeOpacity="0.03" strokeWidth="16" />
            <circle cx="240" cy="240" r="170" fill="none" stroke="#FFFFFF" strokeOpacity="0.04" strokeWidth="16" />
            <circle cx="240" cy="240" r="140" fill="none" stroke="#FFFFFF" strokeOpacity="0.05" strokeWidth="16" />
            
            <path
              d="M 240 240 m -200 0 a 200 200 0 0 1 380.42 64"
              fill="none"
              stroke="#F59E0B"
              strokeOpacity="0.06"
              strokeWidth="16"
              strokeLinecap="round"
            />
            <path
              d="M 240 240 m -170 0 a 170 170 0 0 1 294.45 102.11"
              fill="none"
              stroke="#F59E0B"
              strokeOpacity="0.06"
              strokeWidth="16"
              strokeLinecap="round"
            />
            <path
              d="M 240 240 m -140 0 a 140 140 0 0 1 219.8 109.02"
              fill="none"
              stroke="#F59E0B"
              strokeOpacity="0.08"
              strokeWidth="16"
              strokeLinecap="round"
            />
            <path
              d="M 240 240 m -110 0 a 110 110 0 0 1 169.4 101.98"
              fill="none"
              stroke="#F59E0B"
              strokeOpacity="0.06"
              strokeWidth="16"
              strokeLinecap="round"
            />
            
            <path
              d="M 240 240 m -155 0 a 155 155 0 0 1 266.69 67.08"
              fill="none"
              stroke="#F59E0B"
              strokeOpacity="0.12"
              strokeWidth="16"
              strokeLinecap="round"
            />
          </svg>
          
          <svg width="480" height="480" viewBox="0 0 480 480" className="absolute opacity-40">
            {[...Array(36)].map((_, i) => {
              const angle = (i * 10 * Math.PI) / 180;
              const r = 100 + (i % 5) * 30;
              const cx = 240 + Math.cos(angle) * r;
              const cy = 240 + Math.sin(angle) * r;
              return (
                <circle
                  key={i}
                  cx={cx}
                  cy={cy}
                  r={1 + (i % 3)}
                  fill="#FFFFFF"
                  fillOpacity={0.04 + (i % 4) * 0.01}
                />
              );
            })}
          </svg>
        </div>

        <div className="mt-14 lg:mt-20 px-12 relative z-10">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500 flex items-center justify-center">
              <CarIcon className="h-6 w-6 text-slate-950" />
            </div>
            <h1 className="text-3xl lg:text-4xl font-bold font-display tracking-tight">DriveAdmin</h1>
          </div>
          <p className="text-slate-400 text-sm lg:text-base max-w-sm mt-2">
            Precision operations for modern car rental fleets. Verification, bookings, and revenue — all in one dashboard.
          </p>
        </div>

        <div className="hidden lg:block px-12 my-10 relative z-10">
          <ul className="space-y-3 text-sm text-slate-300">
            <li className="flex items-start gap-2">
              <ShieldCheck className="h-5 w-5 text-teal-400 mt-0.5" />
              <span>AI-assisted document verification with confidence scoring</span>
            </li>
            <li className="flex items-start gap-2">
              <Zap className="h-5 w-5 text-amber-400 mt-0.5" />
              <span>Real-time booking queue with action timelines</span>
            </li>
            <li className="flex items-start gap-2">
              <LineChart className="h-5 w-5 text-emerald-400 mt-0.5" />
              <span>Revenue reports with zero-config exports</span>
            </li>
          </ul>
        </div>

        <div className="px-12 pb-10 relative z-10">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Lock className="h-3.5 w-3.5" />
            <span>TLS encrypted · SOC2 ready · Admin-only access</span>
          </div>
        </div>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center bg-white p-6 sm:p-10 min-h-screen">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-10 flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center">
              <CarIcon className="h-5 w-5 text-white" />
            </div>
            <span className="font-display text-xl font-bold text-slate-900">DriveAdmin</span>
          </div>

          <div className="mb-6">
            <h2 className="text-2xl sm:text-3xl font-semibold font-display text-slate-900">
              Sign in to DriveAdmin
            </h2>
            <p className="text-sm text-slate-500 mt-1.5">
              Enter your credentials to access the admin portal.
            </p>
          </div>

          <div className="flex bg-slate-100 p-1 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => { setLoginMethod('email'); setError(''); }}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                loginMethod === 'email'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Email & Password
            </button>
            <button
              type="button"
              onClick={() => { setLoginMethod('phone'); setError(''); setStep('phone'); }}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                loginMethod === 'phone'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Phone & OTP
            </button>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 ring-1 ring-rose-100 flex items-start gap-2.5">
              <AlertTriangle className="h-5 w-5 text-rose-600 mt-0.5" />
              <p className="text-sm text-rose-700">{error}</p>
            </div>
          )}

          {loginMethod === 'email' ? (
            <form onSubmit={handleEmailLogin} className="space-y-4">
              <Input
                label="Email"
                type="email"
                id="email"
                placeholder="admin@carrental.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <div className="relative">
                <Input
                  label="Password"
                  type={showPassword ? "text" : "password"}
                  id="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-[38px] text-slate-400 hover:text-slate-600 focus:outline-none"
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 cursor-pointer text-slate-600">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4"
                  />
                  <span>Remember me for 30 days</span>
                </label>
                <a href="#forgot" onClick={(e) => { e.preventDefault(); alert('Please use demo credentials: admin@carrental.com / Admin@123'); }} className="text-blue-600 hover:underline font-medium">
                  Forgot password?
                </a>
              </div>

              <Button 
                type="submit" 
                loading={loading}
                className="w-full"
                size="lg"
              >
                Sign In with Email
              </Button>
            </form>
          ) : step === 'phone' ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <Input
                label="Phone Number"
                type="tel"
                id="phone"
                placeholder="+1234567890"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
              <Button 
                type="submit" 
                loading={loading}
                className="w-full"
                size="lg"
              >
                Send OTP
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <Input
                label="One-Time Password"
                type="text"
                id="otp"
                placeholder="Enter 6-digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                required
                maxLength={6}
              />
              <Button 
                type="button"
                variant="ghost"
                onClick={() => setStep('phone')}
                className="flex items-center text-sm"
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Back
              </Button>
              <Button 
                type="submit" 
                loading={loading}
                className="w-full"
                size="lg"
              >
                Verify OTP
              </Button>
            </form>
          )}

          <div 
            onClick={() => {
              setLoginMethod('email');
              setEmail('admin@carrental.com');
              setPassword('Admin@123');
              setError('');
            }}
            className="mt-8 p-4 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/70 hover:bg-amber-50/50 hover:border-amber-300 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></div>
                <span className="text-[10px] uppercase font-semibold tracking-[0.14em] text-slate-500 group-hover:text-amber-700">
                  DEVELOPMENT USE ONLY · CLICK TO AUTO-FILL & LOGIN
                </span>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <div className="text-slate-400 uppercase tracking-wider font-medium mb-1">Email</div>
                <div className="text-slate-700 font-mono bg-white px-2 py-1 rounded border border-slate-200 group-hover:border-amber-300">admin@carrental.com</div>
              </div>
              <div>
                <div className="text-slate-400 uppercase tracking-wider font-medium mb-1">Password</div>
                <div className="text-slate-700 font-mono bg-white px-2 py-1 rounded border border-slate-200 group-hover:border-amber-300">Admin@123</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
