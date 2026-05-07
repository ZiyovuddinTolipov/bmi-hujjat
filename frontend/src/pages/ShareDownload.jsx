import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Shield, Download, Lock, AlertCircle, CheckCircle2, FileText, HardDrive, Image, Film, Music, Archive, Code2 } from 'lucide-react';
import { clsx } from 'clsx';
import { shareApi } from '../lib/api';
import { importKey, decryptFile, decryptString, formatBytes } from '../lib/crypto';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import toast from 'react-hot-toast';

function getMimeIcon(mime) {
  if (!mime) return FileText;
  if (mime.startsWith('image/')) return Image;
  if (mime.startsWith('video/')) return Film;
  if (mime.startsWith('audio/')) return Music;
  if (mime.includes('zip') || mime.includes('tar') || mime.includes('7z') || mime.includes('rar')) return Archive;
  if (mime.includes('javascript') || mime.includes('json') || mime.includes('html') || mime.includes('css')) return Code2;
  return FileText;
}

export function ShareDownload() {
  const { token } = useParams();
  const [fileInfo, setFileInfo] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState(null);
  const [requiresPassword, setRequiresPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [decryptedName, setDecryptedName] = useState(null);
  const [decryptedMime, setDecryptedMime] = useState(null);

  const getRawKeyFromHash = () => window.location.hash.slice(1) || null;

  useEffect(() => {
    const loadInfo = async () => {
      try {
        const response = await shareApi.getInfo(token);
        const { file } = response.data;
        setFileInfo(file);

        // Decrypt metadata client-side using key from URL hash
        try {
          const rawKey = getRawKeyFromHash();
          if (!rawKey) throw new Error('No key in URL');
          const fileKey = await importKey(rawKey);
          const [name, mime] = await Promise.all([
            decryptString(file.originalName, fileKey, file.nameIv),
            decryptString(file.mimeType, fileKey, file.mimeIv),
          ]);
          setDecryptedName(name);
          setDecryptedMime(mime);
        } catch {
          setDecryptedName('Shifrlangan fayl');
          setDecryptedMime('application/octet-stream');
        }
      } catch (err) {
        if (err.response?.data?.requiresPassword) {
          setRequiresPassword(true);
        } else {
          setError(err.response?.data?.error || 'Havola topilmadi yoki muddati o\'tgan');
        }
      } finally {
        setIsLoading(false);
      }
    };

    loadInfo();
  }, [token]);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const response = await shareApi.getInfo(token, password);
      const { file } = response.data;
      setFileInfo(file);
      setRequiresPassword(false);

      try {
        const rawKey = getRawKeyFromHash();
        if (!rawKey) throw new Error('No key in URL');
        const fileKey = await importKey(rawKey);
        const [name, mime] = await Promise.all([
          decryptString(file.originalName, fileKey, file.nameIv),
          decryptString(file.mimeType, fileKey, file.mimeIv),
        ]);
        setDecryptedName(name);
        setDecryptedMime(mime);
      } catch {
        setDecryptedName('Shifrlangan fayl');
        setDecryptedMime('application/octet-stream');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Noto\'g\'ri parol');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      const response = await shareApi.download(token, password || undefined);

      const encryptedBuffer = response.data;
      const ivFromHeader = response.headers['x-iv'];
      const rawKey = getRawKeyFromHash();
      if (!rawKey) throw new Error('Kalit URL da topilmadi');
      const fileKey = await importKey(rawKey);

      const decryptedBuffer = await decryptFile(encryptedBuffer, fileKey, ivFromHeader || fileInfo.iv);

      const blob = new Blob([decryptedBuffer], { type: decryptedMime || 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = decryptedName || 'download';
      a.click();
      URL.revokeObjectURL(url);

      toast.success('Fayl yuklab olindi va shifridan chiqarildi');
    } catch (err) {
      console.error('Download error:', err);
      toast.error(err.response?.data?.error || 'Yuklab olish muvaffaqiyatsiz');
    } finally {
      setIsDownloading(false);
    }
  };

  const FileIconComp = getMimeIcon(decryptedMime);

  return (
    <div className="min-h-screen bg-bg-base flex items-center justify-center p-6 overflow-hidden">

      {/* Background orbs */}
      <div
        className="fixed w-[700px] h-[700px] rounded-full pointer-events-none animate-orb-1"
        style={{
          top: '-20%', left: '-20%',
          background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)',
          filter: 'blur(60px)',
        }}
      />
      <div
        className="fixed w-[500px] h-[500px] rounded-full pointer-events-none animate-orb-2"
        style={{
          bottom: '-15%', right: '-15%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.1) 0%, transparent 70%)',
          filter: 'blur(50px)',
        }}
      />

      {/* Grid overlay */}
      <div
        className="fixed inset-0 opacity-[0.02] pointer-events-none"
        style={{
          backgroundImage: 'linear-gradient(#818cf8 1px, transparent 1px), linear-gradient(to right, #818cf8 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      <div className="w-full max-w-sm relative z-10">

        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-10">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
          >
            <Shield className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold gradient-text">Fayllar</span>
        </div>

        {/* Card */}
        <div
          className="rounded-2xl overflow-hidden shadow-modal animate-slide-up"
          style={{
            background: 'var(--s-modal)',
            border: '1px solid var(--b-1)',
            backdropFilter: 'blur(20px)',
          }}
        >
          {/* Gradient top border */}
          <div
            className="h-px"
            style={{ background: 'linear-gradient(90deg, transparent 0%, #6366f1 40%, #8b5cf6 60%, transparent 100%)' }}
          />

          {/* ── Loading state ─────────────────────────────────── */}
          {isLoading && (
            <div className="p-10 text-center">
              <div
                className="w-12 h-12 rounded-full border-2 border-accent/20 border-t-accent animate-spin mx-auto mb-4"
              />
              <p className="text-text-muted text-sm">Shifrlangan fayl yuklanmoqda…</p>
            </div>
          )}

          {/* ── Error state ───────────────────────────────────── */}
          {!isLoading && error && (
            <div className="p-10 text-center">
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4"
                style={{ background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.2)' }}
              >
                <AlertCircle className="w-6 h-6 text-rose" />
              </div>
              <p className="font-semibold text-text-primary mb-2">Havola mavjud emas</p>
              <p className="text-sm text-text-muted leading-relaxed">{error}</p>
            </div>
          )}

          {/* ── Password gate ─────────────────────────────────── */}
          {!isLoading && requiresPassword && (
            <div className="p-6">
              <div className="text-center mb-6">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
                  style={{
                    background: 'linear-gradient(135deg, rgba(99,102,241,0.3), rgba(139,92,246,0.3))',
                    border: '1px solid rgba(99,102,241,0.4)',
                  }}
                >
                  <Lock className="w-6 h-6 text-accent-light" />
                </div>
                <p className="font-semibold text-text-primary">Parol talab qilinadi</p>
                <p className="text-sm text-text-muted mt-1">Bu fayl parol bilan himoyalangan</p>
              </div>
              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                <Input
                  label="Parol"
                  type="password"
                  placeholder="Ulashish parolini kiriting"
                  icon={Lock}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoFocus
                />
                <Button type="submit" className="w-full" isLoading={isLoading} size="lg">
                  {!isLoading && <Lock className="w-4 h-4" />}
                  Faylni ochish
                </Button>
              </form>
            </div>
          )}

          {/* ── File info + download ──────────────────────────── */}
          {!isLoading && !error && !requiresPassword && fileInfo && (
            <div className="p-6">
              <div className="text-center mb-6">
                {/* File icon */}
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
                  style={{
                    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                    boxShadow: '0 8px 24px rgba(99,102,241,0.3)',
                  }}
                >
                  <FileIconComp className="w-7 h-7 text-white" />
                </div>

                <p
                  className="font-semibold text-text-primary text-base mb-1 max-w-[240px] mx-auto truncate"
                  title={decryptedName}
                >
                  {decryptedName || 'Shifrlangan fayl'}
                </p>

                <div className="flex items-center justify-center gap-1.5 text-sm text-text-muted">
                  <HardDrive className="w-3.5 h-3.5" />
                  <span>{formatBytes(fileInfo.fileSize)}</span>
                </div>
              </div>

              {/* E2EE notice */}
              <div
                className="flex items-center gap-3 p-3.5 rounded-xl mb-4"
                style={{ background: 'rgba(16,185,129,0.07)', border: '1px solid rgba(16,185,129,0.18)' }}
              >
                <CheckCircle2 className="w-4 h-4 text-emerald shrink-0" />
                <p className="text-xs text-emerald leading-snug">
                  Fayl brauzeringizda mahalliy ravishda shifrdan chiqariladi
                </p>
              </div>

              <Button
                className="w-full"
                size="lg"
                isLoading={isDownloading}
                onClick={handleDownload}
              >
                {!isDownloading && <Download className="w-4 h-4" />}
                {isDownloading ? 'Shifrdan chiqarilmoqda…' : 'Faylni yuklab olish'}
              </Button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-center gap-2 mt-6">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald" />
          <p className="text-xs text-text-muted">E2E shifrlash bilan himoyalangan</p>
        </div>
      </div>
    </div>
  );
}

export default ShareDownload;
