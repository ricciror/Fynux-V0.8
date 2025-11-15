// File: apps/api-main/src/utils/encryption.ts
// (VERSI PERBAIKAN FINAL - Type-Safety)

import { createCipheriv, createDecipheriv, scryptSync, randomBytes } from 'crypto';
import { Buffer } from 'buffer';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY;

if (!ENCRYPTION_KEY || ENCRYPTION_KEY.length < 32) {
  throw new Error("ENCRYPTION_KEY tidak diatur di .env atau panjangnya kurang dari 32 karakter.");
}

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const SALT_LENGTH = 64;
const TAG_LENGTH = 16;
const KEY_LENGTH = 32;

const getKey = (salt: Buffer): Buffer => {
  if (!ENCRYPTION_KEY) {
    throw new Error("Kunci Enkripsi tidak tersedia.");
  }
  return scryptSync(ENCRYPTION_KEY, salt, KEY_LENGTH);
};

// --- FUNGSI ENKRIPSI (Tidak Berubah) ---
export const encrypt = (text: string): string => {
  try {
    const salt = randomBytes(SALT_LENGTH);
    const key = getKey(salt);
    const iv = randomBytes(IV_LENGTH);

    const cipher = createCipheriv(ALGORITHM, key, iv);
    
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag();
    
    return `${salt.toString('hex')}:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
  
  } catch (error) {
    console.error("Error saat enkripsi:", error);
    throw new Error("Gagal mengenkripsi data.");
  }
};

// --- FUNGSI DEKRIPSI (PERBAIKAN) ---
export const decrypt = (encryptedText: string): string => {
  try {
    const parts = encryptedText.split(':');
    if (parts.length !== 4) {
      throw new Error("Format teks terenkripsi tidak valid.");
    }

    // --- PERBAIKAN: Gunakan '!' untuk meyakinkan TypeScript ---
    // Kita bisa lakukan ini dengan aman karena cek parts.length di atas
    const salt = Buffer.from(parts[0]!, 'hex');
    const iv = Buffer.from(parts[1]!, 'hex');
    const authTag = Buffer.from(parts[2]!, 'hex');
    const encryptedString = parts[3]!; // Simpan sebagai string
    // ----------------------------------------------------

    const key = getKey(salt); 

    const decipher = createDecipheriv(ALGORITHM, key, iv); 
    decipher.setAuthTag(authTag); 
    
    // --- PERBAIKAN: Panggil 'update' dengan string dan encoding ---
    // Ini menyelesaikan error TS2769 (overload)
    let decrypted: string = decipher.update(encryptedString, 'hex', 'utf8'); 
    decrypted += decipher.final('utf8');
    // ----------------------------------------------------
    
    return decrypted;

  } catch (error) {
    console.error("Error saat dekripsi:", error);
    throw new Error("Gagal mendekripsi data (kunci mungkin salah atau data korup).");
  }
};