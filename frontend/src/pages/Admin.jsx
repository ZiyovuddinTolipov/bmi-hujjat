import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, FileIcon, HardDrive, Shield, Trash2, Ban, CheckCircle,
  ChevronLeft, ChevronRight, Settings, Edit2, Check, X, Save,
  Activity, AlertTriangle, Server, Mail, Clock, Upload, Download,
  Share2, LogOut, LogIn, Cpu, Database, RefreshCw, CreditCard, Plus,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useAuthStore } from '../hooks/useAuth';
import api, { plansApi } from '../lib/api';
import { formatBytes } from '../lib/crypto';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';

const GB = 1024 * 1024 * 1024;
const MB = 1024 * 1024;

const ACTION_CONFIG = {
  login:    { icon: LogIn,    color: 'text-emerald', bg: 'bg-emerald/10', label: 'Kirdi' },
  logout:   { icon: LogOut,   color: 'text-text-muted', bg: 'bg-white/[0.04]', label: 'Chiqdi' },
  upload:   { icon: Upload,   color: 'text-accent-light', bg: 'bg-accent-muted', label: 'Yukladi' },
  download: { icon: Download, color: 'text-amber', bg: 'bg-amber/10', label: 'Yuklab oldi' },
  delete:   { icon: Trash2,   color: 'text-rose', bg: 'bg-rose/10', label: 'O\'chirdi' },
  share:    { icon: Share2,   color: 'text-violet-400', bg: 'bg-violet-400/10', label: 'Ulashdi' },
};

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="rounded-2xl p-5 flex items-center gap-4"
      style={{ background: 'var(--s-card)', border: '1px solid var(--b-1)' }}>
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
    } finally { setSaving(false); }
  };

  if (!editing) return (
    <button onClick={() => setEditing(true)}
      className="flex items-center gap-1 text-xs text-text-muted hover:text-accent-light transition-colors group">
      <span>{formatBytes(current)}</span>
      <Edit2 className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
    </button>
  );

  return (
    <div className="flex items-center gap-1">
      <input type="number" step="0.5" min="0.001" value={val}
        onChange={(e) => setVal(e.target.value)}
        className="w-16 px-2 py-0.5 text-xs rounded-lg bg-bg-overlay border border-border-default text-text-primary outline-none focus:border-accent"
        autoFocus />
      <span className="text-xs text-text-muted">GB</span>
      <button onClick={save} disabled={saving} className="p-1 rounded text-emerald hover:bg-emerald/10">
        <Check className="w-3.5 h-3.5" />
      </button>
      <button onClick={() => setEditing(false)} className="p-1 rounded text-text-muted hover:bg-white/[0.04]">
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

/* ── USERS TAB ─────────────────────────────────────────────────────────────── */
function UsersTab({ onStatsRefresh }) {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [emailModal, setEmailModal] = useState(null);
  const [emailForm, setEmailForm] = useState({ subject: '', message: '' });
  const [emailSending, setEmailSending] = useState(false);
  const [plans, setPlans] = useState([]);
  const [planModal, setPlanModal] = useState(null);
  const [planSaving, setPlanSaving] = useState(false);
  const [confirmModal, setConfirmModal] = useState(null); // { type:'delete'|'toggle', user }

  const fetch = useCallback(async (p = 1) => {
    setLoading(true);
    try {
      const res = await api.get(`/api/admin/users?page=${p}&limit=15`);
      setUsers(res.data.users); setTotal(res.data.total);
      setPage(res.data.page); setPages(res.data.pages);
    } catch { toast.error('Yuklab bo\'lmadi'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    fetch(1);
    plansApi.adminGetPlans().then((r) => setPlans(r.data.plans)).catch(() => {});
  }, [fetch]);

  const handleDelete = async () => {
    const u = confirmModal.user;
    setConfirmModal(null);
    try {
      await api.delete(`/api/admin/users/${u._id}`);
      toast.success('O\'chirildi');
      fetch(page); onStatsRefresh();
    } catch (err) { toast.error(err.response?.data?.error || 'Xato'); }
  };

  const handleToggle = async () => {
    const u = confirmModal.user;
    setConfirmModal(null);
    try {
      const res = await api.patch(`/api/admin/users/${u._id}/toggle`);
      toast.success(res.data.message);
      setUsers((prev) => prev.map((x) => x._id === u._id ? { ...x, isActive: res.data.isActive } : x));
    } catch (err) { toast.error(err.response?.data?.error || 'Xato'); }
  };

  const handleAssignPlan = async (selectedPlanId) => {
    if (!planModal || !selectedPlanId) return;
    setPlanSaving(true);
    try {
      await plansApi.assignPlan(planModal._id, selectedPlanId);
      const plan = plans.find((p) => p._id === selectedPlanId);
      setUsers((prev) => prev.map((u) => u._id === planModal._id
        ? { ...u, planName: plan?.name || u.planName, storageLimit: plan?.storageLimit || u.storageLimit }
        : u));
      toast.success('Tarif o\'zgartirildi');
      setPlanModal(null);
    } catch (err) { toast.error(err.response?.data?.error || 'Xato'); }
    finally { setPlanSaving(false); }
  };

  const sendEmail = async () => {
    if (!emailForm.subject || !emailForm.message) { toast.error('Subject va xabar kerak'); return; }
    setEmailSending(true);
    try {
      await api.post('/api/admin/users/email', { userId: emailModal._id, ...emailForm });
      toast.success('Email yuborildi');
      setEmailModal(null); setEmailForm({ subject: '', message: '' });
    } catch (err) { toast.error(err.response?.data?.error || 'Xato'); }
    finally { setEmailSending(false); }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <p className="text-xs text-text-muted mb-4">Jami: {total} ta foydalanuvchi</p>
      <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid var(--b-1)' }}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead style={{ background: 'var(--s-header)' }}>
              <tr>
                {['Email', 'Holat', 'Tarif', 'Fayllar', 'Ishlatilgan', 'Limit', 'Amallar'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-text-muted uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map((u, i) => {
                const pct = u.storageLimit > 0 ? Math.min((u.storageUsed / u.storageLimit) * 100, 100) : 0;
                const planColor = PLAN_COLORS[u.planName] || { accent: '99,102,241' };
                return (
                  <tr key={u._id} className="border-t border-border-subtle hover:bg-white/[0.02] transition-colors"
                    style={{ background: i % 2 === 0 ? 'var(--s-dark)' : 'var(--s-row-alt)' }}>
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
                    <td className="px-4 py-3">
                      <button onClick={() => setPlanModal(u)}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium transition-all hover:opacity-80"
                        style={{ background: `rgba(${planColor.accent},0.12)`, color: `rgb(${planColor.accent})`, border: `1px solid rgba(${planColor.accent},0.2)` }}>
                        <CreditCard className="w-3 h-3" />
                        {u.planName || 'free'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-sm text-text-secondary">{u.fileCount ?? 0}</td>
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
                      <StorageLimitEditor userId={u._id} current={u.storageLimit}
                        onSaved={(lim) => setUsers((prev) => prev.map((x) => x._id === u._id ? { ...x, storageLimit: lim } : x))} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => { setEmailModal(u); setEmailForm({ subject: '', message: '' }); }}
                          title="Email yuborish"
                          className="p-1.5 rounded-lg text-text-muted hover:text-accent-light hover:bg-accent-muted transition-all">
                          <Mail className="w-4 h-4" />
                        </button>
                        {!u.isAdmin && (
                          <>
                            <button onClick={() => setConfirmModal({ type: 'toggle', user: u })}
                              title={u.isActive ? 'Bloklash' : 'Faollashtirish'}
                              className="p-1.5 rounded-lg text-text-muted hover:text-amber hover:bg-amber/10 transition-all">
                              {u.isActive ? <Ban className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                            </button>
                            <button onClick={() => setConfirmModal({ type: 'delete', user: u })}
                              title="O'chirish"
                              className="p-1.5 rounded-lg text-text-muted hover:text-rose hover:bg-rose/10 transition-all">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {pages > 1 && <Pagination page={page} pages={pages} total={total} onPage={fetch} />}
      </div>

      {/* Email modal */}
      {emailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }}>
          <div className="w-full max-w-md rounded-2xl p-6 space-y-4"
            style={{ background: 'var(--s-modal)', border: '1px solid var(--b-3)' }}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-text-primary">Email yuborish</h3>
              <button onClick={() => setEmailModal(null)} className="p-1 text-text-muted hover:text-text-primary">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-text-muted">Kimga: <span className="text-accent-light">{emailModal.email}</span></p>
            <input type="text" placeholder="Mavzu" value={emailForm.subject}
              onChange={(e) => setEmailForm((f) => ({ ...f, subject: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-bg-overlay border border-border-default text-text-primary text-sm outline-none focus:border-accent" />
            <textarea rows={5} placeholder="Xabar matni..." value={emailForm.message}
              onChange={(e) => setEmailForm((f) => ({ ...f, message: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-bg-overlay border border-border-default text-text-primary text-sm outline-none focus:border-accent resize-none" />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setEmailModal(null)}
                className="px-4 py-2 rounded-xl text-sm text-text-muted hover:text-text-primary transition-colors">
                Bekor
              </button>
              <button onClick={sendEmail} disabled={emailSending}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
                <Mail className="w-4 h-4" />
                {emailSending ? 'Yuborilmoqda...' : 'Yuborish'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Plan assignment modal */}
      {planModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(8px)' }}>
          <div className="w-full max-w-sm rounded-2xl p-6 space-y-4"
            style={{ background: 'var(--s-modal)', border: '1px solid var(--b-1)' }}>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-text-primary">Tarif o'zgartirish</h3>
              <button onClick={() => setPlanModal(null)} className="p-1 rounded-lg text-text-muted hover:bg-white/[0.06]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-text-muted">Foydalanuvchi: <span className="text-accent-light">{planModal.email}</span></p>
            <p className="text-xs text-text-muted">Joriy tarif: <span className="text-text-primary font-medium">{planModal.planName || 'free'}</span></p>
            <div className="space-y-2">
              {plans.map((plan) => {
                const c = PLAN_COLORS[plan.name] || { accent: '99,102,241' };
                const isCurrent = plan.name === planModal.planName;
                return (
                  <button key={plan._id} onClick={() => handleAssignPlan(plan._id)} disabled={planSaving || isCurrent}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all disabled:opacity-50"
                    style={{
                      background: isCurrent ? `rgba(${c.accent},0.12)` : 'var(--hover-bg)',
                      border: `1px solid ${isCurrent ? `rgba(${c.accent},0.4)` : 'var(--b-2)'}`,
                    }}>
                    <div className="flex items-center gap-3">
                      <CreditCard className="w-4 h-4" style={{ color: `rgb(${c.accent})` }} />
                      <div className="text-left">
                        <p className="text-sm font-medium text-text-primary">{plan.displayName}</p>
                        <p className="text-xs text-text-muted">{formatBytes(plan.storageLimit)} · {plan.price === 0 ? 'Bepul' : `$${plan.price}/oy`}</p>
                      </div>
                    </div>
                    {isCurrent && <Check className="w-4 h-4 text-emerald" />}
                  </button>
                );
              })}
            </div>
            {planSaving && <p className="text-xs text-text-muted text-center">Saqlanmoqda...</p>}
          </div>
        </div>
      )}

      {/* Confirm modal */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(8px)' }}>
          <div className="w-full max-w-sm rounded-2xl p-6 space-y-4"
            style={{ background: 'var(--s-modal)', border: '1px solid var(--b-1)' }}>
            <div className="flex items-center gap-3">
              <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
                confirmModal.type === 'delete' ? 'bg-rose/10' : 'bg-amber/10')}>
                {confirmModal.type === 'delete'
                  ? <Trash2 className="w-5 h-5 text-rose" />
                  : confirmModal.user.isActive
                    ? <Ban className="w-5 h-5 text-amber" />
                    : <CheckCircle className="w-5 h-5 text-emerald" />
                }
              </div>
              <div>
                <p className="font-semibold text-text-primary">
                  {confirmModal.type === 'delete' ? 'Foydalanuvchini o\'chirish'
                    : confirmModal.user.isActive ? 'Foydalanuvchini bloklash' : 'Foydalanuvchini faollashtirish'}
                </p>
                <p className="text-xs text-text-muted mt-0.5">{confirmModal.user.email}</p>
              </div>
            </div>
            <p className="text-sm text-text-secondary leading-relaxed">
              {confirmModal.type === 'delete'
                ? 'Bu foydalanuvchi va uning barcha fayllar butunlay o\'chiriladi. Bu amalni ortga qaytarib bo\'lmaydi.'
                : confirmModal.user.isActive
                  ? 'Foydalanuvchi tizimga kira olmay qoladi. Istalgan vaqt qayta faollashtirish mumkin.'
                  : 'Foydalanuvchi tizimga kirish huquqini qaytib oladi.'
              }
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmModal(null)}
                className="flex-1 py-2.5 rounded-xl text-sm text-text-muted hover:bg-white/[0.04] transition-colors"
                style={{ border: '1px solid var(--b-2)' }}>
                Bekor
              </button>
              <button
                onClick={confirmModal.type === 'delete' ? handleDelete : handleToggle}
                className={clsx('flex-1 py-2.5 rounded-xl text-sm font-medium text-white transition-all',
                  confirmModal.type === 'delete' ? 'bg-rose hover:bg-rose/80'
                    : confirmModal.user.isActive ? 'bg-amber hover:bg-amber/80' : 'bg-emerald hover:bg-emerald/80')}>
                {confirmModal.type === 'delete' ? 'O\'chirish'
                  : confirmModal.user.isActive ? 'Bloklash' : 'Faollashtirish'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── FILES TAB ─────────────────────────────────────────────────────────────── */
function FilesTab({ onStatsRefresh }) {
  const [files, setFiles] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async (p = 1) => {
    setLoading(true);
    try {
      const res = await api.get(`/api/admin/files?page=${p}&limit=20`);
      setFiles(res.data.files); setTotal(res.data.total);
      setPage(res.data.page); setPages(res.data.pages);
    } catch { toast.error('Yuklab bo\'lmadi'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetch(1); }, [fetch]);

  const [fileConfirm, setFileConfirm] = useState(null);

  const handleDelete = async (file) => {
    try {
      await api.delete(`/api/admin/files/${file._id}`);
      toast.success('O\'chirildi');
      setFiles((prev) => prev.filter((f) => f._id !== file._id));
      setFileConfirm(null);
      onStatsRefresh();
    } catch (err) { toast.error(err.response?.data?.error || 'Xato'); }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <p className="text-xs text-text-muted mb-4">Jami: {total} ta fayl (shifrlangan — nomlar ko'rinmaydi)</p>
      <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid var(--b-1)' }}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px]">
            <thead style={{ background: 'var(--s-header)' }}>
              <tr>
                {['Egasi', 'Hajmi', 'Sana', 'Amallar'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-text-muted uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {files.map((f, i) => (
                <tr key={f._id} className="border-t border-border-subtle hover:bg-white/[0.02] transition-colors"
                  style={{ background: i % 2 === 0 ? 'var(--s-dark)' : 'var(--s-row-alt)' }}>
                  <td className="px-4 py-3 text-sm text-text-secondary">{f.userId?.email || '—'}</td>
                  <td className="px-4 py-3 text-sm text-text-secondary">{formatBytes(f.fileSize)}</td>
                  <td className="px-4 py-3 text-xs text-text-muted">{new Date(f.createdAt).toLocaleString('uz-UZ')}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => setFileConfirm(f)}
                      className="p-1.5 rounded-lg text-text-muted hover:text-rose hover:bg-rose/10 transition-all">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pages > 1 && <Pagination page={page} pages={pages} total={total} onPage={fetch} />}
      </div>

      {fileConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(8px)' }}>
          <div className="w-full max-w-sm rounded-2xl p-6 space-y-4"
            style={{ background: 'var(--s-modal)', border: '1px solid var(--b-1)' }}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-rose/10">
                <Trash2 className="w-5 h-5 text-rose" />
              </div>
              <div>
                <p className="font-semibold text-text-primary">Faylni o'chirish</p>
                <p className="text-xs text-text-muted mt-0.5">{fileConfirm.userId?.email || '—'} · {formatBytes(fileConfirm.fileSize)}</p>
              </div>
            </div>
            <p className="text-sm text-text-secondary">Bu shifrlangan fayl butunlay o'chiriladi. Amalni ortga qaytarib bo'lmaydi.</p>
            <div className="flex gap-3">
              <button onClick={() => setFileConfirm(null)}
                className="flex-1 py-2.5 rounded-xl text-sm text-text-muted hover:bg-white/[0.04] transition-colors"
                style={{ border: '1px solid var(--b-2)' }}>
                Bekor
              </button>
              <button onClick={() => handleDelete(fileConfirm)}
                className="flex-1 py-2.5 rounded-xl text-sm font-medium text-white bg-rose hover:bg-rose/80 transition-all">
                O'chirish
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── ACTIVITY TAB ──────────────────────────────────────────────────────────── */
function ActivityTab() {
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  const fetch = useCallback(async (p = 1, action = '') => {
    setLoading(true);
    try {
      const res = await api.get(`/api/admin/activity?page=${p}&limit=30${action ? `&action=${action}` : ''}`);
      setLogs(res.data.logs); setTotal(res.data.total);
      setPage(res.data.page); setPages(res.data.pages);
    } catch { toast.error('Yuklab bo\'lmadi'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetch(1, filter); }, [fetch, filter]);

  return (
    <div className="flex flex-col gap-4" style={{ height: 'calc(100vh - 280px)', minHeight: '400px' }}>
      {/* Filter bar */}
      <div className="flex items-center gap-2 flex-wrap shrink-0">
        {['', 'login', 'logout', 'upload', 'download', 'delete', 'share'].map((a) => (
          <button key={a} onClick={() => setFilter(a)}
            className={clsx('px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
              filter === a ? 'bg-accent text-white' : 'text-text-muted hover:text-text-primary bg-white/[0.04]')}>
            {a || 'Barchasi'}
          </button>
        ))}
        <span className="text-xs text-text-muted ml-auto">Jami: {total}</span>
      </div>

      {/* Scrollable log list */}
      <div className="flex-1 overflow-y-auto rounded-xl relative" style={{ border: '1px solid var(--b-2)' }}>
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center z-10 rounded-xl"
            style={{ background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(4px)' }}>
            <div className="w-8 h-8 rounded-full border-2 border-accent/20 border-t-accent animate-spin" />
          </div>
        )}
        <div className="divide-y" style={{ borderColor: 'var(--b-4)' }}>
          {logs.length === 0 && !loading && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Activity className="w-10 h-10 text-text-muted mb-3" />
              <p className="text-text-muted text-sm">Faollik yozuvlari topilmadi</p>
            </div>
          )}
          {logs.map((log) => {
            const cfg = ACTION_CONFIG[log.action] || ACTION_CONFIG.login;
            const Icon = cfg.icon;
            const date = new Date(log.createdAt);
            const now = Date.now();
            const diff = now - date.getTime();
            const relTime = diff < 60000 ? 'Hozir'
              : diff < 3600000 ? `${Math.floor(diff / 60000)} daq oldin`
              : diff < 86400000 ? `${Math.floor(diff / 3600000)} soat oldin`
              : date.toLocaleDateString('uz-UZ');

            return (
              <div key={log._id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-white/[0.02] transition-colors">
                <div className={clsx('w-7 h-7 rounded-lg flex items-center justify-center shrink-0', cfg.bg)}>
                  <Icon className={clsx('w-3.5 h-3.5', cfg.color)} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-text-primary leading-snug">
                    <span className="font-medium">{log.userId?.email || 'Noma\'lum'}</span>
                    {' '}<span className="text-text-muted">{cfg.label}</span>
                    {log.action === 'upload' && log.meta?.fileSize && (
                      <span className="text-text-muted text-xs"> · {formatBytes(log.meta.fileSize)}</span>
                    )}
                    {log.meta?.fileName && (
                      <span className="text-text-muted text-xs truncate"> · {log.meta.fileName}</span>
                    )}
                  </p>
                  {log.meta?.ip && <p className="text-xs text-text-muted opacity-60">{log.meta.ip}</p>}
                </div>
                <div className="flex flex-col items-end gap-0.5 shrink-0">
                  <span className="text-xs text-text-muted">{relTime}</span>
                  <span className="text-xs text-text-muted opacity-50">{date.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Pagination outside scroll */}
      {pages > 1 && (
        <div className="shrink-0">
          <Pagination page={page} pages={pages} total={total} onPage={(p) => fetch(p, filter)} />
        </div>
      )}
    </div>
  );
}

/* ── ALERTS TAB ────────────────────────────────────────────────────────────── */
function AlertsTab() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/admin/alerts').then((res) => {
      setAlerts(res.data.alerts);
    }).catch(() => toast.error('Yuklab bo\'lmadi')).finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;

  if (alerts.length === 0) return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <CheckCircle className="w-12 h-12 text-emerald mb-4" />
      <p className="text-text-secondary font-medium">Hech qanday ogohlantirish yo'q</p>
      <p className="text-sm text-text-muted mt-1">Barcha foydalanuvchilarning xotirasi normal</p>
    </div>
  );

  return (
    <div className="space-y-3">
      <p className="text-xs text-text-muted">{alerts.length} ta foydalanuvchi xotirasi 90%+ to'lgan</p>
      {alerts.map(({ user, percent, type }) => (
        <div key={user._id} className="flex items-center gap-4 px-5 py-4 rounded-2xl"
          style={{
            background: type === 'full' ? 'rgba(244,63,94,0.06)' : 'rgba(245,158,11,0.06)',
            border: `1px solid ${type === 'full' ? 'rgba(244,63,94,0.2)' : 'rgba(245,158,11,0.2)'}`,
          }}>
          <AlertTriangle className={clsx('w-5 h-5 shrink-0', type === 'full' ? 'text-rose' : 'text-amber')} />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-text-primary">{user.email}</p>
            <p className="text-xs text-text-muted mt-0.5">
              {formatBytes(user.storageUsed)} / {formatBytes(user.storageLimit)}
            </p>
            <div className="w-48 h-1.5 bg-border-subtle rounded-full overflow-hidden mt-2">
              <div className={clsx('h-full rounded-full', type === 'full' ? 'bg-rose' : 'bg-amber')}
                style={{ width: `${percent}%` }} />
            </div>
          </div>
          <span className={clsx('text-lg font-bold', type === 'full' ? 'text-rose' : 'text-amber')}>
            {percent}%
          </span>
        </div>
      ))}
    </div>
  );
}

/* ── SYSTEM TAB ────────────────────────────────────────────────────────────── */
function SystemTab() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api.get('/api/admin/system').then((res) => setStatus(res.data))
      .catch(() => toast.error('Yuklab bo\'lmadi')).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const fmtUptime = (s) => {
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    return [d && `${d}k`, h && `${h}s`, `${m}d`].filter(Boolean).join(' ');
  };

  if (loading) return <Spinner />;

  const memPct = Math.round((status.memUsed / status.memTotal) * 100);
  const diskPct = status.disk ? Math.round((status.disk.used / status.disk.total) * 100) : null;

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="flex justify-end">
        <button onClick={load} className="flex items-center gap-2 text-xs text-text-muted hover:text-text-primary transition-colors">
          <RefreshCw className="w-3.5 h-3.5" />
          Yangilash
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {[
          { icon: Clock, label: 'Uptime', value: fmtUptime(status.uptime), color: '99,102,241' },
          { icon: Server, label: 'Node.js', value: status.nodeVersion, color: '16,185,129' },
          { icon: Cpu, label: 'CPU yadrolar', value: `${status.cpuCount} ta`, color: '245,158,11' },
          { icon: Database, label: 'Email sozlash', value: status.emailConfigured ? 'Sozlangan' : 'Sozlanmagan', color: status.emailConfigured ? '16,185,129' : '244,63,94' },
        ].map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="rounded-2xl p-4 flex items-center gap-3"
            style={{ background: 'var(--s-card)', border: '1px solid var(--b-1)' }}>
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: `rgba(${color},0.15)` }}>
              <Icon className="w-4 h-4" style={{ color: `rgb(${color})` }} />
            </div>
            <div>
              <p className="text-xs text-text-muted">{label}</p>
              <p className="text-sm font-semibold text-text-primary">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* RAM */}
      <div className="rounded-2xl p-5 space-y-3"
        style={{ background: 'var(--s-card)', border: '1px solid var(--b-1)' }}>
        <div className="flex justify-between items-center">
          <p className="text-sm font-medium text-text-primary">RAM xotira</p>
          <span className="text-xs text-text-muted">{memPct}%</span>
        </div>
        <div className="w-full h-2 bg-border-subtle rounded-full overflow-hidden">
          <div className={clsx('h-full rounded-full', memPct >= 90 ? 'bg-rose' : memPct >= 70 ? 'bg-amber' : 'bg-gradient-accent')}
            style={{ width: `${memPct}%` }} />
        </div>
        <p className="text-xs text-text-muted">{formatBytes(status.memUsed)} / {formatBytes(status.memTotal)}</p>
      </div>

      {/* Disk */}
      {status.disk && (
        <div className="rounded-2xl p-5 space-y-3"
          style={{ background: 'var(--s-card)', border: '1px solid var(--b-1)' }}>
          <div className="flex justify-between items-center">
            <p className="text-sm font-medium text-text-primary">Disk xotira</p>
            <span className="text-xs text-text-muted">{diskPct}%</span>
          </div>
          <div className="w-full h-2 bg-border-subtle rounded-full overflow-hidden">
            <div className={clsx('h-full rounded-full', diskPct >= 90 ? 'bg-rose' : diskPct >= 70 ? 'bg-amber' : 'bg-gradient-accent')}
              style={{ width: `${diskPct}%` }} />
          </div>
          <p className="text-xs text-text-muted">{formatBytes(status.disk.used)} / {formatBytes(status.disk.total)} — {formatBytes(status.disk.free)} bo'sh</p>
        </div>
      )}

      {!status.emailConfigured && (
        <div className="rounded-2xl p-4"
          style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)' }}>
          <p className="text-xs font-semibold text-amber mb-2">Email konfiguratsiyasi yo'q</p>
          <p className="text-xs text-text-muted">Foydalanuvchilarga email yuborish uchun Railway'da quyidagi env varlarni o'rnating:</p>
          <pre className="text-xs text-accent-light mt-2 font-mono">SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM</pre>
        </div>
      )}
    </div>
  );
}

/* ── SETTINGS TAB ──────────────────────────────────────────────────────────── */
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
    } catch (err) { toast.error(err.response?.data?.error || 'Xato'); }
    finally { setSaving(false); }
  };

  if (!settings) return <Spinner />;

  return (
    <div className="max-w-xl space-y-6">
      <div className="rounded-2xl p-6 space-y-5"
        style={{ background: 'var(--s-card)', border: '1px solid var(--b-1)' }}>
        <h3 className="text-base font-semibold text-text-primary">Global sozlamalar</h3>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-text-secondary">Yangi foydalanuvchilar uchun default xotira (GB)</label>
          <p className="text-xs text-text-muted">Ro'yxatdan o'tgan yangi userlar shu limitga ega bo'ladi</p>
          <div className="flex items-center gap-2 mt-2">
            <input type="number" step="0.5" min="0.1" value={form.defaultStorageLimit}
              onChange={(e) => setForm((f) => ({ ...f, defaultStorageLimit: e.target.value }))}
              className="w-32 px-3 py-2 rounded-xl bg-bg-overlay border border-border-default text-text-primary text-sm outline-none focus:border-accent" />
            <span className="text-sm text-text-muted">GB</span>
          </div>
        </div>

        <div className="h-px bg-border-subtle" />

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-text-secondary">Maksimal fayl hajmi (MB)</label>
          <p className="text-xs text-text-muted">Bir vaqtda yuklanishi mumkin bo'lgan eng katta fayl</p>
          <div className="flex items-center gap-2 mt-2">
            <input type="number" step="10" min="1" value={form.maxFileSize}
              onChange={(e) => setForm((f) => ({ ...f, maxFileSize: e.target.value }))}
              className="w-32 px-3 py-2 rounded-xl bg-bg-overlay border border-border-default text-text-primary text-sm outline-none focus:border-accent" />
            <span className="text-sm text-text-muted">MB</span>
          </div>
        </div>

        <button onClick={handleSave} disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
          <Save className="w-4 h-4" />
          {saving ? 'Saqlanmoqda...' : 'Saqlash'}
        </button>
      </div>

      <div className="rounded-2xl p-5"
        style={{ background: 'rgba(99,102,241,0.05)', border: '1px solid rgba(99,102,241,0.15)' }}>
        <p className="text-xs font-semibold text-accent-light mb-2">Eslatma</p>
        <ul className="text-xs text-text-muted space-y-1">
          <li>· Default xotira faqat yangi ro'yxatdan o'tuvchilarga ta'sir qiladi</li>
          <li>· Mavjud foydalanuvchilar limitini Foydalanuvchilar tabidan o'zgartiring</li>
          <li>· Fayl hajmi chekovi darhol kuchga kiradi</li>
        </ul>
      </div>
    </div>
  );
}

/* ── PLANS TAB ─────────────────────────────────────────────────────────────── */
const PLAN_COLORS = {
  free:     { accent: '99,102,241' },
  pro:      { accent: '139,92,246' },
  business: { accent: '16,185,129' },
};

const PLAN_FORM_EMPTY = {
  name: '', displayName: '', storageLimit: '10', maxFileSize: '100',
  price: '0', badge: '', isActive: true, features: '', billingPeriod: 'month',
};

function PlanFormModal({ title, form, setForm, onSave, onClose, saving, isNew }) {
  const fields = [
    ...(isNew ? [{ label: 'Kalit nom (en, kichik, bo\'sh yo\'q)', key: 'name', type: 'text', placeholder: 'enterprise' }] : []),
    { label: 'Ko\'rsatiladigan nom', key: 'displayName', type: 'text', placeholder: 'Enterprise' },
    { label: 'Narx ($, 0 = bepul)', key: 'price', type: 'number', placeholder: '0' },
    { label: 'Xotira (GB)', key: 'storageLimit', type: 'number', placeholder: '10' },
    { label: 'Max fayl hajmi (MB)', key: 'maxFileSize', type: 'number', placeholder: '100' },
    { label: 'Badge matni (bo\'sh → yo\'q)', key: 'badge', type: 'text', placeholder: 'Mashhur' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(8px)' }}>
      <div className="w-full max-w-md rounded-2xl p-6 space-y-4 max-h-[92vh] overflow-y-auto"
        style={{ background: 'var(--s-modal)', border: '1px solid var(--b-1)' }}>

        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-text-primary">{title}</h3>
          <button onClick={onClose} className="p-1 rounded-lg text-text-muted hover:bg-white/[0.06]">
            <X className="w-4 h-4" />
          </button>
        </div>

        {fields.map(({ label, key, type, placeholder }) => (
          <div key={key} className="space-y-1">
            <label className="text-xs font-medium text-text-secondary">{label}</label>
            <input type={type} value={form[key]} placeholder={placeholder}
              onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-bg-overlay border border-border-default text-text-primary text-sm outline-none focus:border-accent" />
          </div>
        ))}

        <div className="space-y-1">
          <label className="text-xs font-medium text-text-secondary">Imkoniyatlar (har biri yangi qatorda)</label>
          <textarea rows={5} value={form.features}
            onChange={(e) => setForm((f) => ({ ...f, features: e.target.value }))}
            placeholder={"5 GB xotira\nE2E shifrlash\nHavola ulashish"}
            className="w-full px-3 py-2 rounded-xl bg-bg-overlay border border-border-default text-text-primary text-sm outline-none focus:border-accent resize-none" />
        </div>

        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={form.isActive}
            onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
            className="w-4 h-4 rounded accent-accent" />
          <span className="text-sm text-text-secondary">Faol (landing'da ko'rinadi)</span>
        </label>

        <div className="flex gap-3 pt-2">
          <button onClick={onSave} disabled={saving}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium text-white disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
            <Save className="w-4 h-4" />
            {saving ? 'Saqlanmoqda...' : (isNew ? 'Yaratish' : 'Saqlash')}
          </button>
          <button onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-sm text-text-muted hover:bg-white/[0.04]">
            Bekor
          </button>
        </div>
      </div>
    </div>
  );
}

function PlansTab() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editModal, setEditModal] = useState(null);   // plan object
  const [createModal, setCreateModal] = useState(false);
  const [form, setForm] = useState({});
  const [createForm, setCreateForm] = useState(PLAN_FORM_EMPTY);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await plansApi.adminGetPlans();
      setPlans(res.data.plans);
    } catch { toast.error('Yuklab bo\'lmadi'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openEdit = (plan) => {
    setForm({
      displayName: plan.displayName,
      storageLimit: (plan.storageLimit / GB).toFixed(1),
      maxFileSize: (plan.maxFileSize / MB).toFixed(0),
      price: plan.price,
      badge: plan.badge || '',
      isActive: plan.isActive,
      features: plan.features.join('\n'),
    });
    setEditModal(plan);
  };

  const buildPayload = (f) => ({
    displayName: f.displayName,
    storageLimit: Math.round(parseFloat(f.storageLimit) * GB),
    maxFileSize: Math.round(parseInt(f.maxFileSize) * MB),
    price: parseFloat(f.price) || 0,
    badge: f.badge,
    isActive: f.isActive,
    features: f.features.split('\n').map((x) => x.trim()).filter(Boolean),
  });

  const handleSave = async () => {
    if (!form.displayName) { toast.error('Nom kerak'); return; }
    setSaving(true);
    try {
      await plansApi.adminUpdatePlan(editModal._id, buildPayload(form));
      toast.success('Tarif saqlandi');
      setEditModal(null);
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Xato'); }
    finally { setSaving(false); }
  };

  const handleCreate = async () => {
    if (!createForm.name || !createForm.displayName) { toast.error('Kalit nom va ko\'rsatiladigan nom kerak'); return; }
    setSaving(true);
    try {
      await plansApi.adminCreatePlan({ name: createForm.name, ...buildPayload(createForm), billingPeriod: createForm.price > 0 ? 'month' : 'free' });
      toast.success('Tarif yaratildi');
      setCreateModal(false);
      setCreateForm(PLAN_FORM_EMPTY);
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Xato'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (plan) => {
    if (!confirm(`"${plan.displayName}" tarifini o'chirishni tasdiqlaysizmi?`)) return;
    setDeleting(plan._id);
    try {
      await plansApi.adminDeletePlan(plan._id);
      toast.success('Tarif o\'chirildi');
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'O\'chirib bo\'lmadi'); }
    finally { setDeleting(null); }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-text-muted">Yangi foydalanuvchilar Free tarifga avtomatik tayinlanadi.</p>
        <button
          onClick={() => { setCreateForm(PLAN_FORM_EMPTY); setCreateModal(true); }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white"
          style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
          <Plus className="w-4 h-4" />
          Yangi tarif
        </button>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        {plans.map((plan) => {
          const c = PLAN_COLORS[plan.name] || { accent: '99,102,241' };
          return (
            <div key={plan._id} className="rounded-2xl p-5 space-y-3 relative"
              style={{ background: 'var(--s-card)', border: `1px solid rgba(${c.accent},0.25)` }}>

              {/* Status / badge */}
              <div className="absolute top-3 right-3 flex items-center gap-1.5">
                {!plan.isActive && (
                  <span className="px-2 py-0.5 rounded-full text-xs bg-rose/10 text-rose">Nofaol</span>
                )}
                {plan.badge && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold text-white"
                    style={{ background: `rgba(${c.accent},0.7)` }}>{plan.badge}</span>
                )}
              </div>

              <div>
                <p className="font-bold text-text-primary">{plan.displayName}</p>
                <p className="text-xs text-text-muted font-mono opacity-60">{plan.name}</p>
                <p className="text-sm text-text-muted">{plan.price === 0 ? 'Bepul' : `$${plan.price}/oy`}</p>
              </div>

              <div className="space-y-1 text-xs text-text-secondary">
                <p>Xotira: <span className="text-text-primary font-medium">{formatBytes(plan.storageLimit)}</span></p>
                <p>Max fayl: <span className="text-text-primary font-medium">{formatBytes(plan.maxFileSize)}</span></p>
              </div>

              <ul className="space-y-1">
                {plan.features.slice(0, 4).map((f) => (
                  <li key={f} className="flex items-center gap-1.5 text-xs text-text-secondary">
                    <Check className="w-3 h-3 shrink-0" style={{ color: `rgb(${c.accent})` }} />
                    {f}
                  </li>
                ))}
                {plan.features.length > 4 && (
                  <li className="text-xs text-text-muted">+{plan.features.length - 4} ta</li>
                )}
              </ul>

              <div className="flex gap-2 pt-1">
                <button onClick={() => openEdit(plan)}
                  className="flex-1 flex items-center justify-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-all"
                  style={{ background: `rgba(${c.accent},0.1)`, color: `rgb(${c.accent})` }}>
                  <Edit2 className="w-3 h-3" />
                  Tahrirlash
                </button>
                {!plan.isDefault && (
                  <button onClick={() => handleDelete(plan)} disabled={deleting === plan._id}
                    className="px-2.5 py-1.5 rounded-lg text-text-muted hover:text-rose hover:bg-rose/10 transition-all disabled:opacity-40">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {editModal && (
        <PlanFormModal
          title={`${editModal.displayName} — tahrirlash`}
          form={form} setForm={setForm}
          onSave={handleSave} onClose={() => setEditModal(null)}
          saving={saving} isNew={false}
        />
      )}

      {createModal && (
        <PlanFormModal
          title="Yangi tarif yaratish"
          form={createForm} setForm={setCreateForm}
          onSave={handleCreate} onClose={() => setCreateModal(false)}
          saving={saving} isNew={true}
        />
      )}
    </div>
  );
}

/* ── HELPERS ───────────────────────────────────────────────────────────────── */
function Spinner() {
  return <div className="flex justify-center py-16"><div className="w-6 h-6 rounded-full border-2 border-accent/30 border-t-accent animate-spin" /></div>;
}

function Pagination({ page, pages, total, onPage }) {
  return (
    <div className="flex items-center justify-between px-4 py-3"
      style={{ borderTop: '1px solid var(--b-1)', background: 'var(--s-header)' }}>
      <p className="text-xs text-text-muted">Jami: {total} ta</p>
      <div className="flex items-center gap-2">
        <button onClick={() => onPage(page - 1)} disabled={page <= 1}
          className="p-1.5 rounded-lg text-text-muted hover:text-text-primary disabled:opacity-30">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-xs text-text-secondary">{page} / {pages}</span>
        <button onClick={() => onPage(page + 1)} disabled={page >= pages}
          className="p-1.5 rounded-lg text-text-muted hover:text-text-primary disabled:opacity-30">
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

/* ── MAIN ──────────────────────────────────────────────────────────────────── */
const TABS = [
  { key: 'users',    label: 'Foydalanuvchilar', icon: Users },
  { key: 'files',    label: 'Fayllar',          icon: FileIcon },
  { key: 'activity', label: 'Faollik',          icon: Activity },
  { key: 'alerts',   label: 'Ogohlantirishlar', icon: AlertTriangle },
  { key: 'plans',    label: 'Tariflar',         icon: CreditCard },
  { key: 'system',   label: 'Tizim',            icon: Server },
  { key: 'settings', label: 'Sozlamalar',       icon: Settings },
];

export function Admin() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [tab, setTab] = useState('users');

  useEffect(() => { if (user && !user.isAdmin) navigate('/dashboard'); }, [user, navigate]);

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

        {stats && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard icon={Users}     label="Jami foydalanuvchilar" value={stats.totalUsers}                  color="99,102,241" />
            <StatCard icon={CheckCircle} label="Faol foydalanuvchilar" value={stats.activeUsers}              color="16,185,129" />
            <StatCard icon={FileIcon}  label="Jami fayllar"           value={stats.totalFiles}                 color="139,92,246" />
            <StatCard icon={HardDrive} label="Jami xotira"            value={formatBytes(stats.totalStorageUsed)} color="245,158,11" />
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 mb-6 p-1 rounded-xl flex-wrap"
          style={{ background: 'var(--hover-bg)', border: '1px solid var(--b-1)' }}>
          {TABS.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setTab(key)}
              className={clsx('flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150',
                tab === key ? 'bg-accent text-white' : 'text-text-muted hover:text-text-primary')}>
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {tab === 'users'    && <UsersTab    onStatsRefresh={fetchStats} />}
        {tab === 'files'    && <FilesTab    onStatsRefresh={fetchStats} />}
        {tab === 'activity' && <ActivityTab />}
        {tab === 'alerts'   && <AlertsTab />}
        {tab === 'plans'    && <PlansTab />}
        {tab === 'system'   && <SystemTab />}
        {tab === 'settings' && <SettingsTab />}
      </div>
    </div>
  );
}

export default Admin;
