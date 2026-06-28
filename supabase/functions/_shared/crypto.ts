/**
 * AES-256-GCM encryption for refresh_token at rest.
 * Uses the TOKEN_ENCRYPTION_KEY env var (32-byte base64-encoded key).
 *
 * The stored format is: base64(iv):base64(ciphertext)
 * IV is 12 random bytes (standard for GCM).
 */

let cachedKey: CryptoKey | null = null;

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Derives or retrieves the AES-256-GCM CryptoKey from TOKEN_ENCRYPTION_KEY.
 * The env var must be a 32-byte base64-encoded string.
 * Result is cached for the lifetime of the isolate.
 */
export async function getEncryptionKey(): Promise<CryptoKey> {
  if (cachedKey) return cachedKey;

  const keyBase64 = Deno.env.get('TOKEN_ENCRYPTION_KEY');
  if (!keyBase64) {
    throw new Error('TOKEN_ENCRYPTION_KEY environment variable is not set');
  }

  const keyBytes = base64ToBytes(keyBase64);
  if (keyBytes.length !== 32) {
    throw new Error(
      `TOKEN_ENCRYPTION_KEY must be 32 bytes when decoded, got ${keyBytes.length}`,
    );
  }

  cachedKey = await crypto.subtle.importKey('raw', keyBytes, { name: 'AES-GCM' }, false, [
    'encrypt',
    'decrypt',
  ]);

  return cachedKey;
}

/**
 * Encrypts a plaintext string and returns "base64(iv):base64(ciphertext)".
 */
export async function encryptToken(plaintext: string): Promise<string> {
  const key = await getEncryptionKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);

  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);

  return `${bytesToBase64(iv)}:${bytesToBase64(new Uint8Array(ciphertext))}`;
}

/**
 * Decrypts a string in the format "base64(iv):base64(ciphertext)".
 */
export async function decryptToken(encrypted: string): Promise<string> {
  const key = await getEncryptionKey();
  const colonIndex = encrypted.indexOf(':');
  if (colonIndex === -1) {
    throw new Error('Invalid encrypted token format: missing iv separator');
  }

  const ivBase64 = encrypted.substring(0, colonIndex);
  const ciphertextBase64 = encrypted.substring(colonIndex + 1);

  const iv = base64ToBytes(ivBase64);
  const ciphertext = base64ToBytes(ciphertextBase64);

  const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);

  return new TextDecoder().decode(decrypted);
}
