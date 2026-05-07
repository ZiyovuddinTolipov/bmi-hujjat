import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Lock, User, Shield, HardDrive, Calendar,
  Eye, EyeOff, CheckCircle2, AlertCircle, Sparkles,
  KeyRound, AlertTriangle
} from 'lucide-react';
import { clsx } from 'clsx';
import { authApi, filesApi } from '../lib/api';
import { useAuthStore } from '../hooks/useAuth';
import { deriveKey, wrapKey, unwrapKey, generateSalt, base64ToBuffer, bufferToBase64, formatBytes } from '../lib/crypto';
import Navbar from '../components/Navbar';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import toast from 'react-hot-toast';

// ── Section card wrapper ─────────────────────────────────────────────────
function SectionCard({ children, className = '' }) {
  return (
    <div
      className={clsx(
        'rounded-2xl overflow-hidden bg-bg-elevated border border-border-subtle',
        className
      )}
    >
      {children}
    </div>
  );
}

// ── Section header ───────────────────────────────────────────────────────
function SectionHeader({ icon: Icon, title, iconGradient }) {
  return (
    <div className="flex items-center gap-3 px-6 py-5 border-b border-border-subtle">
      <div
        className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
        style={{ background: iconGradient || 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
      >
        <Icon className="w-4 h-4 text-white" />
      </div>
      <h2 className="text-sm font-semibold text-text-primary">{title}</h2>
    </div>
  );
}

// ── Info row ─────────────────────────────────────────────────────────────
function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center justify-between py-3.5 border-b border-border-subtle last:border-0">
      <div className="flex items-center gap-3 text-text-secondary">
        <Icon className="w-4 h-4 text-text-muted" />
        <span className="text-sm">{label}</span>
      </div>
      <span className="text-sm font-medium text-text-primary">{value}</span>
    </div>
  );
}

// ── Circular storage gauge ────────────────────────────────────────────────
function StorageGauge({ percent }) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - Math.min(percent, 100) / 100);

  const color =
    percent >= 90 ? '#f43f5e' :
    percent >= 70 ? '#f59e0b' :
    '#6366f1';

  const glowColor =
    percent >= 90 ? 'rgba(244,63,94,0.5)' :
    percent >= 70 ? 'rgba(245,158,11,0.5)' :
    'rgba(99,102,241,0.5)';

  return (
    <div className="relative w-28 h-28">
      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
        {/* Track */}
        <circle
          cx="50" cy="50" r={radius}
          fill="none"
          stroke="#1a1a2e"
          strokeWidth="8"
        />
        {/* Progress */}
        <circle
          cx="50" cy="50" r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{
            transition: 'stroke-dashoffset 1s cubic-bezier(0.16, 1, 0.3, 1)',
            filter: `drop-shadow(0 0 6px ${glowColor})`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-lg font-bold text-text-primary leading-none">{percent.toFixed(0)}%</p>
        <p className="text-[10px] text-text-muted mt-0.5">used</p>
      </div>
    </div>
  );
}

