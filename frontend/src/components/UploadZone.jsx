import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, X, FileIcon, CheckCircle2, AlertCircle, Lock, ShieldCheck } from 'lucide-react';
import { clsx } from 'clsx';
import { generateFileKey, encryptFile, encryptString, exportKey, wrapKey, getSessionWrappingKey, formatBytes } from '../lib/crypto';
import { filesApi } from '../lib/api';
import { useAuthStore } from '../hooks/useAuth';
import toast from 'react-hot-toast';

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB

const STATUS_CONFIG = {
  pending: {
    label: 'Navbatda',
    color: 'text-text-muted',
    bg: 'bg-border-default/40',
    spinner: true,
    spinnerColor: 'border-text-muted border-t-text-secondary',
  },
  encrypting: {
    label: 'Shifrlanyapti',
    color: 'text-amber',
    bg: 'bg-amber/10',
    icon: Lock,
    pulse: true,
  },
  uploading: {
    label: 'Yuklanmoqda',
    color: 'text-accent-light',
    bg: 'bg-accent-muted',
    spinner: true,
    spinnerColor: 'border-accent/30 border-t-accent',
  },
  done: {
    label: 'Tayyor',
    color: 'text-emerald',
    bg: 'bg-emerald-muted',
    icon: CheckCircle2,
  },
  error: {
    label: 'Xato',
    color: 'text-rose',
    bg: 'bg-rose-muted',
    icon: AlertCircle,
  },
};

