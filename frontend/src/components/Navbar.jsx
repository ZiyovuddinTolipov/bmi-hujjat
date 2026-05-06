import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Shield, LogOut, Settings, LayoutDashboard, ChevronDown, Bell, ShieldCheck } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { clsx } from 'clsx';
import { useAuthStore } from '../hooks/useAuth';
import { authApi } from '../lib/api';
import toast from 'react-hot-toast';
import { formatBytes } from '../lib/crypto';

export function Navbar() {
  const { user, logout, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Ignore errors on logout
    } finally {
      logout();
      navigate('/login');
      toast.success('Chiqildi');
    }
  };

  if (!isAuthenticated) return null;

  const storagePercent = user
    ? Math.min((user.storageUsed / user.storageLimit) * 100, 100)
    : 0;

  const storageColor =
    storagePercent >= 90 ? 'bg-rose' :
    storagePercent >= 70 ? 'bg-amber' :
    'bg-gradient-accent';

  const initials = user?.email?.[0]?.toUpperCase() || 'U';

  return (
    <nav
      className="sticky top-0 z-40"
      style={{
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
        background: 'rgba(4, 4, 10, 0.85)',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* ── Logo ───────────────────────────────────────────────── */}
          <Link to="/dashboard" className="flex items-center gap-3 group shrink-0">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 group-hover:scale-105"
              style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
            >
              <Shield className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-base gradient-text hidden sm:block">Fayllar</span>
          </Link>

          {/* ── Right side ─────────────────────────────────────────── */}
          <div className="flex items-center gap-2">

            {/* Storage pill */}
            <div
              className="hidden md:flex items-center gap-3 px-4 py-2 rounded-full"
              style={{
                background: 'rgba(99,102,241,0.06)',
                border: '1px solid rgba(99,102,241,0.12)',
              }}
            >
              <div className="text-right">
                <p className="text-xs font-medium text-text-primary leading-none">
                  {formatBytes(user?.storageUsed || 0)}
                </p>
                <p className="text-[10px] text-text-muted leading-none mt-0.5">
                  of {formatBytes(user?.storageLimit || 0)}
                </p>
              </div>
              {/* Mini progress bar */}
              <div className="w-16 h-1 bg-border-subtle rounded-full overflow-hidden">
                <div
                  className={clsx('h-full rounded-full transition-all duration-700', storageColor)}
                  style={{ width: `${storagePercent}%` }}
                />
              </div>
            </div>

            {/* Notification bell (static) */}
            <button
              className="w-9 h-9 rounded-xl flex items-center justify-center text-text-muted hover:text-text-secondary hover:bg-white/[0.04] transition-all duration-150"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
            </button>

            {/* Avatar dropdown */}
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className={clsx(
                  'flex items-center gap-2.5 px-3 py-2 rounded-xl transition-all duration-150',
                  menuOpen
                    ? 'bg-white/[0.06] border border-border-default'
                    : 'hover:bg-white/[0.04] border border-transparent'
                )}
              >
                {/* Avatar */}
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                  style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
                >
                  {initials}
                </div>
                <p className="hidden sm:block text-sm font-medium text-text-primary max-w-[140px] truncate">
                  {user?.email}
                </p>
                <ChevronDown
                  className={clsx(
                    'w-3.5 h-3.5 text-text-muted transition-transform duration-200 shrink-0',
                    menuOpen && 'rotate-180'
                  )}
                />
              </button>

              {/* Dropdown */}
              {menuOpen && (
                <div
                  className="absolute right-0 top-full mt-2 w-60 rounded-2xl shadow-modal animate-scale-in overflow-hidden"
                  style={{
                    background: 'rgba(14, 14, 26, 0.97)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    backdropFilter: 'blur(20px)',
                  }}
                >
                  {/* User info header */}
                  <div className="px-4 pt-4 pb-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0"
                        style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
                      >
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-text-primary truncate">{user?.email}</p>
                        <p className="text-xs text-text-muted mt-0.5">Bepul tarif</p>
                      </div>
                    </div>
                  </div>

                  {/* Storage info */}
                  <div
                    className="mx-3 mb-2 px-3 py-3 rounded-xl"
                    style={{ background: 'rgba(99,102,241,0.07)', border: '1px solid rgba(99,102,241,0.12)' }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-medium text-text-secondary">Xotira</p>
                      <p className="text-xs text-text-muted">
                        {storagePercent.toFixed(0)}%
                      </p>
                    </div>
                    <div className="w-full bg-border-subtle rounded-full h-1.5 overflow-hidden">
                      <div
                        className={clsx('h-full rounded-full transition-all duration-700', storageColor)}
                        style={{ width: `${storagePercent}%` }}
                      />
                    </div>
                    <p className="text-xs text-text-muted mt-2">
                      {formatBytes(user?.storageUsed || 0)} / {formatBytes(user?.storageLimit || 0)}
                    </p>
                  </div>

                  {/* Divider */}
                  <div className="h-px bg-border-subtle mx-3 my-1" />

                  {/* Menu items */}
                  <div className="p-1.5">
                    <Link
                      to="/dashboard"
                      onClick={() => setMenuOpen(false)}
                      className={clsx(
                        'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-150',
                        location.pathname === '/dashboard'
                          ? 'text-accent bg-accent-muted'
                          : 'text-text-secondary hover:text-text-primary hover:bg-white/[0.04]'
                      )}
                    >
                      <LayoutDashboard className="w-4 h-4" />
                      Bosh sahifa
                    </Link>
                    <Link
                      to="/settings"
                      onClick={() => setMenuOpen(false)}
                      className={clsx(
                        'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-150',
                        location.pathname === '/settings'
                          ? 'text-accent bg-accent-muted'
                          : 'text-text-secondary hover:text-text-primary hover:bg-white/[0.04]'
                      )}
                    >
                      <Settings className="w-4 h-4" />
                      Sozlamalar
                    </Link>

                    {user?.isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setMenuOpen(false)}
                        className={clsx(
                          'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-150',
                          location.pathname === '/admin'
                            ? 'text-accent bg-accent-muted'
                            : 'text-text-secondary hover:text-text-primary hover:bg-white/[0.04]'
                        )}
                      >
                        <ShieldCheck className="w-4 h-4" />
                        Admin panel
                      </Link>
                    )}

                    <div className="h-px bg-border-subtle mx-1 my-1" />

                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-rose hover:bg-rose-muted transition-all duration-150"
                    >
                      <LogOut className="w-4 h-4" />
                      Chiqish
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
