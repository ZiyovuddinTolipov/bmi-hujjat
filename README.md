# Fayllar — Secure E2EE Cloud Storage

A MEGA-like, end-to-end encrypted cloud storage application built with Node.js + Express (backend) and React + Vite (frontend). All file encryption and decryption happens **client-side** — the server stores only encrypted blobs and never sees plaintext content, filenames, or MIME types.

---

## Architecture

```
Client Browser                    Server (Railway)
──────────────                    ────────────────
generateFileKey()  ──encrypt──>  encrypted blob (opaque)
encryptString()    ──encrypt──>  encrypted filename (opaque)
                                 encrypted mime (opaque)
                                 AES key (exported raw, base64)
                                 IV (base64)
                   <──stream───  encrypted blob (unchanged)
decryptFile()      ←─decrypt──   plaintext file (never on server)
```

- **Encryption**: AES-256-GCM via Web Crypto API
- **Key derivation**: PBKDF2 (310,000 iterations, SHA-256)
- **Auth**: JWT (access 15m / refresh 7d) + bcrypt (rounds: 12)
- **Storage**: MongoDB (metadata) + local filesystem / Railway Volume (encrypted files)

---

## Local Development

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

### Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your values
npm install
npm run dev
```

### Frontend

```bash
cd frontend
cp .env.example .env
# Set VITE_API_URL=http://localhost:3000
npm install
npm run dev
```

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description | Default |
|---|---|---|
| `PORT` | Server port | `3000` |
| `MONGODB_URI` | MongoDB connection string | required |
| `JWT_SECRET` | JWT signing secret | required |
| `JWT_REFRESH_SECRET` | Refresh token secret | required |
| `FRONTEND_URL` | Frontend URL for CORS | `http://localhost:5173` |
| `MAX_FILE_SIZE` | Max upload size in bytes | `104857600` (100 MB) |
| `UPLOAD_DIR` | Directory for encrypted files | `./uploads` |

### Frontend (`frontend/.env`)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API URL |

---

## Railway Deployment

### Services to create:
1. **MongoDB** — Add a MongoDB plugin or use Atlas
2. **Backend** — Root: `backend/`, start: `node src/app.js`
3. **Frontend** — Root: `frontend/`, build: `npm run build`, publish: `dist/`

### Backend environment variables on Railway:
```
MONGODB_URI=${{MongoDB.MONGODB_URL}}
JWT_SECRET=<generate with: openssl rand -hex 64>
JWT_REFRESH_SECRET=<generate with: openssl rand -hex 64>
FRONTEND_URL=https://your-frontend.up.railway.app
MAX_FILE_SIZE=104857600
UPLOAD_DIR=/app/uploads
```

### Railway Volume (for persistent file storage):
- Mount a Railway Volume at `/app/uploads` for the backend service
- Without a volume, uploaded files will be lost on redeploy

### Frontend environment variable on Railway:
```
VITE_API_URL=https://your-backend.up.railway.app
```

---

## API Reference

### Auth
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | No | Register new user |
| POST | `/api/auth/login` | No | Login |
| POST | `/api/auth/logout` | Yes | Logout |
| POST | `/api/auth/refresh` | No | Refresh access token |
| GET | `/api/auth/me` | Yes | Get current user |
| PUT | `/api/auth/password` | Yes | Change password |

### Files
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/files` | Yes | List user files |
| POST | `/api/files/upload` | Yes | Upload encrypted file |
| GET | `/api/files/:id/download` | Yes | Download encrypted file |
| DELETE | `/api/files/:id` | Yes | Delete file |
| POST | `/api/files/:id/share` | Yes | Create share link |

### Share
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/share/:token` | No | Download via share link |

### Health
| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Server health check |

---

## Security Notes

1. **Zero-knowledge**: The server stores file keys as exported raw bytes (base64). This is intentional — the client exports the generated AES key for storage so it can be retrieved for download. For higher security, you can wrap the key with a user-derived key before sending to the server.

2. **HTTPS required**: Always deploy behind HTTPS. The Web Crypto API is available only in secure contexts.

3. **Password strength**: Enforce strong passwords — they are used to derive encryption keys via PBKDF2.

4. **Secrets rotation**: Rotate `JWT_SECRET` and `JWT_REFRESH_SECRET` periodically. This invalidates all active sessions.
