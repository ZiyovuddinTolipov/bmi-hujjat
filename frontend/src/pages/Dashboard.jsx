import { useState, useCallback, useEffect } from 'react';
import { useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import {
  Files, HardDrive, Shield, Lock, Search,
  RefreshCw, SortAsc, SortDesc, Grid3x3, List,
  Upload, Sparkles
} from 'lucide-react';
import { clsx } from 'clsx';
import { filesApi } from '../lib/api';
import { useAuthStore } from '../hooks/useAuth';
import { formatBytes } from '../lib/crypto';
import Navbar from '../components/Navbar';
import UploadZone from '../components/UploadZone';
import FileCard from '../components/FileCard';
import ProgressBar from '../components/ui/ProgressBar';

// ── Greeting helper ──────────────────────────────────────────────────────
function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Xayrli tong';
  if (hour < 17) return 'Xayrli kun';
  return 'Xayrli kech';
}

function formatGreetingDate() {
  return new Date().toLocaleDateString('uz-UZ', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

// ── Stat card ────────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, sub, gradient, glow }) {
  return (
    <div className="stat-card group relative rounded-2xl p-5 bg-bg-elevated border border-border-subtle overflow-hidden">
      {/* Subtle background gradient */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
        style={{ background: `radial-gradient(ellipse at top left, ${glow} 0%, transparent 60%)` }}
      />

      <div className="relative z-10 flex items-center gap-4">
        {/* Icon */}
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105"
          style={{ background: gradient, boxShadow: `0 4px 16px ${glow}` }}
        >
          <Icon className="w-5 h-5 text-white" />
        </div>

        <div>
          <p className="text-xl font-bold text-text-primary leading-tight">{value}</p>
          <p className="text-sm text-text-muted mt-0.5">{label}</p>
          {sub && <p className="text-xs text-text-muted mt-0.5 opacity-70">{sub}</p>}
        </div>
      </div>
    </div>
  );
}

// ── Debounce hook ────────────────────────────────────────────────────────
function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

// ── Empty state SVG ──────────────────────────────────────────────────────
function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="relative mb-6">
        <svg width="80" height="80" viewBox="0 0 80 80" fill="none" className="opacity-40">
          <rect x="10" y="20" width="60" height="50" rx="8" fill="none" stroke="#6366f1" strokeWidth="1.5" />
          <rect x="10" y="20" width="60" height="14" rx="8" fill="none" stroke="#6366f1" strokeWidth="1.5" />
          <circle cx="22" cy="27" r="2.5" fill="#6366f1" />
          <circle cx="32" cy="27" r="2.5" fill="#8b5cf6" />
          <path d="M30 50 L40 42 L50 50 L58 44" stroke="#6366f1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M25 62 L55 62" stroke="#6366f1" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M32 56 L48 56" stroke="#8b5cf6" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="40" cy="12" r="6" fill="none" stroke="#6366f1" strokeWidth="1.5" />
          <path d="M40 9 L40 15 M37 12 L43 12" stroke="#6366f1" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%)', filter: 'blur(12px)' }}
        />
      </div>
      <h3 className="text-base font-semibold text-text-primary mb-2">Fayllar yo'q</h3>
      <p className="text-sm text-text-muted max-w-xs">
        Yuqoridagi zona ga fayl tashlang.{' '}
        <span className="gradient-text font-medium">Darhol shifrlangan holda saqlanadi.</span>
      </p>
    </div>
  );
}

// ── Skeleton card ────────────────────────────────────────────────────────
function SkeletonCard() {
  return (
    <div className="rounded-2xl p-4 bg-bg-elevated border border-border-subtle animate-pulse">
      <div className="flex items-start justify-between mb-4">
        <div className="w-11 h-11 skeleton rounded-xl" />
        <div className="w-6 h-6 skeleton rounded-lg" />
      </div>
      <div className="h-4 skeleton rounded-lg mb-3 w-3/4" />
      <div className="h-3 skeleton rounded-lg w-1/2 mb-4" />
      <div className="h-px bg-border-subtle mb-3" />
      <div className="flex gap-2">
        <div className="flex-1 h-8 skeleton rounded-lg" />
        <div className="flex-1 h-8 skeleton rounded-lg" />
        <div className="w-10 h-8 skeleton rounded-lg" />
      </div>
    </div>
  );
}

