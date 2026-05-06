import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, FileIcon, HardDrive, Shield, Trash2, Ban, CheckCircle,
  ChevronLeft, ChevronRight, Settings, Edit2, Check, X, Save,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useAuthStore } from '../hooks/useAuth';
import api from '../lib/api';
import { formatBytes } from '../lib/crypto';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';

const GB = 1024 * 1024 * 1024;
const MB = 1024 * 1024;

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="rounded-2xl p-5 flex items-center gap-4"
      style={{ background: 'rgba(14,14,26,0.8)', border: '1px solid rgba(255,255,255,0.06)' }}>
      <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
        style={{ background: `rgba(${color},0.15)` }}>
        <Icon className="w-6 h-6" style={{ color: `rgb(${color})` }} />
      </div>
      <div>
        <p className="text-2xl font-bold text-text-primary">{value}</p>
        <p className="text-sm text-text-muted">{label}</p>
      </div>
    </div>
  );
}

function StorageLimitEditor({ userId, current, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState((current / GB).toFixed(1));
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const bytes = parseFloat(val) * GB;
    if (isNaN(bytes) || bytes < MB) { toast.error('Minimum 0.001 GB'); return; }
    setSaving(true);
    try {
      await api.patch(`/api/admin/users/${userId}/storage-limit`, { storageLimit: Math.round(bytes) });
      toast.success('Limit saqlandi');
      setEditing(false);
      onSaved(Math.round(bytes));
    } catch (err) {
      toast.error(err.response?.data?.error || 'Xato');
    } finally {
      setSaving(false);
    }
  };

  if (!editing) {
    return (
      <button onClick={() => setEditing(true)}
        className="flex items-center gap-1 text-xs text-text-muted hover:text-accent-light transition-colors group">
        <span>{formatBytes(current)}</span>
        <Edit2 className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
      </button>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <input
        type="number" step="0.5" min="0.001"
        value={val}
        onChange={(e) => setVal(e.target.value)}
        className="w-16 px-2 py-0.5 text-xs rounded-lg bg-bg-overlay border border-border-default text-text-primary outline-none focus:border-accent"
        autoFocus
      />
      <span className="text-xs text-text-muted">GB</span>
      <button onClick={save} disabled={saving}
        className="p-1 rounded text-emerald hover:bg-emerald/10 transition-colors">
        <Check className="w-3.5 h-3.5" />
      </button>
      <button onClick={() => setEditing(false)}
        className="p-1 rounded text-text-muted hover:bg-white/[0.04] transition-colors">
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

function UsersTab({ stats, onStatsRefresh }) {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchUsers = useCallback(async (p = 1) => {
    setLoading(true);
    try {
      const res = await api.get(`/api/admin/users?page=${p}&limit=15`);
      setUsers(res.data.users);
      setTotal(res.data.total);
      setPage(res.data.page);
      setPages(res.data.pages);
    } catch { toast.error('Yuklab bo\'lmadi'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchUsers(1); }, [fetchUsers]);

  const handleDelete = async (id, email) => {
    if (!confirm(`"${email}" o'chirilsinmi? Barcha fayllar ham o'chadi.`)) return;
    try {
      await api.delete(`/api/admin/users/${id}`);
      toast.success('O\'chirildi');
      fetchUsers(page);
      onStatsRefresh();
    } catch (err) { toast.error(err.response?.data?.error || 'Xato'); }
  };

  const handleToggle = async (id) => {
    try {
      const res = await api.patch(`/api/admin/users/${id}/toggle`);
      toast.success(res.data.message);
      setUsers((prev) => prev.map((u) => u._id === id ? { ...u, isActive: res.data.isActive } : u));
    } catch (err) { toast.error(err.response?.data?.error || 'Xato'); }
  };

  const handleLimitSaved = (id, newLimit) => {
    setUsers((prev) => prev.map((u) => u._id === id ? { ...u, storageLimit: newLimit } : u));
  };

  if (loading) return <div className="flex justify-center py-16"><div className="w-6 h-6 rounded-full border-2 border-accent/30 border-t-accent animate-spin" /></div>;

  return (
    <div>
      <p className="text-xs text-text-muted mb-4">Jami: {total} ta foydalanuvchi</p>
      <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead style={{ background: 'rgba(14,14,26,0.9)' }}>
              <tr>
                {['Email', 'Holat', 'Fayllar', 'Ishlatilgan', 'Limit (tahrirlash)', 'Amallar'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-text-muted uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map((u, i) => {
                const pct = u.storageLimit > 0 ? Math.min((u.storageUsed / u.storageLimit) * 100, 100) : 0;
                return (
                  <tr key={u._id} className="border-t border-border-subtle hover:bg-white/[0.02] transition-colors"
                    style={{ background: i % 2 === 0 ? 'rgba(8,8,15,0.6)' : 'rgba(14,14,26,0.4)' }}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                          style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
                          {u.email[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm text-text-primary">{u.email}</p>
                          {u.isAdmin && <span className="text-xs text-accent-light">Admin</span>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={clsx('px-2 py-1 rounded-full text-xs font-medium',
                        u.isActive ? 'bg-emerald/10 text-emerald' : 'bg-rose/10 text-rose')}>
                        {u.isActive ? 'Faol' : 'Bloklangan'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-text-secondary">{u.fileCount ?? 0} ta</td>
                    <td className="px-4 py-3">
                      <div className="space-y-1">
                        <p className="text-xs text-text-secondary">{formatBytes(u.storageUsed || 0)}</p>
                        <div className="w-20 h-1 bg-border-subtle rounded-full overflow-hidden">
                          <div className={clsx('h-full rounded-full', pct >= 90 ? 'bg-rose' : pct >= 70 ? 'bg-amber' : 'bg-gradient-accent')}
                            style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StorageLimitEditor
                        userId={u._id}
                        current={u.storageLimit}
                        onSaved={(limit) => handleLimitSaved(u._id, limit)}
                      />
                    </td>
                    <td className="px-4 py-3">
                      {!u.isAdmin && (
                        <div className="flex items-center gap-1">
                          <button onClick={() => handleToggle(u._id)}
                            title={u.isActive ? 'Bloklash' : 'Faollashtirish'}
                            className="p-1.5 rounded-lg text-text-muted hover:text-amber hover:bg-amber/10 transition-all">
                            {u.isActive ? <Ban className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                          </button>
                          <button onClick={() => handleDelete(u._id, u.email)}
                            title="O'chirish"
                            className="p-1.5 rounded-lg text-text-muted hover:text-rose hover:bg-rose/10 transition-all">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3"
            style={{ borderTop: '1px solid rgba(255,255,255,0.06)', background: 'rgba(14,14,26,0.9)' }}>
            <p className="text-xs text-text-muted">Jami: {total} ta</p>
            <div className="flex items-center gap-2">
              <button onClick={() => fetchUsers(page - 1)} disabled={page <= 1}
                className="p-1.5 rounded-lg text-text-muted hover:text-text-primary disabled:opacity-30">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs text-text-secondary">{page} / {pages}</span>
              <button onClick={() => fetchUsers(page + 1)} disabled={page >= pages}
                className="p-1.5 rounded-lg text-text-muted hover:text-text-primary disabled:opacity-30">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SettingsTab() {
  const [settings, setSettings] = useState(null);
  const [form, setForm] = useState({ defaultStorageLimit: '', maxFileSize: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/api/admin/settings').then((res) => {
      setSettings(res.data);
      setForm({
        defaultStorageLimit: (res.data.defaultStorageLimit / GB).toFixed(1),
        maxFileSize: (res.data.maxFileSize / MB).toFixed(0),
      });
    }).catch(() => toast.error('Sozlamalarni yuklab bo\'lmadi'));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.patch('/api/admin/settings', {
        defaultStorageLimit: Math.round(parseFloat(form.defaultStorageLimit) * GB),
        maxFileSize: Math.round(parseInt(form.maxFileSize) * MB),
      });
      toast.success('Sozlamalar saqlandi');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Xato');
    } finally {
      setSaving(false);
    }
  };

  if (!settings) return <div className="flex justify-center py-16"><div className="w-6 h-6 rounded-full border-2 border-accent/30 border-t-accent animate-spin" /></div>;

  return (
    <div className="max-w-xl space-y-6">
      <div className="rounded-2xl p-6 space-y-5"
        style={{ background: 'rgba(14,14,26,0.8)', border: '1px solid rgba(255,255,255,0.06)' }}>
        <h3 className="text-base font-semibold text-text-primary">Global sozlamalar</h3>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-text-secondary">
            Yangi foydalanuvchilar uchun default xotira (GB)
          </label>
          <p className="text-xs text-text-muted">Ro'yxatdan o'tgan yangi userlar shu limitga ega bo'ladi</p>
          <div className="flex items-center gap-2 mt-2">
            <input
              type="number" step="0.5" min="0.1"
              value={form.defaultStorageLimit}
              onChange={(e) => setForm((f) => ({ ...f, defaultStorageLimit: e.target.value }))}
              className="w-32 px-3 py-2 rounded-xl bg-bg-overlay border border-border-default text-text-primary text-sm outline-none focus:border-accent transition-colors"
            />
            <span className="text-sm text-text-muted">GB</span>
            <span className="text-xs text-text-muted">({form.defaultStorageLimit && !isNaN(parseFloat(form.defaultStorageLimit)) ? formatBytes(parseFloat(form.defaultStorageLimit) * GB) : '—'})</span>
          </div>
        </div>

        <div className="h-px bg-border-subtle" />

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-text-secondary">
            Maksimal fayl hajmi (MB)
          </label>
          <p className="text-xs text-text-muted">Bir vaqtda yuklanishi mumkin bo'lgan eng katta fayl hajmi</p>
          <div className="flex items-center gap-2 mt-2">
            <input
              type="number" step="10" min="1"
              value={form.maxFileSize}
              onChange={(e) => setForm((f) => ({ ...f, maxFileSize: e.target.value }))}
              className="w-32 px-3 py-2 rounded-xl bg-bg-overlay border border-border-default text-text-primary text-sm outline-none focus:border-accent transition-colors"
            />
            <span className="text-sm text-text-muted">MB</span>
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white transition-all duration-200 hover:opacity-90 disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saqlanmoqda...' : 'Saqlash'}
        </button>
      </div>

      <div className="rounded-2xl p-5"
        style={{ background: 'rgba(99,102,241,0.05)', border: '1px solid rgba(99,102,241,0.15)' }}>
        <p className="text-xs font-semibold text-accent-light mb-2">Eslatma</p>
        <ul className="text-xs text-text-muted space-y-1">
          <li>· Default xotira faqat yangi ro'yxatdan o'tuvchilarga ta'sir qiladi</li>
          <li>· Mavjud foydalanuvchilarni limitini Foydalanuvchilar tabidan o'zgartiring</li>
          <li>· Fayl hajmi chekovi darhol kuchga kiradi</li>
        </ul>
      </div>
    </div>
  );
}

const TABS = [
  { key: 'users', label: 'Foydalanuvchilar', icon: Users },
  { key: 'settings', label: 'Sozlamalar', icon: Settings },
];

export function Admin() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [tab, setTab] = useState('users');

  useEffect(() => {
    if (user && !user.isAdmin) navigate('/dashboard');
  }, [user, navigate]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await api.get('/api/admin/stats');
      setStats(res.data);
    } catch { toast.error('Statistika yuklanmadi'); }
  }, []);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  return (
    <div className="min-h-screen bg-bg-base">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-text-primary">Admin panel</h1>
            <p className="text-sm text-text-muted">Tizimni boshqarish</p>
          </div>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard icon={Users} label="Jami foydalanuvchilar" value={stats.totalUsers} color="99,102,241" />
            <StatCard icon={CheckCircle} label="Faol foydalanuvchilar" value={stats.activeUsers} color="16,185,129" />
            <StatCard icon={FileIcon} label="Jami fayllar" value={stats.totalFiles} color="139,92,246" />
            <StatCard icon={HardDrive} label="Jami xotira" value={formatBytes(stats.totalStorageUsed)} color="245,158,11" />
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 mb-6 p-1 rounded-xl w-fit"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
          {TABS.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setTab(key)}
              className={clsx('flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150',
                tab === key ? 'bg-accent text-white' : 'text-text-muted hover:text-text-primary')}>
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        {tab === 'users' && <UsersTab stats={stats} onStatsRefresh={fetchStats} />}
        {tab === 'settings' && <SettingsTab />}
      </div>
    </div>
  );
}

export default Admin;