function UploadItem({ item, onRemove }) {
  const cfg = STATUS_CONFIG[item.status] || STATUS_CONFIG.pending;
  const StatusIcon = cfg.icon;

  return (
    <div
      className={clsx(
        'flex items-center gap-3 px-4 py-3 rounded-xl',
        'border border-border-subtle',
        'bg-bg-elevated',
        'transition-all duration-200',
        item.status === 'done' && 'border-emerald/20',
        item.status === 'error' && 'border-rose/20',
      )}
    >
      {/* File type icon */}
      <div className="w-8 h-8 rounded-lg bg-bg-overlay flex items-center justify-center shrink-0">
        <FileIcon className="w-4 h-4 text-text-muted" />
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-text-primary truncate">{item.file.name}</p>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-xs text-text-muted">{formatBytes(item.file.size)}</span>

          {/* Progress bar */}
          {item.status === 'uploading' && (
            <div className="flex-1 h-1 bg-border-subtle rounded-full overflow-hidden max-w-[120px]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${item.progress}%`,
                  background: 'linear-gradient(90deg, #6366f1, #8b5cf6)',
                }}
              />
            </div>
          )}
          {item.status === 'uploading' && item.progress > 0 && (
            <span className="text-xs text-accent-light">{item.progress}%</span>
          )}
          {item.error && (
            <span className="text-xs text-rose truncate">{item.error}</span>
          )}
        </div>
      </div>

      {/* Status badge */}
      <div className={clsx('flex items-center gap-1.5 px-2.5 py-1 rounded-full shrink-0', cfg.bg)}>
        {cfg.spinner ? (
          <div className={clsx('w-3 h-3 rounded-full border-[1.5px] animate-spin shrink-0', cfg.spinnerColor)} />
        ) : StatusIcon ? (
          <StatusIcon className={clsx('w-3 h-3 shrink-0', cfg.color, cfg.pulse && 'animate-pulse')} />
        ) : null}
        <span className={clsx('text-xs font-medium', cfg.color)}>{cfg.label}</span>
      </div>

      {/* Remove button */}
      {(item.status === 'error' || item.status === 'done') && (
        <button
          onClick={() => onRemove(item.id)}
          className="p-1 rounded-lg text-text-muted hover:text-text-secondary hover:bg-white/[0.04] transition-all duration-150 shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

export function UploadZone({ onUploadComplete, userPassword }) {
  const [uploadQueue, setUploadQueue] = useState([]);
  const { updateUser, user } = useAuthStore();

  const updateItem = (id, updates) => {
    setUploadQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const processFile = async (file, id) => {
    try {
      updateItem(id, { status: 'encrypting' });

      // Generate a unique AES-256 key for this file
      const fileKey = await generateFileKey();

      // Encrypt the file content
      const { encryptedBuffer, iv } = await encryptFile(file, fileKey);

      // Encrypt the filename
      const { encrypted: encryptedName, iv: nameIv } = await encryptString(file.name, fileKey);

      // Encrypt the mime type
      const { encrypted: encryptedMime, iv: mimeIv } = await encryptString(
        file.type || 'application/octet-stream',
        fileKey
      );

      const wrappingKey = await getSessionWrappingKey();
      let encryptedKeyValue, keyIvValue;
      if (wrappingKey) {
        const { wrappedKey, iv: keyIv } = await wrapKey(fileKey, wrappingKey);
        encryptedKeyValue = wrappedKey;
        keyIvValue = keyIv;
      } else {
        encryptedKeyValue = await exportKey(fileKey);
        keyIvValue = null;
      }

      updateItem(id, { status: 'uploading', progress: 0 });

      // Build multipart form
      const formData = new FormData();
      const encryptedBlob = new Blob([encryptedBuffer], { type: 'application/octet-stream' });
      formData.append('file', encryptedBlob, 'encrypted.enc');
      formData.append('encryptedKey', encryptedKeyValue);
      if (keyIvValue) formData.append('keyIv', keyIvValue);
      formData.append('iv', iv);
      formData.append('originalName', encryptedName);
      formData.append('nameIv', nameIv);
      formData.append('mimeType', encryptedMime);
      formData.append('mimeIv', mimeIv);

      const response = await filesApi.upload(formData, (progressEvent) => {
        const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        updateItem(id, { progress });
      });

      updateItem(id, { status: 'done' });

      // Update user storage in state
      if (user) {
        updateUser({ storageUsed: (user.storageUsed || 0) + file.size });
      }

      onUploadComplete(response.data.file);
      toast.success(`"${file.name}" shifrlandi va yuklandi`);
    } catch (err) {
      console.error('Upload error:', err);
      const msg = err.response?.data?.error || 'Yuklash muvaffaqiyatsiz';
      updateItem(id, { status: 'error', error: msg });
      toast.error(msg);
    }
  };

  const onDrop = useCallback(
    (acceptedFiles, rejectedFiles) => {
      rejectedFiles.forEach((rejected) => {
        const errors = rejected.errors.map((e) => e.message).join(', ');
        toast.error(`${rejected.file.name}: ${errors}`);
      });

      const newItems = acceptedFiles.map((file) => ({
        id: Math.random().toString(36).slice(2),
        file,
        status: 'pending',
        progress: 0,
        error: null,
      }));

      setUploadQueue((prev) => [...prev, ...newItems]);

      // Process each file sequentially to avoid memory issues
      newItems.reduce((promise, item) => {
        return promise.then(() => processFile(item.file, item.id));
      }, Promise.resolve());
    },
    [onUploadComplete, user, updateUser]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxSize: MAX_FILE_SIZE,
    multiple: true,
  });

  const removeItem = (id) => {
    setUploadQueue((prev) => prev.filter((item) => item.id !== id));
  };

  const activeItems = uploadQueue.filter((i) => i.status !== 'done' || uploadQueue.length <= 5);

  return (
    <div className="space-y-3">
      {/* Drop zone */}
      <div
        {...getRootProps()}
        className={clsx(
          'relative rounded-2xl cursor-pointer transition-all duration-300 overflow-hidden',
          'focus:outline-none',
          isDragActive
            ? 'upload-zone-border-active scale-[1.01]'
            : 'upload-zone-border hover:scale-[1.005]'
        )}
        style={{
          background: isDragActive
            ? 'rgba(99,102,241,0.06)'
            : 'var(--s-dark)',
        }}
      >
        <input {...getInputProps()} />

        {/* Drag-active glow overlay */}
        {isDragActive && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: 'radial-gradient(ellipse at center, rgba(99,102,241,0.12) 0%, transparent 70%)',
            }}
          />
        )}

        <div className="flex flex-col items-center gap-4 py-12 px-6 text-center">
          {/* Icon */}
          <div
            className={clsx(
              'w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-300',
              isDragActive ? 'scale-110' : 'scale-100'
            )}
            style={{
              background: isDragActive
                ? 'linear-gradient(135deg, rgba(99,102,241,0.3), rgba(139,92,246,0.3))'
                : 'rgba(99,102,241,0.1)',
              border: `1px solid ${isDragActive ? 'rgba(99,102,241,0.5)' : 'rgba(99,102,241,0.15)'}`,
              boxShadow: isDragActive ? '0 0 24px rgba(99,102,241,0.3)' : 'none',
            }}
          >
            {isDragActive ? (
              <ShieldCheck
                className="w-7 h-7 text-accent-light"
                style={{ filter: 'drop-shadow(0 0 8px rgba(99,102,241,0.6))' }}
              />
            ) : (
              <Upload className="w-7 h-7 text-text-muted" />
            )}
          </div>

          {/* Text */}
          <div>
            <p className={clsx(
              'text-base font-semibold transition-colors duration-200',
              isDragActive ? 'text-accent-light' : 'text-text-primary'
            )}>
              {isDragActive ? 'Shifrlash va yuklash uchun qo\'yib yuboring' : 'Shifrlash va yuklash uchun fayllarni tashlang'}
            </p>
            <p className="text-sm text-text-muted mt-1.5">
              {isDragActive
                ? 'Fayllar AES-256 bilan shifrlangach uzatiladi'
                : <>yoki <span className="text-accent-light font-medium">fayllarni tanlang</span> — har biri 100 MB gacha</>
              }
            </p>
          </div>

          {/* E2EE badge */}
          <div
            className="flex items-center gap-2 px-4 py-2 rounded-full"
            style={{
              background: 'rgba(16,185,129,0.08)',
              border: '1px solid rgba(16,185,129,0.2)',
            }}
          >
            <Lock className="w-3 h-3 text-emerald" />
            <span className="text-xs text-emerald font-medium">Yuklashdan oldin E2E shifrlangan</span>
          </div>
        </div>
      </div>

      {/* Upload queue */}
      {activeItems.length > 0 && (
        <div className="space-y-2 animate-fade-in">
          {activeItems.map((item) => (
            <UploadItem key={item.id} item={item} onRemove={removeItem} />
          ))}
        </div>
      )}
    </div>
  );
}

export default UploadZone;
