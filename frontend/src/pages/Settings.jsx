import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Lock, User, Shield, HardDrive, Calendar,
  Eye, EyeOff, CheckCircle2, AlertCircle, Sparkles,
  KeyRound, AlertTriangle
} from 'lucide-react';
import { clsx } from 'clsx';
import { authApi } from '../lib/api';
import { useAuthStore } from '../hooks/useAuth';
import { formatBytes } from '../lib/crypto';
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
    if (!passwordForm.currentPassword) errors.currentPassword = 'Required';
    if (!passwordForm.newPassword) {
      errors.newPassword = 'Required';
    } else {
      if (passwordForm.newPassword.length < 8) errors.newPassword = 'At least 8 characters';
      else if (!/[A-Z]/.test(passwordForm.newPassword)) errors.newPassword = 'Must contain uppercase';
      else if (!/[a-z]/.test(passwordForm.newPassword)) errors.newPassword = 'Must contain lowercase';
      else if (!/[0-9]/.test(passwordForm.newPassword)) errors.newPassword = 'Must contain number';
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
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
      await authApi.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });

      setPasswordSuccess(true);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password changed. Please log in again.');

      // After password change, logout is required (server invalidates tokens)
      setTimeout(() => {
        logout();
        window.location.href = '/login';
      }, 2000);
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to change password';
      toast.error(msg);
      if (err.response?.status === 401) {
        setPasswordErrors({ currentPassword: 'Incorrect password' });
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
            <p className="text-xs font-semibold text-text-muted uppercase tracking-widest">Account</p>
          </div>
          <h1 className="text-2xl font-bold text-text-primary">Settings</h1>
          <p className="text-text-muted text-sm mt-1">Manage your profile and security</p>
        </div>

        {/* ── Profile ──────────────────────────────────────────────── */}
        <SectionCard>
          <SectionHeader icon={User} title="Profile" iconGradient="linear-gradient(135deg, #6366f1, #8b5cf6)" />
          <div className="px-6 py-2">
            <InfoRow
              icon={User}
              label="Email address"
              value={currentUser?.email || '—'}
            />
            <InfoRow
              icon={Calendar}
              label="Member since"
              value={currentUser?.createdAt
                ? new Date(currentUser.createdAt).toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : '—'}
            />
            <InfoRow
              icon={Calendar}
              label="Last login"
              value={currentUser?.lastLoginAt
                ? new Date(currentUser.lastLoginAt).toLocaleString()
                : '—'}
            />
          </div>
        </SectionCard>

        {/* ── Storage ──────────────────────────────────────────────── */}
        <SectionCard>
          <SectionHeader icon={HardDrive} title="Storage" iconGradient="linear-gradient(135deg, #10b981, #059669)" />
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
                    of {formatBytes(currentUser?.storageLimit || 0)} used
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
                    ? 'Almost full — consider deleting old files'
                    : storagePercent >= 70
                    ? 'Getting full'
                    : 'Plenty of space available'}
                </p>
              </div>
            </div>
          </div>
        </SectionCard>

        {/* ── Security ─────────────────────────────────────────────── */}
        <SectionCard>
          <SectionHeader icon={Shield} title="Security & Encryption" iconGradient="linear-gradient(135deg, #8b5cf6, #7c3aed)" />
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
                <p className="text-sm font-semibold text-emerald">End-to-end encrypted</p>
                <p className="text-xs text-text-muted mt-0.5">AES-256-GCM with PBKDF2 key derivation</p>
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
                <p className="text-sm font-semibold text-text-primary">Zero-knowledge architecture</p>
                <p className="text-xs text-text-muted mt-0.5">Server never sees your plaintext files or filenames</p>
              </div>
            </div>
          </div>
        </SectionCard>

        {/* ── Change password ───────────────────────────────────────── */}
        <SectionCard>
          <SectionHeader icon={Lock} title="Change Password" iconGradient="linear-gradient(135deg, #f59e0b, #d97706)" />
          <div className="px-6 py-5">
            {passwordSuccess ? (
              <div
                className="flex items-center gap-3 p-4 rounded-xl"
                style={{ background: 'rgba(16,185,129,0.07)', border: '1px solid rgba(16,185,129,0.18)' }}
              >
                <CheckCircle2 className="w-5 h-5 text-emerald shrink-0" />
                <p className="text-sm text-emerald">Password changed successfully. Redirecting to login…</p>
              </div>
            ) : (
              <form onSubmit={handleChangePassword} className="space-y-4">
                <Input
                  label="Current Password"
                  type={showPasswords.current ? 'text' : 'password'}
                  placeholder="Your current password"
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
                  label="New Password"
                  type={showPasswords.new ? 'text' : 'password'}
                  placeholder="At least 8 characters"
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
                  label="Confirm New Password"
                  type={showPasswords.confirm ? 'text' : 'password'}
                  placeholder="Repeat new password"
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
                    Changing your password will log you out of all sessions. You will need to re-download any files after re-logging in, as keys are derived from your password.
                  </p>
                </div>

                <Button type="submit" isLoading={isChangingPassword} className="w-full">
                  {!isChangingPassword && <Lock className="w-4 h-4" />}
                  Change Password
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
            <h2 className="text-sm font-semibold text-rose">Danger Zone</h2>
          </div>
          <div className="px-6 py-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-text-primary">Delete account</p>
                <p className="text-xs text-text-muted mt-0.5">
                  Permanently delete your account and all encrypted files
                </p>
              </div>
              <Button variant="danger" size="sm" disabled>
                Delete Account
              </Button>
            </div>
          </div>
        </div>

      </main>
    </div>
  );
}

export default Settings;
