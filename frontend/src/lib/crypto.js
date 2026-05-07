/**
 * E2EE Crypto utilities using Web Crypto API
 * The server NEVER sees plaintext — all encryption/decryption happens client-side.
 */

const PBKDF2_ITERATIONS = 310000;
const PBKDF2_HASH = 'SHA-256';
const AES_KEY_LENGTH = 256;
const AES_TAG_LENGTH = 128;

/**
 * Derive an AES-GCM key from a password using PBKDF2
 * @param {string} password - User password
 * @param {Uint8Array} salt - Random salt
 * @returns {Promise<CryptoKey>}
 */
export async function deriveKey(password, salt) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: PBKDF2_HASH,
    },
    keyMaterial,
    { name: 'AES-GCM', length: AES_KEY_LENGTH },
    true,
    ['encrypt', 'decrypt', 'wrapKey', 'unwrapKey']
  );
}

/**
 * Generate a random AES-256-GCM key for file encryption
 * @returns {Promise<CryptoKey>}
 */
export async function generateFileKey() {
  return crypto.subtle.generateKey(
    { name: 'AES-GCM', length: AES_KEY_LENGTH },
    true,
    ['encrypt', 'decrypt']
  );
}

/**
 * Export a CryptoKey to base64 string
 * @param {CryptoKey} key
 * @returns {Promise<string>} base64 encoded raw key bytes
 */
export async function exportKey(key) {
  const raw = await crypto.subtle.exportKey('raw', key);
  return bufferToBase64(raw);
}

/**
 * Import a base64 string as an AES-GCM CryptoKey
 * @param {string} base64 - base64 encoded raw key bytes
 * @returns {Promise<CryptoKey>}
 */
export async function importKey(base64) {
  const raw = base64ToBuffer(base64);
  return crypto.subtle.importKey(
    'raw',
    raw,
    { name: 'AES-GCM', length: AES_KEY_LENGTH },
    true,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypt a file using AES-256-GCM
 * @param {File|ArrayBuffer} file - File or ArrayBuffer to encrypt
 * @param {CryptoKey} key - AES-GCM key
 * @returns {Promise<{ encryptedBuffer: ArrayBuffer, iv: string }>}
 */
export async function encryptFile(file, key) {
  const iv = crypto.getRandomValues(new Uint8Array(12));

  let plaintext;
  if (file instanceof File) {
    plaintext = await file.arrayBuffer();
  } else {
    plaintext = file;
  }

  const encryptedBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, tagLength: AES_TAG_LENGTH },
    key,
    plaintext
  );

  return {
    encryptedBuffer,
    iv: bufferToBase64(iv),
  };
}

/**
 * Decrypt a file using AES-256-GCM
 * @param {ArrayBuffer} encryptedBuffer - Encrypted data
 * @param {CryptoKey} key - AES-GCM key
 * @param {string} ivBase64 - Base64-encoded IV
 * @returns {Promise<ArrayBuffer>}
 */
export async function decryptFile(encryptedBuffer, key, ivBase64) {
  const iv = base64ToBuffer(ivBase64);

  return crypto.subtle.decrypt(
    { name: 'AES-GCM', iv, tagLength: AES_TAG_LENGTH },
    key,
    encryptedBuffer
  );
}

/**
 * Encrypt a string (e.g., filename, mime type)
 * @param {string} text
 * @param {CryptoKey} key
 * @returns {Promise<{ encrypted: string, iv: string }>}
 */
export async function encryptString(text, key) {
  const enc = new TextEncoder();
  const iv = crypto.getRandomValues(new Uint8Array(12));

  const encryptedBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, tagLength: AES_TAG_LENGTH },
    key,
    enc.encode(text)
  );

  return {
    encrypted: bufferToBase64(encryptedBuffer),
    iv: bufferToBase64(iv),
  };
}

/**
 * Decrypt a string
 * @param {string} encryptedBase64
 * @param {CryptoKey} key
 * @param {string} ivBase64
 * @returns {Promise<string>}
 */
export async function decryptString(encryptedBase64, key, ivBase64) {
  const iv = base64ToBuffer(ivBase64);
  const encrypted = base64ToBuffer(encryptedBase64);

  const decryptedBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv, tagLength: AES_TAG_LENGTH },
    key,
    encrypted
  );

  const dec = new TextDecoder();
  return dec.decode(decryptedBuffer);
}

/**
 * Wrap (encrypt) a CryptoKey with another key
 * Used to store the file key encrypted with user's derived key
 * @param {CryptoKey} keyToWrap - File key to encrypt
 * @param {CryptoKey} wrappingKey - User's derived key
 * @returns {Promise<{ wrappedKey: string, iv: string }>}
 */
export async function wrapKey(keyToWrap, wrappingKey) {
  const iv = crypto.getRandomValues(new Uint8Array(12));

  const wrappedKeyBuffer = await crypto.subtle.wrapKey(
    'raw',
    keyToWrap,
    wrappingKey,
    { name: 'AES-GCM', iv, tagLength: AES_TAG_LENGTH }
  );

  return {
    wrappedKey: bufferToBase64(wrappedKeyBuffer),
    iv: bufferToBase64(iv),
  };
}

/**
 * Unwrap (decrypt) a wrapped CryptoKey
 * @param {string} wrappedKeyBase64
 * @param {string} ivBase64
 * @param {CryptoKey} unwrappingKey
 * @returns {Promise<CryptoKey>}
 */
export async function unwrapKey(wrappedKeyBase64, ivBase64, unwrappingKey) {
  const iv = base64ToBuffer(ivBase64);
  const wrappedKey = base64ToBuffer(wrappedKeyBase64);

  return crypto.subtle.unwrapKey(
    'raw',
    wrappedKey,
    unwrappingKey,
    { name: 'AES-GCM', iv, tagLength: AES_TAG_LENGTH },
    { name: 'AES-GCM', length: AES_KEY_LENGTH },
    true,
    ['encrypt', 'decrypt']
  );
}

/**
 * Generate a random salt for PBKDF2
 * @returns {Uint8Array}
 */
export function generateSalt() {
  return crypto.getRandomValues(new Uint8Array(32));
}

/**
 * Convert ArrayBuffer or TypedArray to base64 string
 * @param {ArrayBuffer|Uint8Array} buffer
 * @returns {string}
 */
export function bufferToBase64(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Convert base64 string to Uint8Array
 * @param {string} base64
 * @returns {Uint8Array}
 */
export function base64ToBuffer(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

const WK_SESSION_KEY = 'fayllar_wk';

export async function importWrappingKey(base64) {
  const raw = base64ToBuffer(base64);
  return crypto.subtle.importKey(
    'raw',
    raw,
    { name: 'AES-GCM', length: AES_KEY_LENGTH },
    true,
    ['wrapKey', 'unwrapKey']
  );
}

export async function storeWrappingKeyFromPassword(password, keySaltBase64) {
  const salt = base64ToBuffer(keySaltBase64);
  const key = await deriveKey(password, salt);
  const raw = await exportKey(key);
  sessionStorage.setItem(WK_SESSION_KEY, raw);
}

export async function getSessionWrappingKey() {
  const raw = sessionStorage.getItem(WK_SESSION_KEY);
  if (!raw) return null;
  return importWrappingKey(raw);
}

export function clearSessionWrappingKey() {
  sessionStorage.removeItem(WK_SESSION_KEY);
}

/**
 * Format bytes into human-readable string
 * @param {number} bytes
 * @returns {string}
 */
export function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
