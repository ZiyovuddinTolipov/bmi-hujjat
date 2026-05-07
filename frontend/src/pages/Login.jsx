import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, Shield, Zap, KeyRound } from 'lucide-react';
import { clsx } from 'clsx';
import { authApi } from '../lib/api';
import { useAuthStore } from '../hooks/useAuth';
import { storeWrappingKeyFromPassword } from '../lib/crypto';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import toast from 'react-hot-toast';

const FEATURES = [
  { icon: Shield, label: 'E2E shifrlash', desc: 'AES-256-GCM' },
  { icon: KeyRound, label: 'Zero-knowledge', desc: 'Server hech narsani ko\'rmaydi' },
  { icon: Zap, label: 'Brauzerda shifrlash', desc: 'Fayllar ochiq holda chiqmaydi' },
];

export function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [shake, setShake] = useState(false);
  const { login } = useAuthStore();
  const navigate = useNavigate();

  const validate = () => {
    const newErrors = {};
    if (!form.email) newErrors.email = 'Email kiritish shart';
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) newErrors.email = 'Email manzil noto\'g\'ri';
    if (!form.password) newErrors.password = 'Parol kiritish shart';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 400);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      triggerShake();
      return;
    }

    setIsLoading(true);
    try {
      const response = await authApi.login({ email: form.email, password: form.password });
      const { user, accessToken, refreshToken, keySalt } = response.data;
      if (keySalt) {
        await storeWrappingKeyFromPassword(form.password, keySalt);
      }
      login(user, accessToken, refreshToken);
      navigate('/dashboard');
      toast.success('Xush kelibsiz!');
    } catch (err) {
      const msg = err.response?.data?.error || 'Kirish muvaffaqiyatsiz';
      toast.error(msg);
      if (err.response?.status === 401) {
        setErrors({ password: 'Email yoki parol noto\'g\'ri' });
        triggerShake();
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-bg-base overflow-hidden">

      {/* ── LEFT panel ──────────────────────────────────────────────────── */}
      <div className="hidden lg:flex lg:w-1/2 relative flex-col items-center justify-center p-16 overflow-hidden">

        {/* Animated gradient orbs */}
        <div
          className="absolute w-[600px] h-[600px] rounded-full animate-orb-1 pointer-events-none"
          style={{
            top: '-15%', left: '-15%',
            background: 'radial-gradient(circle, rgba(99,102,241,0.18) 0%, transparent 70%)',
            filter: 'blur(40px)',
          }}
        />
        <div
          className="absolute w-[500px] h-[500px] rounded-full animate-orb-2 pointer-events-none"
          style={{
            bottom: '-10%', right: '-10%',
            background: 'radial-gradient(circle, rgba(139,92,246,0.14) 0%, transparent 70%)',
            filter: 'blur(40px)',
          }}
        />
        <div
          className="absolute w-[300px] h-[300px] rounded-full animate-orb-3 pointer-events-none"
          style={{
            top: '40%', right: '5%',
            background: 'radial-gradient(circle, rgba(99,102,241,0.1) 0%, transparent 70%)',
            filter: 'blur(30px)',
          }}
        />

        {/* Grid overlay */}
        <div
          className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage: 'linear-gradient(#818cf8 1px, transparent 1px), linear-gradient(to right, #818cf8 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        {/* Content */}
        <div className="relative z-10 max-w-md">
          {/* Logo mark */}
          <div className="flex items-center gap-3 mb-16">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
            >
              <Shield className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold gradient-text">Fayllar</span>
          </div>

          {/* Headline */}
          <h2 className="text-5xl font-bold leading-[1.1] text-text-primary mb-6">
            Sizning fayllaringiz.{' '}
            <span className="gradient-text">Sizning kalitlaringiz.</span>
            <br />
            Mutlaq xavfsizlik.
          </h2>
          <p className="text-text-secondary text-lg leading-relaxed mb-12">
            Harbiy darajadagi shifrlash, to'liq brauzeringizda. Hatto biz ham fayllaringizni ko'ra olmaymiz.
          </p>

          {/* Feature badges */}
          <div className="space-y-3">
            {FEATURES.map(({ icon: Icon, label, desc }) => (
              <div
                key={label}
                className="flex items-center gap-4 px-5 py-4 rounded-2xl"
                style={{
                  background: 'rgba(99,102,241,0.06)',
                  border: '1px solid rgba(99,102,241,0.15)',
                }}
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.3), rgba(139,92,246,0.3))' }}
                >
                  <Icon className="w-4 h-4 text-accent-light" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-text-primary">{label}</p>
                  <p className="text-xs text-text-muted">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── RIGHT panel ─────────────────────────────────────────────────── */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-12 relative">

        {/* Subtle right-panel orb */}
        <div
          className="absolute top-1/4 right-1/4 w-96 h-96 rounded-full pointer-events-none"
          style={{
            background: 'radial-gradient(circle, rgba(99,102,241,0.06) 0%, transparent 70%)',
            filter: 'blur(60px)',
          }}
        />

        <div className="w-full max-w-sm relative">

          {/* Mobile logo */}
          <div className="flex items-center gap-3 justify-center mb-10 lg:hidden">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
            >
              <Shield className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-bold gradient-text">Fayllar</span>
          </div>

          {/* Heading */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-text-primary">Xush kelibsiz</h1>
            <p className="text-text-secondary text-sm mt-1.5">Shifrlangan seyfingizsga kiring</p>
          </div>

          {/* Glass card */}
          <div
            className={clsx(
              'rounded-2xl p-6',
              'bg-bg-elevated border border-border-subtle shadow-card',
              'shadow-card',
              shake && 'animate-shake'
            )}
          >
            <form onSubmit={handleSubmit} className="space-y-5">
              <Input
                label="Email"
                type="email"
                placeholder="siz@misol.com"
                icon={Mail}
                value={form.email}
                onChange={(e) => {
                  setForm((f) => ({ ...f, email: e.target.value }));
                  if (errors.email) setErrors((err) => ({ ...err, email: '' }));
                }}
                error={errors.email}
                autoComplete="email"
              />

              <Input
                label="Parol"
                type={showPassword ? 'text' : 'password'}
                placeholder="Parolingiz"
                icon={Lock}
                value={form.password}
                onChange={(e) => {
                  setForm((f) => ({ ...f, password: e.target.value }));
                  if (errors.password) setErrors((err) => ({ ...err, password: '' }));
                }}
                error={errors.password}
                autoComplete="current-password"
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-text-muted hover:text-text-secondary transition-colors p-0.5"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
              />

              <Button type="submit" className="w-full mt-2" isLoading={isLoading} size="lg">
                {!isLoading && <Lock className="w-4 h-4" />}
                Kirish
              </Button>
            </form>
          </div>

          {/* Footer */}
          <div className="mt-6 space-y-4">
            <p className="text-center text-sm text-text-muted">
              Akkauntingiz yo'qmi?{' '}
              <Link
                to="/register"
                className="text-accent-light hover:text-accent font-medium transition-colors"
              >
                Bepul yarating
              </Link>
            </p>
            <div className="flex items-center justify-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald" />
              <p className="text-xs text-text-muted">E2E shifrlangan · Zero-knowledge · AES-256</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