// ── Main Dashboard ───────────────────────────────────────────────────────
export function Dashboard() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [sortOrder, setSortOrder] = useState('desc');
  const [viewMode, setViewMode] = useState('grid');
  const [page, setPage] = useState(1);
  const [decryptedNames, setDecryptedNames] = useState({});
  const debouncedSearch = useDebounce(search, 300);

  const {
    data: filesData,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['files', page],
    queryFn: () => filesApi.list({ page, limit: 20 }).then((r) => r.data),
    placeholderData: keepPreviousData,
    staleTime: 30000,
  });

  const files = filesData?.files || [];
  const pagination = filesData?.pagination;

  const handleUploadComplete = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['files'] });
    queryClient.invalidateQueries({ queryKey: ['me'] });
  }, [queryClient]);

  const handleNameDecrypted = useCallback((id, name) => {
    setDecryptedNames((prev) => ({ ...prev, [id]: name }));
  }, []);

  const handleDelete = useCallback((deletedId) => {
    queryClient.setQueryData(['files', page], (old) => {
      if (!old) return old;
      return {
        ...old,
        files: old.files.filter((f) => (f._id || f.id) !== deletedId),
        pagination: { ...old.pagination, total: old.pagination.total - 1 },
      };
    });
    queryClient.invalidateQueries({ queryKey: ['me'] });
  }, [queryClient, page]);

  const storagePercent = user
    ? Math.min((user.storageUsed / user.storageLimit) * 100, 100)
    : 0;

  const storageGradient =
    storagePercent >= 90 ? 'linear-gradient(90deg, #f43f5e, #e11d48)' :
    storagePercent >= 70 ? 'linear-gradient(90deg, #f59e0b, #d97706)' :
    'linear-gradient(90deg, #6366f1, #8b5cf6)';

  const userName = user?.email?.split('@')[0] || 'there';

  const filteredFiles = [...files]
    .filter((file) => {
      if (!debouncedSearch) return true;
      const id = file._id || file.id;
      const name = decryptedNames[id] || '';
      return name.toLowerCase().includes(debouncedSearch.toLowerCase());
    })
    .sort((a, b) => {
      const da = new Date(a.createdAt);
      const db = new Date(b.createdAt);
      return sortOrder === 'desc' ? db - da : da - db;
    });

  return (
    <div className="min-h-screen bg-bg-base page-enter">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">

        {/* ── Hero: Greeting ─────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-accent" />
              <p className="text-xs font-semibold text-text-muted uppercase tracking-widest">
                {formatGreetingDate()}
              </p>
            </div>
            <h1 className="text-3xl font-bold text-text-primary">
              {getGreeting()},{' '}
              <span className="gradient-text">{userName}</span>
            </h1>
          </div>
        </div>

        {/* ── Stat cards ─────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            icon={Files}
            label="Jami fayllar"
            value={pagination?.total ?? files.length}
            gradient="linear-gradient(135deg, #6366f1, #8b5cf6)"
            glow="rgba(99,102,241,0.35)"
          />
          <StatCard
            icon={HardDrive}
            label="Ishlatilgan xotira"
            value={formatBytes(user?.storageUsed || 0)}
            sub={`of ${formatBytes(user?.storageLimit || 0)}`}
            gradient={
              storagePercent >= 90
                ? 'linear-gradient(135deg, #f43f5e, #e11d48)'
                : 'linear-gradient(135deg, #10b981, #059669)'
            }
            glow={
              storagePercent >= 90
                ? 'rgba(244,63,94,0.35)'
                : 'rgba(16,185,129,0.35)'
            }
          />
          <StatCard
            icon={Shield}
            label="Shifrlash"
            value="AES-256"
            sub="Zero-knowledge E2EE"
            gradient="linear-gradient(135deg, #8b5cf6, #7c3aed)"
            glow="rgba(139,92,246,0.35)"
          />
        </div>

        {/* ── Storage progress bar ───────────────────────────────────── */}
        <div
          className="rounded-2xl p-5 bg-bg-elevated border border-border-subtle"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-text-muted" />
              <p className="text-sm font-semibold text-text-secondary">Xotira holati</p>
            </div>
            <div className="flex items-center gap-3">
              <p className="text-sm text-text-muted">
                {formatBytes(user?.storageUsed || 0)} / {formatBytes(user?.storageLimit || 0)}
              </p>
              <span
                className="text-xs font-bold px-2 py-0.5 rounded-full"
                style={{
                  background:
                    storagePercent >= 90 ? 'rgba(244,63,94,0.12)' :
                    storagePercent >= 70 ? 'rgba(245,158,11,0.12)' :
                    'rgba(99,102,241,0.12)',
                  color:
                    storagePercent >= 90 ? '#f43f5e' :
                    storagePercent >= 70 ? '#f59e0b' :
                    '#818cf8',
                }}
              >
                {storagePercent.toFixed(1)}%
              </span>
            </div>
          </div>
          <div className="w-full bg-border-subtle rounded-full h-2 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700 ease-out"
              style={{ width: `${storagePercent}%`, background: storageGradient }}
            />
          </div>
        </div>

        {/* ── Upload zone ────────────────────────────────────────────── */}
        <div>
          <div className="flex items-center gap-2.5 mb-4">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
            >
              <Upload className="w-3.5 h-3.5 text-white" />
            </div>
            <h2 className="text-base font-semibold text-text-primary">Fayl yuklash</h2>
          </div>
          <UploadZone onUploadComplete={handleUploadComplete} />
        </div>

        {/* ── Files section ──────────────────────────────────────────── */}
        <div>
          {/* Section header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2.5">
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center"
                style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.2)' }}
              >
                <Lock className="w-3.5 h-3.5 text-accent" />
              </div>
              <h2 className="text-base font-semibold text-text-primary">
                Shifrlangan fayllar
                {pagination?.total > 0 && (
                  <span className="ml-2 text-xs font-normal text-text-muted">
                    {pagination.total}
                  </span>
                )}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              {/* Floating search bar */}
              <div
                className={clsx(
                  'relative flex items-center gap-2 px-3 py-2 rounded-xl border transition-all duration-200',
                  searchFocused || search
                    ? 'border-border-focus bg-bg-elevated w-52 ring-2 ring-accent/15'
                    : 'border-border-subtle bg-bg-elevated w-36 hover:border-border-default'
                )}
              >
                <Search className="w-3.5 h-3.5 text-text-muted shrink-0" />
                <input
                  type="text"
                  placeholder="Fayllarni qidirish…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                  className="flex-1 text-sm bg-transparent text-text-primary placeholder-text-muted focus:outline-none min-w-0"
                />
                {search && (
                  <button
                    onClick={() => setSearch('')}
                    className="text-text-muted hover:text-text-secondary transition-colors shrink-0"
                  >
                    <Files className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Sort */}
              <button
                onClick={() => setSortOrder((s) => (s === 'desc' ? 'asc' : 'desc'))}
                className="w-9 h-9 rounded-xl border border-border-subtle hover:border-border-default bg-bg-elevated hover:bg-bg-overlay text-text-muted hover:text-text-secondary transition-all duration-150 flex items-center justify-center"
                title="Sort order"
              >
                {sortOrder === 'desc' ? <SortDesc className="w-4 h-4" /> : <SortAsc className="w-4 h-4" />}
              </button>

              {/* View mode */}
              <button
                onClick={() => setViewMode((v) => (v === 'grid' ? 'list' : 'grid'))}
                className="w-9 h-9 rounded-xl border border-border-subtle hover:border-border-default bg-bg-elevated hover:bg-bg-overlay text-text-muted hover:text-text-secondary transition-all duration-150 flex items-center justify-center"
                title="Toggle view"
              >
                {viewMode === 'grid' ? <List className="w-4 h-4" /> : <Grid3x3 className="w-4 h-4" />}
              </button>

              {/* Refresh */}
              <button
                onClick={() => refetch()}
                className="w-9 h-9 rounded-xl border border-border-subtle hover:border-border-default bg-bg-elevated hover:bg-bg-overlay text-text-muted hover:text-text-secondary transition-all duration-150 flex items-center justify-center"
                title="Refresh"
              >
                <RefreshCw className={clsx('w-4 h-4', isLoading && 'animate-spin')} />
              </button>
            </div>
          </div>

          {/* Content */}
          {isLoading ? (
            <div className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'
                : 'space-y-3'
            }>
              {Array.from({ length: 8 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center mb-4"
                style={{ background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.2)' }}
              >
                <Shield className="w-5 h-5 text-rose" />
              </div>
              <p className="text-text-primary font-semibold mb-1">Fayllar yuklanmadi</p>
              <p className="text-text-muted text-sm mb-4">Xatolik yuz berdi. Qayta urinib ko'ring.</p>
              <button
                onClick={() => refetch()}
                className="text-sm text-accent hover:text-accent-light transition-colors"
              >
                Qayta urinish
              </button>
            </div>
          ) : filteredFiles.length === 0 && debouncedSearch ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center mb-4"
                style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.15)' }}
              >
                <Search className="w-5 h-5 text-accent" />
              </div>
              <p className="text-text-primary font-semibold mb-1">Natija yo'q</p>
              <p className="text-text-muted text-sm">"{debouncedSearch}" bo'yicha fayl topilmadi</p>
            </div>
          ) : files.length === 0 ? (
            <EmptyState />
          ) : (
            <>
              <div
                className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'
                    : 'space-y-3'
                }
              >
                {filteredFiles.map((file) => (
                  <FileCard
                    key={file._id || file.id}
                    file={file}
                    onDelete={handleDelete}
                    onShare={() => {}}
                    onNameDecrypted={handleNameDecrypted}
                  />
                ))}
              </div>

              {/* Pagination */}
              {pagination && pagination.pages > 1 && (
                <div className="flex items-center justify-center gap-3 mt-8">
                  <button
                    disabled={page === 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="px-4 py-2 text-sm rounded-xl border border-border-subtle bg-bg-elevated hover:border-border-default hover:bg-bg-overlay text-text-secondary disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-150"
                  >
                    Oldingi
                  </button>
                  <span className="text-sm text-text-muted px-3 py-2 rounded-xl bg-bg-elevated border border-border-subtle">
                    {page} / {pagination.pages}
                  </span>
                  <button
                    disabled={page >= pagination.pages}
                    onClick={() => setPage((p) => p + 1)}
                    className="px-4 py-2 text-sm rounded-xl border border-border-subtle bg-bg-elevated hover:border-border-default hover:bg-bg-overlay text-text-secondary disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-150"
                  >
                    Keyingi
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
