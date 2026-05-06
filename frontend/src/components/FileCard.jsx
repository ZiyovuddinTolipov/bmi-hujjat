import { useState } from 'react';
import {
  FileText, Image, Film, Music, Archive, Code2,
  Download, Trash2, Share2, Lock, Calendar, HardDrive,
  MoreVertical, X, Copy, Check
} from 'lucide-react';
import { clsx } from 'clsx';
import { importKey, decryptFile, decryptString, formatBytes } from '../lib/crypto';
import { filesApi } from '../lib/api';
import { useAuthStore } from '../hooks/useAuth';
import Modal from './ui/Modal';
import Button from './ui/Button';
import Input from './ui/Input';
import toast from 'react-hot-toast';

// Mime-type icon + color mapping
function getMimeIcon(mime) {
  if (!mime) return FileText;
  if (mime.startsWith('image/')) return Image;
  if (mime.startsWith('video/')) return Film;
  if (mime.startsWith('audio/')) return Music;
  if (mime.includes('zip') || mime.includes('tar') || mime.includes('7z') || mime.includes('rar')) return Archive;
  if (mime.includes('javascript') || mime.includes('json') || mime.includes('html') || mime.includes('css')) return Code2;
  return FileText;
}

function getMimeStyle(mime) {
  if (!mime) return { bg: 'linear-gradient(135deg, #6366f1, #8b5cf6)', glow: 'rgba(99,102,241,0.3)', text: '#818cf8' };
  if (mime.startsWith('image/')) return { bg: 'linear-gradient(135deg, #10b981, #059669)', glow: 'rgba(16,185,129,0.3)', text: '#34d399' };
  if (mime.startsWith('video/')) return { bg: 'linear-gradient(135deg, #8b5cf6, #7c3aed)', glow: 'rgba(139,92,246,0.3)', text: '#a78bfa' };
  if (mime.startsWith('audio/')) return { bg: 'linear-gradient(135deg, #f59e0b, #d97706)', glow: 'rgba(245,158,11,0.3)', text: '#fbbf24' };
  if (mime.includes('javascript') || mime.includes('json') || mime.includes('html') || mime.includes('css')) {
    return { bg: 'linear-gradient(135deg, #3b82f6, #2563eb)', glow: 'rgba(59,130,246,0.3)', text: '#60a5fa' };
  }
  return { bg: 'linear-gradient(135deg, #6366f1, #8b5cf6)', glow: 'rgba(99,102,241,0.3)', text: '#818cf8' };
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function FileCard({ file, onDelete, onShare, onNameDecrypted }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareLink, setShareLink] = useState(null);
  const [shareConfig, setShareConfig] = useState({ expiresIn: 1440, password: '', maxDownloads: '' });
  const [isSharing, setIsSharing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [decryptedName, setDecryptedName] = useState(null);
  const [decryptedMime, setDecryptedMime] = useState(null);
  const { updateUser, user } = useAuthStore();

  const decryptMetadata = async () => {
    if (decryptedName) return { name: decryptedName, mime: decryptedMime };
    try {
      const fileKey = await importKey(file.encryptedKey);
      const [name, mime] = await Promise.all([
        decryptString(file.originalName, fileKey, file.nameIv),
        decryptString(file.mimeType, fileKey, file.mimeIv),
      ]);
      setDecryptedName(name);
      setDecryptedMime(mime);
      onNameDecrypted?.(file._id || file.id, name);
      return { name, mime };
    } catch {
      return { name: 'Encrypted file', mime: 'application/octet-stream' };
    }
  };

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      const { name, mime } = await decryptMetadata();
      const fileKey = await importKey(file.encryptedKey);
      const response = await filesApi.download(file._id || file.id);

      const encryptedBuffer = response.data;
      const ivFromHeader = response.headers['x-iv'];

      const decryptedBuffer = await decryptFile(encryptedBuffer, fileKey, ivFromHeader || file.iv);

      const blob = new Blob([decryptedBuffer], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
      URL.revokeObjectURL(url);

      toast.success('File decrypted and downloaded');
    } catch (err) {
      console.error('Download error:', err);
      toast.error('Download failed: ' + (err.response?.data?.error || err.message));
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await filesApi.delete(file._id || file.id);
      if (user) {
        updateUser({ storageUsed: Math.max(0, (user.storageUsed || 0) - file.fileSize) });
      }
      onDelete(file._id || file.id);
      toast.success('File deleted');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Delete failed');
    } finally {
      setIsDeleting(false);
      setDeleteConfirmOpen(false);
    }
  };

  const handleShare = async () => {
    setIsSharing(true);
    try {
      const shareData = {
        expiresIn: parseInt(shareConfig.expiresIn) || 1440,
        encryptedKey: file.encryptedKey,
        iv: file.iv,
      };
      if (shareConfig.password.trim()) {
        shareData.password = shareConfig.password;
      }
      if (shareConfig.maxDownloads) {
        shareData.maxDownloads = parseInt(shareConfig.maxDownloads);
      }

      const response = await filesApi.createShare(file._id || file.id, shareData);
      setShareLink(response.data.shareLink);
      toast.success('Share link created');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create share link');
    } finally {
      setIsSharing(false);
    }
  };

  const handleCopyLink = () => {
    if (shareLink?.url) {
      navigator.clipboard.writeText(shareLink.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success('Link copied to clipboard');
    }
  };

  const FileIconComp = decryptedMime ? getMimeIcon(decryptedMime) : Lock;
  const mimeStyle = getMimeStyle(decryptedMime);

  // Trigger metadata decryption on hover for better UX
  const handleMouseEnter = () => {
    if (!decryptedName) decryptMetadata();
  };

  return (
    <>
      <div
        className={clsx(
          'group relative rounded-2xl p-4 transition-all duration-200 animate-fade-in cursor-default',
          'bg-bg-elevated border border-border-subtle',
          'hover:-translate-y-0.5',
          'hover:shadow-card-hover',
        )}
        style={{
          '--hover-border-color': mimeStyle.glow,
        }}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={() => menuOpen && setMenuOpen(false)}
      >
        {/* Gradient border on hover */}
        <div
          className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none"
          style={{
            background: `linear-gradient(135deg, ${mimeStyle.glow} 0%, transparent 60%)`,
            padding: '1px',
            WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMaskComposite: 'xor',
            mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            maskComposite: 'exclude',
          }}
        />

        {/* Header row */}
        <div className="flex items-start justify-between mb-4">
          {/* Icon with gradient bg */}
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105"
            style={{
              background: mimeStyle.bg,
              boxShadow: `0 4px 14px ${mimeStyle.glow}`,
            }}
          >
            <FileIconComp className="w-5 h-5 text-white" />
          </div>

          {/* Menu button */}
          <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className={clsx(
                'p-1.5 rounded-lg transition-all duration-150',
                'text-text-muted hover:text-text-secondary hover:bg-white/[0.06]',
                'opacity-0 group-hover:opacity-100',
                menuOpen && 'opacity-100 bg-white/[0.06] text-text-secondary'
              )}
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div
                className="absolute right-0 top-full mt-1 w-44 rounded-xl shadow-modal z-20 overflow-hidden animate-scale-in"
                style={{
                  background: 'rgba(14,14,26,0.97)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  backdropFilter: 'blur(20px)',
                }}
              >
                <button
                  onClick={() => { handleDownload(); setMenuOpen(false); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-text-secondary hover:text-text-primary hover:bg-white/[0.04] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </button>
                <button
                  onClick={() => { setShareModalOpen(true); setMenuOpen(false); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-text-secondary hover:text-text-primary hover:bg-white/[0.04] transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Share
                </button>
                <div className="h-px bg-border-subtle mx-2" />
                <button
                  onClick={() => { setDeleteConfirmOpen(true); setMenuOpen(false); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-rose hover:bg-rose-muted transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>

        {/* File name */}
        <div className="mb-3 min-h-[20px]">
          {decryptedName ? (
            <p className="text-sm font-semibold text-text-primary truncate leading-tight" title={decryptedName}>
              {decryptedName}
            </p>
          ) : (
            <div className="flex items-center gap-1.5">
              <div className="h-3.5 w-3/4 skeleton rounded" />
            </div>
          )}
        </div>

        {/* Meta row */}
        <div className="flex items-center justify-between text-xs text-text-muted mb-4">
          <div className="flex items-center gap-1.5">
            <HardDrive className="w-3 h-3" />
            <span>{formatBytes(file.fileSize)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3 h-3" />
            <span>{formatDate(file.createdAt)}</span>
          </div>
        </div>

        {/* Action row — visible on hover */}
        <div
          className={clsx(
            'flex gap-1.5 pt-3 border-t border-border-subtle',
            'opacity-0 group-hover:opacity-100 transition-opacity duration-150'
          )}
        >
          <button
            onClick={handleDownload}
            disabled={isDownloading}
            className={clsx(
              'flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium',
              'text-text-muted hover:text-accent hover:bg-accent-muted',
              'transition-all duration-150 disabled:opacity-50'
            )}
          >
            {isDownloading ? (
              <div className="w-3 h-3 border border-accent/40 border-t-accent rounded-full animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            {isDownloading ? 'Decrypting…' : 'Download'}
          </button>

          <button
            onClick={() => setShareModalOpen(true)}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium text-text-muted hover:text-accent hover:bg-accent-muted transition-all duration-150"
          >
            <Share2 className="w-3.5 h-3.5" />
            Share
          </button>

          <button
            onClick={() => setDeleteConfirmOpen(true)}
            className="flex items-center justify-center px-3 py-2 rounded-lg text-xs text-text-muted hover:text-rose hover:bg-rose-muted transition-all duration-150"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ── Delete confirmation modal ──────────────────────────────── */}
      <Modal isOpen={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)} title="Delete File" size="sm">
        <div className="space-y-5">
          <p className="text-text-secondary text-sm leading-relaxed">
            Are you sure you want to permanently delete{' '}
            <span className="text-text-primary font-semibold">
              {decryptedName || 'this file'}
            </span>
            ? This cannot be undone.
          </p>
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={() => setDeleteConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              isLoading={isDeleting}
              onClick={handleDelete}
            >
              {!isDeleting && <Trash2 className="w-4 h-4" />}
              Delete
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── Share modal ────────────────────────────────────────────── */}
      <Modal
        isOpen={shareModalOpen}
        onClose={() => {
          setShareModalOpen(false);
          setShareLink(null);
          setShareConfig({ expiresIn: 1440, password: '', maxDownloads: '' });
        }}
        title="Share File"
      >
        {shareLink ? (
          <div className="space-y-5">
            <div
              className="p-4 rounded-xl flex items-start gap-3"
              style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)' }}
            >
              <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-emerald/20">
                <Share2 className="w-4 h-4 text-emerald" />
              </div>
              <div>
                <p className="text-sm font-semibold text-emerald">Share link created!</p>
                <p className="text-xs text-text-muted mt-0.5">
                  Expires: {new Date(shareLink.expiresAt).toLocaleString()}
                  {shareLink.maxDownloads && ` · Max downloads: ${shareLink.maxDownloads}`}
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                readOnly
                value={shareLink.url}
                className="flex-1 bg-bg-overlay border border-border-default rounded-xl px-3 py-2.5 text-sm text-text-primary font-mono truncate focus:outline-none"
              />
              <Button variant="secondary" size="icon" onClick={handleCopyLink}>
                {copied ? <Check className="w-4 h-4 text-emerald" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>

            <Button
              className="w-full"
              variant="secondary"
              onClick={() => { setShareModalOpen(false); setShareLink(null); }}
            >
              Done
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                Expires in
              </label>
              <select
                value={shareConfig.expiresIn}
                onChange={(e) => setShareConfig((s) => ({ ...s, expiresIn: e.target.value }))}
                className="w-full bg-bg-elevated border border-border-default rounded-xl px-4 py-3 text-sm text-text-primary focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-accent/15 transition-all"
              >
                <option value={60}>1 hour</option>
                <option value={1440}>1 day</option>
                <option value={10080}>7 days</option>
                <option value={43200}>30 days</option>
              </select>
            </div>

            <Input
              label="Password (optional)"
              type="password"
              placeholder="Leave empty for no password"
              value={shareConfig.password}
              onChange={(e) => setShareConfig((s) => ({ ...s, password: e.target.value }))}
            />

            <Input
              label="Max downloads (optional)"
              type="number"
              placeholder="Leave empty for unlimited"
              min="1"
              value={shareConfig.maxDownloads}
              onChange={(e) => setShareConfig((s) => ({ ...s, maxDownloads: e.target.value }))}
            />

            <div className="flex gap-3 pt-1">
              <Button variant="secondary" className="flex-1" onClick={() => setShareModalOpen(false)}>
                Cancel
              </Button>
              <Button className="flex-1" isLoading={isSharing} onClick={handleShare}>
                {!isSharing && <Share2 className="w-4 h-4" />}
                Create Link
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

export default FileCard;
