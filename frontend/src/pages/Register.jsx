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

const STRENGTH_LABELS = ['', 'Zaif', 'O\'rtacha', 'Yaxshi', 'Kuchli'];
const STRENGTH_COLORS = [
  '',
  'bg-rose',
  'bg-amber',
  'bg-amber',
  'bg-emerald',
];
const STRENGTH_GLOW = [
  '',
  'shadow-glow-danger',
  '',
  '',
  'shadow-glow-emerald',
];

function getPasswordStrength(password) {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  return score;
}

function PasswordStrengthBar({ password }) {
  const strength = getPasswordStrength(password);
  if (!password) return null;

  return (
    <div className="mt-3 space-y-2">
      {/* Segment bar */}
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={clsx(
              'h-1 flex-1 rounded-full transition-all duration-300',
              i <= strength ? STRENGTH_COLORS[strength] : 'bg-border-default'
            )}
          />
        ))}
      </div>
      <div className="flex items-center justify-between">
        <p className={clsx(
          'text-xs font-medium transition-colors',
          strength <= 1 ? 'text-rose' :
          strength <= 3 ? 'text-amber' :
          'text-emerald'
        )}>
          {STRENGTH_LABELS[strength] || 'Weak'}
        </p>
        <div className="flex gap-3">
          {[
            { ok: password.length >= 8, label: '8+ belgi' },
            { ok: /[A-Z]/.test(password), label: 'A-Z' },
            { ok: /[0-9]/.test(password), label: '0-9' },
          ].map(({ ok, label }) => (
            <span
              key={label}
              className={clsx(
                'text-xs transition-colors',
                ok ? 'text-emerald' : 'text-text-muted'
              )}
            >
              {ok ? '✓' : '·'} {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Register() {
  const [form, setForm] = useState({ email: '', password: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [shake, setShake] = useState(false);
  const { login } = useAuthStore();
  const navigate = useNavigate();

  const validate = () => {
    const newErrors = {};
    if (!form.email) newErrors.email = 'Email kiritish shart';
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) newErrors.email = 'Email manzil noto\'g\'ri';

    if (!form.password) {
      newErrors.password = 'Parol kiritish shart';
    } else {
      if (form.password.length < 8) newErrors.password = 'Kamida 8 ta belgi kerak';
      else if (!/[A-Z]/.test(form.password)) newErrors.password = 'Katta harf bo\'lishi shart';
      else if (!/[a-z]/.test(form.password)) newErrors.password = 'Kichik harf bo\'lishi shart';
      else if (!/[0-9]/.test(form.password)) newErrors.password = 'Raqam bo\'lishi shart';
    }

    if (!form.confirmPassword) {
      newErrors.confirmPassword = 'Parolni tasdiqlang';
    } else if (form.password !== form.confirmPassword) {
      newErrors.confirmPassword = 'Parollar mos kelmaydi';
    }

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
      const response = await authApi.register({ email: form.email, password: form.password });
      const { user, accessToken, refreshToken, keySalt } = response.data;
      if (keySalt) {
        await storeWrappingKeyFromPassword(form.password, keySalt);
      }
      login(user, accessToken, refreshToken);
      navigate('/dashboard');
      toast.success('Akkount yaratildi! Fayllar\'ga xush kelibsiz.');
    } catch (err) {
      const msg = err.response?.data?.error || 'Ro\'yxatdan o\'tish muvaffaqiyatsiz';
      toast.error(msg);
      if (err.response?.status === 409) {
        setErrors({ email: 'Bu email allaqachon ro\'yxatdan o\'tgan' });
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
          className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage: 'linear-gradient(#818cf8 1px, transparent 1px), linear-gradient(to right, #818cf8 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        <div className="relative z-10 max-w-md">
          <div className="flex items-center gap-3 mb-16">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
            >
              <Shield className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold gradient-text">Fayllar</span>
          </div>

          <h2 className="text-5xl font-bold leading-[1.1] text-text-primary mb-6">
            Sizning seyfingiz,{' '}
            <span className="gradient-text">sizning qoidalaringiz.</span>
          </h2>
          <p className="text-text-secondary text-lg leading-relaxed mb-12">
            Akkount yarating va shifrlangan fayllarni yuklashni boshlang. Ishonch shart emas — faqat matematika.
          </p>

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
            <h1 className="text-2xl font-bold text-text-primary">Akkount yaratish</h1>
            <p className="text-text-secondary text-sm mt-1.5">Shifrlangan seyfinggiz kutmoqda</p>
          </div>

          {/* Glass card */}
          <div
            className={clsx(
              'rounded-2xl p-6',
              'bg-bg-elevated border border-border-subtle',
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

              <div>
                <Input
                  label="Parol"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Kamida 8 ta belgi"
                  icon={Lock}
                  value={form.password}
                  onChange={(e) => {
                    setForm((f) => ({ ...f, password: e.target.value }));
                    if (errors.password) setErrors((err) => ({ ...err, password: '' }));
                  }}
                  error={errors.password}
                  autoComplete="new-password"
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
                <PasswordStrengthBar password={form.password} />
              </div>

              <Input
                label="Parolni tasdiqlash"
                type={showConfirm ? 'text' : 'password'}
                placeholder="Parolni takrorlang"
                icon={Lock}
                value={form.confirmPassword}
                onChange={(e) => {
                  setForm((f) => ({ ...f, confirmPassword: e.target.value }));
                  if (errors.confirmPassword) setErrors((err) => ({ ...err, confirmPassword: '' }));
                }}
                error={errors.confirmPassword}
                autoComplete="new-password"
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="text-text-muted hover:text-text-secondary transition-colors p-0.5"
                    tabIndex={-1}
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
              />

              <Button type="submit" className="w-full mt-2" isLoading={isLoading} size="lg">
                {!isLoading && <Shield className="w-4 h-4" />}
                Xavfsiz akkount yaratish
              </Button>
            </form>
          </div>

          {/* Footer */}
          <div className="mt-6 space-y-4">
            <p className="text-center text-sm text-text-muted">
              Akkauntingiz bormi?{' '}
              <Link
                to="/login"
                className="text-accent-light hover:text-accent font-medium transition-colors"
              >
                Kiring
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

export default Register;