// ── Main Settings page ───────────────────────────────────────────────────
export function Settings() {
  const { user, updateUser, logout } = useAuthStore();
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  const { data: meData } = useQuery({
    queryKey: ['me'],
    queryFn: () => authApi.getMe().then((r) => r.data),
    staleTime: 60000,
  });

  useEffect(() => {
    if (meData?.user) {
      updateUser(meData.user);
    }
  }, [meData]);

  const currentUser = meData?.user || user;

  const storagePercent = currentUser
    ? Math.min((currentUser.storageUsed / currentUser.storageLimit) * 100, 100)
    : 0;

  const validatePassword = () => {
    const errors = {};
    if (!passwordForm.currentPassword) errors.currentPassword = 'Majburiy';
    if (!passwordForm.newPassword) {
      errors.newPassword = 'Majburiy';
    } else {
      if (passwordForm.newPassword.length < 8) errors.newPassword = 'Kamida 8 ta belgi';
      else if (!/[A-Z]/.test(passwordForm.newPassword)) errors.newPassword = 'Katta harf bo\'lishi shart';
      else if (!/[a-z]/.test(passwordForm.newPassword)) errors.newPassword = 'Kichik harf bo\'lishi shart';
      else if (!/[0-9]/.test(passwordForm.newPassword)) errors.newPassword = 'Raqam bo\'lishi shart';
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      errors.confirmPassword = 'Parollar mos kelmaydi';
    }
    setPasswordErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!validatePassword()) return;

    setIsChangingPassword(true);
    setPasswordSuccess(false);
    try {
      const keySalt = user?.keySalt;
      if (!keySalt) throw new Error('Missing keySalt');

      const oldSaltBytes = base64ToBuffer(keySalt);
      const oldWrappingKey = await deriveKey(passwordForm.currentPassword, oldSaltBytes);

      const newSaltBytes = generateSalt();
      const newKeySalt = bufferToBase64(newSaltBytes);
      const newWrappingKey = await deriveKey(passwordForm.newPassword, newSaltBytes);

      const { data: fileKeys } = await filesApi.getKeys();
      const reEncryptedKeys = await Promise.all(
        fileKeys.map(async (file) => {
          if (!file.keyIv) return null;
          const rawKey = await unwrapKey(file.encryptedKey, file.keyIv, oldWrappingKey);
          const { wrappedKey, iv: newKeyIv } = await wrapKey(rawKey, newWrappingKey);
          return { fileId: file._id, encryptedKey: wrappedKey, keyIv: newKeyIv };
        })
      );
      const validKeys = reEncryptedKeys.filter(Boolean);

      await authApi.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
        newKeySalt,
        reEncryptedKeys: validKeys,
      });

      setPasswordSuccess(true);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Parol o\'zgartirildi. Qayta kiring.');

      setTimeout(() => {
        logout();
        window.location.href = '/login';
      }, 2000);
    } catch (err) {
      const msg = err.response?.data?.error || 'Parol o\'zgartirib bo\'lmadi';
      toast.error(msg);
      if (err.response?.status === 401) {
        setPasswordErrors({ currentPassword: 'Noto\'g\'ri parol' });
      }
    } finally {
      setIsChangingPassword(false);
    }
  };

  const toggleShow = (field) => {
    setShowPasswords((s) => ({ ...s, [field]: !s[field] }));
  };

  const storageGradient =
    storagePercent >= 90 ? 'linear-gradient(90deg, #f43f5e, #e11d48)' :
    storagePercent >= 70 ? 'linear-gradient(90deg, #f59e0b, #d97706)' :
    'linear-gradient(90deg, #6366f1, #8b5cf6)';

  return (
    <div className="min-h-screen bg-bg-base page-enter">
      <Navbar />

      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-6">

        {/* Page header */}
        <div className="mb-2">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-4 h-4 text-accent" />
            <p className="text-xs font-semibold text-text-muted uppercase tracking-widest">Akkount</p>
          </div>
          <h1 className="text-2xl font-bold text-text-primary">Sozlamalar</h1>
          <p className="text-text-muted text-sm mt-1">Profil va xavfsizlikni boshqarish</p>
        </div>

        {/* ── Profile ──────────────────────────────────────────────── */}
        <SectionCard>
          <SectionHeader icon={User} title="Profil" iconGradient="linear-gradient(135deg, #6366f1, #8b5cf6)" />
          <div className="px-6 py-2">
            <InfoRow
              icon={User}
              label="Email manzil"
              value={currentUser?.email || '—'}
            />
            <InfoRow
              icon={Calendar}
              label="A'zo bo'lgan sana"
              value={currentUser?.createdAt
                ? new Date(currentUser.createdAt).toLocaleDateString('uz-UZ', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : '—'}
            />
            <InfoRow
              icon={Calendar}
              label="Oxirgi kirish"
              value={currentUser?.lastLoginAt
                ? new Date(currentUser.lastLoginAt).toLocaleString()
                : '—'}
            />
          </div>
        </SectionCard>

        {/* ── Storage ──────────────────────────────────────────────── */}
        <SectionCard>
          <SectionHeader icon={HardDrive} title="Xotira" iconGradient="linear-gradient(135deg, #10b981, #059669)" />
          <div className="px-6 py-5">
            <div className="flex items-center gap-6">
              {/* Circular gauge */}
              <StorageGauge percent={storagePercent} />

              {/* Details */}
              <div className="flex-1 space-y-3">
                <div>
                  <p className="text-2xl font-bold text-text-primary">
                    {formatBytes(currentUser?.storageUsed || 0)}
                  </p>
                  <p className="text-sm text-text-muted">
                    {formatBytes(currentUser?.storageLimit || 0)} dan ishlatilgan
                  </p>
                </div>
                {/* Bar */}
                <div className="w-full bg-border-subtle rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-out"
                    style={{ width: `${storagePercent}%`, background: storageGradient }}
                  />
                </div>
                <p className={clsx(
                  'text-xs font-medium',
                  storagePercent >= 90 ? 'text-rose' :
                  storagePercent >= 70 ? 'text-amber' :
                  'text-emerald'
                )}>
                  {storagePercent >= 90
                    ? 'Xotira to\'lib qolmoqda — eski fayllarni o\'chiring'
                    : storagePercent >= 70
                    ? 'Xotira dolmoqda'
                    : 'Yetarli bo\'sh joy bor'}
                </p>
              </div>
            </div>
          </div>
        </SectionCard>

        {/* ── Security ─────────────────────────────────────────────── */}
        <SectionCard>
          <SectionHeader icon={Shield} title="Xavfsizlik va shifrlash" iconGradient="linear-gradient(135deg, #8b5cf6, #7c3aed)" />
          <div className="px-6 py-5 space-y-3">
            {/* E2EE badge */}
            <div
              className="flex items-center gap-3 p-4 rounded-xl"
              style={{ background: 'rgba(16,185,129,0.07)', border: '1px solid rgba(16,185,129,0.18)' }}
            >
              <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-emerald/20">
                <CheckCircle2 className="w-4 h-4 text-emerald" />
              </div>
              <div>
                <p className="text-sm font-semibold text-emerald">E2E shifrlangan</p>
                <p className="text-xs text-text-muted mt-0.5">AES-256-GCM, PBKDF2 kalit hosil qilish</p>
              </div>
            </div>

            {/* Zero-knowledge badge */}
            <div
              className="flex items-center gap-3 p-4 rounded-xl"
              style={{ background: 'rgba(99,102,241,0.07)', border: '1px solid rgba(99,102,241,0.15)' }}
            >
              <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'rgba(99,102,241,0.2)' }}>
                <KeyRound className="w-4 h-4 text-accent-light" />
              </div>
              <div>
                <p className="text-sm font-semibold text-text-primary">Zero-knowledge arxitekturasi</p>
                <p className="text-xs text-text-muted mt-0.5">Server fayllaringizni va nomlarini hech qachon ko'rmaydi</p>
              </div>
            </div>
          </div>
        </SectionCard>

        {/* ── Change password ───────────────────────────────────────── */}
        <SectionCard>
          <SectionHeader icon={Lock} title="Parolni o'zgartirish" iconGradient="linear-gradient(135deg, #f59e0b, #d97706)" />
          <div className="px-6 py-5">
            {passwordSuccess ? (
              <div
                className="flex items-center gap-3 p-4 rounded-xl"
                style={{ background: 'rgba(16,185,129,0.07)', border: '1px solid rgba(16,185,129,0.18)' }}
              >
                <CheckCircle2 className="w-5 h-5 text-emerald shrink-0" />
                <p className="text-sm text-emerald">Parol muvaffaqiyatli o'zgartirildi. Kirish sahifasiga yo'naltirilmoqda…</p>
              </div>
            ) : (
              <form onSubmit={handleChangePassword} className="space-y-4">
                <Input
                  label="Joriy parol"
                  type={showPasswords.current ? 'text' : 'password'}
                  placeholder="Joriy parolingiz"
                  icon={Lock}
                  value={passwordForm.currentPassword}
                  onChange={(e) => {
                    setPasswordForm((f) => ({ ...f, currentPassword: e.target.value }));
                    if (passwordErrors.currentPassword) setPasswordErrors((err) => ({ ...err, currentPassword: '' }));
                  }}
                  error={passwordErrors.currentPassword}
                  autoComplete="current-password"
                  rightElement={
                    <button
                      type="button"
                      onClick={() => toggleShow('current')}
                      className="text-text-muted hover:text-text-secondary transition-colors p-0.5"
                      tabIndex={-1}
                    >
                      {showPasswords.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  }
                />

                <Input
                  label="Yangi parol"
                  type={showPasswords.new ? 'text' : 'password'}
                  placeholder="Kamida 8 ta belgi"
                  icon={Lock}
                  value={passwordForm.newPassword}
                  onChange={(e) => {
                    setPasswordForm((f) => ({ ...f, newPassword: e.target.value }));
                    if (passwordErrors.newPassword) setPasswordErrors((err) => ({ ...err, newPassword: '' }));
                  }}
                  error={passwordErrors.newPassword}
                  autoComplete="new-password"
                  rightElement={
                    <button
                      type="button"
                      onClick={() => toggleShow('new')}
                      className="text-text-muted hover:text-text-secondary transition-colors p-0.5"
                      tabIndex={-1}
                    >
                      {showPasswords.new ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  }
                />

                <Input
                  label="Yangi parolni tasdiqlash"
                  type={showPasswords.confirm ? 'text' : 'password'}
                  placeholder="Yangi parolni takrorlang"
                  icon={Lock}
                  value={passwordForm.confirmPassword}
                  onChange={(e) => {
                    setPasswordForm((f) => ({ ...f, confirmPassword: e.target.value }));
                    if (passwordErrors.confirmPassword) setPasswordErrors((err) => ({ ...err, confirmPassword: '' }));
                  }}
                  error={passwordErrors.confirmPassword}
                  autoComplete="new-password"
                  rightElement={
                    <button
                      type="button"
                      onClick={() => toggleShow('confirm')}
                      className="text-text-muted hover:text-text-secondary transition-colors p-0.5"
                      tabIndex={-1}
                    >
                      {showPasswords.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  }
                />

                {/* Warning */}
                <div
                  className="flex items-start gap-3 p-4 rounded-xl"
                  style={{ background: 'rgba(245,158,11,0.07)', border: '1px solid rgba(245,158,11,0.18)' }}
                >
                  <AlertCircle className="w-4 h-4 text-amber shrink-0 mt-0.5" />
                  <p className="text-xs text-amber leading-relaxed">
                    Parolni o'zgartirish barcha sessiyalardan chiqishga olib keladi. Qayta kirganingizdan so'ng fayllarni qayta yuklab olishingiz kerak bo'ladi, chunki kalitlar paroldan hosil qilinadi.
                  </p>
                </div>

                <Button type="submit" isLoading={isChangingPassword} className="w-full">
                  {!isChangingPassword && <Lock className="w-4 h-4" />}
                  Parolni o'zgartirish
                </Button>
              </form>
            )}
          </div>
        </SectionCard>

        {/* ── Danger zone ───────────────────────────────────────────── */}
        <div
          className="rounded-2xl overflow-hidden"
          style={{
            background: 'rgba(244,63,94,0.04)',
            border: '1px solid rgba(244,63,94,0.15)',
          }}
        >
          <div className="flex items-center gap-3 px-6 py-5 border-b" style={{ borderColor: 'rgba(244,63,94,0.12)' }}>
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: 'linear-gradient(135deg, #f43f5e, #e11d48)' }}
            >
              <AlertTriangle className="w-4 h-4 text-white" />
            </div>
            <h2 className="text-sm font-semibold text-rose">Xavfli zona</h2>
          </div>
          <div className="px-6 py-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-text-primary">Akkountni o'chirish</p>
                <p className="text-xs text-text-muted mt-0.5">
                  Akkount va barcha shifrlangan fayllarni butunlay o'chirish
                </p>
              </div>
              <Button variant="danger" size="sm" disabled>
                Akkountni o'chirish
              </Button>
            </div>
          </div>
        </div>

      </main>
    </div>
  );
}

export default Settings;
