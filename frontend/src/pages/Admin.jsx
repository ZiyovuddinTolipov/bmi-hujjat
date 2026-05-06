import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, FileIcon, HardDrive, Shield, Trash2, Ban, CheckCircle, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';
import { clsx } from 'clsx';
import { useAuthStore } from '../hooks/useAuth';
import api from '../lib/api';
import { formatBytes } from '../lib/crypto';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div
      className="rounded-2xl p-5 flex items-center gap-4"
      style={{ background: 'rgba(14,14,26,0.8)', border: '1px solid rgba(255,255,255,0.06)' }}
    >
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
        style={{ background: `rgba(${color},0.15)` }}
      >
        <Icon className="w-6 h-6" style={{ color: `rgb(${color})` }} />
      </div>
      <div>
        <p className="text-2xl font-bold text-text-primary">{value}</p>
        <p className="text-sm text-text-muted">{label}</p>
      </div>
    </div>
  );
}

export function Admin() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [usersTotal, setUsersTotal] = useState(0);
  const [usersPage, setUsersPage] = useState(1);
  const [usersPages, setUsersPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('users');

  useEffect(() => {
    if (!user?.isAdmin) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const fetchStats = async () => {
    try {
      const res = await api.get('/api/admin/stats');
      setStats(res.data);
    } catch {
      toast.error('Statistikani yuklashda xato');
    }
  };

  const fetchUsers = async (page = 1) => {
    try {
      const res = await api.get(`/api/admin/users?page=${page}&limit=15`);
      setUsers(res.data.users);
      setUsersTotal(res.data.total);
      setUsersPage(res.data.page);
      setUsersPages(res.data.pages);
    } catch {
      toast.error('Foydalanuvchilarni yuklashda xato');
    }
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await Promise.all([fetchStats(), fetchUsers()]);
      setLoading(false);
    };
    load();
  }, []);

  const handleDelete = async (id, email) => {
    if (!confirm(`"${email}" foydalanuvchisini o'chirasizmi?`)) return;
    try {
      await api.delete(`/api/admin/users/${id}`);
      toast.success('Foydalanuvchi o\'chirildi');
      fetchUsers(usersPage);
      fetchStats();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Xato');
    }
  };

  const handleToggle = async (id) => {
    try {
      const res = await api.patch(`/api/admin/users/${id}/toggle`);
      toast.success(res.data.message);
      setUsers((prev) => prev.map((u) => u._id === id ? { ...u, isActive: res.data.isActive } : u));
    } catch (err) {
      toast.error(err.response?.data?.error || 'Xato');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-base flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-accent/30 border-t-accent animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-base">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
          >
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
            <StatCard icon={HardDrive} label="Ishlatilgan xotira" value={formatBytes(stats.totalStorageUsed)} color="245,158,11" />
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 mb-6 p-1 rounded-xl w-fit" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
          {['users'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={clsx(
                'px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150',
                tab === t ? 'bg-accent text-white' : 'text-text-muted hover:text-text-primary'
              )}
            >
              {t === 'users' ? 'Foydalanuvchilar' : 'Fayllar'}
            </button>
          ))}
        </div>

        {/* Users table */}
        <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead style={{ background: 'rgba(14,14,26,0.9)' }}>
                <tr>
                  {['Email', 'Holat', 'Xotira', 'Ro\'yxat sanasi', 'Amallar'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-text-muted uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((u, i) => (
                  <tr
                    key={u._id}
                    className="border-t border-border-subtle hover:bg-white/[0.02] transition-colors"
                    style={{ background: i % 2 === 0 ? 'rgba(8,8,15,0.6)' : 'rgba(14,14,26,0.4)' }}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                          style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
                        >
                          {u.email[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm text-text-primary">{u.email}</p>
                          {u.isAdmin && (
                            <span className="text-xs text-accent-light font-medium">Admin</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={clsx(
                        'px-2 py-1 rounded-full text-xs font-medium',
                        u.isActive ? 'bg-emerald/10 text-emerald' : 'bg-rose/10 text-rose'
                      )}>
                        {u.isActive ? 'Faol' : 'Bloklangan'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-text-secondary">
                      {formatBytes(u.storageUsed || 0)}
                    </td>
                    <td className="px-4 py-3 text-sm text-text-muted">
                      {new Date(u.createdAt).toLocaleDateString('uz-UZ')}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        {!u.isAdmin && (
                          <>
                            <button
                              onClick={() => handleToggle(u._id)}
                              title={u.isActive ? 'Bloklash' : 'Faollashtirish'}
                              className="p-1.5 rounded-lg text-text-muted hover:text-amber hover:bg-amber/10 transition-all duration-150"
                            >
                              {u.isActive ? <Ban className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                            </button>
                            <button
                              onClick={() => handleDelete(u._id, u.email)}
                              title="O'chirish"
                              className="p-1.5 rounded-lg text-text-muted hover:text-rose hover:bg-rose/10 transition-all duration-150"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {usersPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3" style={{ borderTop: '1px solid rgba(255,255,255,0.06)', background: 'rgba(14,14,26,0.9)' }}>
              <p className="text-xs text-text-muted">Jami: {usersTotal} ta</p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => { fetchUsers(usersPage - 1); }}
                  disabled={usersPage <= 1}
                  className="p-1.5 rounded-lg text-text-muted hover:text-text-primary disabled:opacity-30 transition-all"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs text-text-secondary">{usersPage} / {usersPages}</span>
                <button
                  onClick={() => { fetchUsers(usersPage + 1); }}
                  disabled={usersPage >= usersPages}
                  className="p-1.5 rounded-lg text-text-muted hover:text-text-primary disabled:opacity-30 transition-all"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Admin;
