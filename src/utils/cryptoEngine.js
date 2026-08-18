// Client-Side Native Web Crypto Engine (256-Bit AES-GCM End-to-End Encryption)

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function bufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBuffer(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Derive a 256-bit CryptoKey from normalized room secret code & salt using PBKDF2 (100,000 iterations)
 */
export async function deriveRoomKey(roomCode, saltString = 'GHOST_SALT_V1') {
  if (!roomCode) return null;
  try {
    const normalizedCode = (roomCode || '').trim().toUpperCase();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(normalizedCode),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );

    const key = await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: encoder.encode(saltString),
        iterations: 100000,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );

    return key;
  } catch (err) {
    console.error('Failed to derive encryption key:', err);
    return null;
  }
}

/**
 * Encrypt arbitrary payload object using AES-GCM with fresh 96-bit IV
 */
export async function encryptPayload(dataObj, cryptoKey) {
  if (!cryptoKey) return dataObj;

  try {
    const jsonString = JSON.stringify(dataObj);
    const encodedData = encoder.encode(jsonString);

    const iv = crypto.getRandomValues(new Uint8Array(12));

    const ciphertextBuffer = await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv
      },
      cryptoKey,
      encodedData
    );

    return {
      encrypted: true,
      iv: bufferToBase64(iv),
      ciphertext: bufferToBase64(ciphertextBuffer)
    };
  } catch (err) {
    console.error('E2E Encryption failed:', err);
    return dataObj; // Fallback to raw if crypto unsupported
  }
}

/**
 * Decrypt payload ciphertext using AES-GCM key and IV
 */
export async function decryptPayload(encryptedObj, cryptoKey) {
  if (!encryptedObj || !encryptedObj.encrypted || !cryptoKey) {
    return encryptedObj;
  }

  try {
    const iv = new Uint8Array(base64ToBuffer(encryptedObj.iv));
    const ciphertext = base64ToBuffer(encryptedObj.ciphertext);

    const decryptedBuffer = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv
      },
      cryptoKey,
      ciphertext
    );

    const jsonString = decoder.decode(decryptedBuffer);
    return JSON.parse(jsonString);
  } catch (err) {
    console.warn('E2E Decryption warning:', err);
    return {
      text: '⚠️ [Encrypted Message - Key Mismatch]',
      corrupted: true
    };
  }
}
