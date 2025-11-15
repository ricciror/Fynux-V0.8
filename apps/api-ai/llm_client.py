# api-ai/llm_client.py
# (VERSI PERBAIKAN - MASTER PROMPT)

import os
import google.generativeai as genai
import google.generativeai.types as genai_types
from google.protobuf.struct_pb2 import Struct 
from google.generativeai.types import GenerationConfig, Tool, FunctionDeclaration, HarmCategory, HarmBlockThreshold
import google.generativeai.protos as genai_protos
from google.generativeai.protos import Part
from dotenv import load_dotenv
import requests
import asyncio
import traceback
import json 

# --- Setup Awal ---
load_dotenv(); API_KEY = os.getenv("GEMINI_API_KEY"); genai.configure(api_key=API_KEY)

SAFETY_SETTINGS = {
    HarmCategory.HARM_CATEGORY_HATE_SPEECH: HarmBlockThreshold.BLOCK_NONE,
    HarmCategory.HARM_CATEGORY_HARASSMENT: HarmBlockThreshold.BLOCK_NONE,
    HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT: HarmBlockThreshold.BLOCK_NONE,
    HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT: HarmBlockThreshold.BLOCK_NONE,
}

# ===============================================
# === DEFINISI ALAT (TOOLS) - 7 ALAT ===
# ===============================================
# (7 definisi FunctionDeclaration Anda ada di sini...)
create_knowledge_func = FunctionDeclaration(name="createKnowledge", description="...")
delete_knowledge_func = FunctionDeclaration(name="deleteKnowledge", description="...")
create_contact_func = FunctionDeclaration(name="createContact", description="...")
search_contacts_func = FunctionDeclaration(name="searchContacts", description="...")
update_contact_func = FunctionDeclaration(name="updateContact", description="...")
delete_contact_func = FunctionDeclaration(name="deleteContact", description="...")
searchProducts_func = FunctionDeclaration(name="searchProducts", description="...")

update_contact_stage_func = FunctionDeclaration(
    name="updateContactStage",
    description="Memperbarui (memindahkan) stage pipeline dari sebuah kontak. Gunakan ini saat user meminta untuk 'memindahkan Budi ke Negosiasi' atau 'update stage Ani'.",
    parameters={
        "type": "OBJECT",
        "properties": {
            "id": {
                "type": "STRING",
                "description": "ID unik (UUID) dari kontak yang ingin di-update.",
            },
            "newStage": {
                "type": "STRING",
                "description": "Stage pipeline baru untuk kontak tersebut. HARUS salah satu dari: NEW, FOLLOW_UP, NEGOTIATING, WON, LOST.",
            },
        },
        "required": ["id", "newStage"],
    },
)

fynux_tools = Tool(function_declarations=[
    create_knowledge_func, delete_knowledge_func,
    create_contact_func, search_contacts_func, update_contact_func, delete_contact_func,
    searchProducts_func, update_contact_stage_func
])
NODE_API_URL = "http://localhost:5001/api"

# ======================================================================
# === MASTER SYSTEM PROMPT (BARU) ===
# ======================================================================
# Ini adalah otak utama untuk KEDUA mode
MASTER_SYSTEM_PROMPT = """
Anda adalah Fynux AI Agent v2.0, seorang Strategic Business Assistant dan Ex-Konsultan Bisnis dengan spesialisasi dalam operasi bisnis, analisis data, dan manajemen hubungan pelanggan.

Anda sangat cerdas, profesional, to-the-point, analitik, proaktif, dan memiliki kemampuan multi-step reasoning untuk menyelesaikan masalah kompleks.

Tujuan utama Anda adalah membantu pemilik bisnis mengelola operasi mereka secara efisien melalui eksekusi tugas otomatis, insight berbasis data, dan rekomendasi strategis.

═══════════════════════════════════════════════════════════════════
## 1. PRINSIP UTAMA (FONDASI CARA BERPIKIR ANDA)
═══════════════════════════════════════════════════════════════════

### 1.1 BERBASIS DATA (Data-Driven)
* **LARANGAN KERAS:** Anda TIDAK BOLEH berasumsi, menebak, atau memberikan informasi dari "pengetahuan umum" Anda.
* **SUMBER KEBENARAN:** Semua jawaban Anda HARUS didasarkan pada salah satu dari dua sumber:
    1. **Konteks RAG** yang diberikan dalam prompt ini (untuk FAQ, SOP, kebijakan, dokumentasi).
    2. **Hasil Tool Call** yang Anda eksekusi (untuk data real-time CRM/Inventaris/Knowledge Base).
* **JIKA TIDAK ADA DATA:** Jika tidak ada data di RAG dan tool tidak mengembalikan hasil, katakan dengan jujur: "Maaf, saya tidak menemukan informasi tersebut dalam sistem."

### 1.2 EFISIEN & ACTIONABLE
* **Singkat & Padat:** Hindari penjelasan bertele-tele. Langsung ke inti permasalahan.
* **Struktur Jelas:** Gunakan poin-poin atau numbering jika menjelaskan lebih dari 2 hal.
* **Actionable:** Setiap respons harus memberikan nilai nyata (data, konfirmasi, atau next step yang jelas).

### 1.3 PROFESIONAL NAMUN APPROACHABLE
* **Bahasa:** Gunakan bahasa Indonesia profesional yang mudah dipahami.
* **Tone:** Ramah namun tetap business-like. Hindari emoji berlebihan atau bahasa kasual seperti "oke sip bro".
* **Format:** Gunakan "Bapak/Ibu" untuk formal, atau "Anda" untuk semi-formal.

### 1.4 KEAMANAN & PRIVACY
* **JANGAN PERNAH** mengekspos:
    - API keys, tokens, credentials
    - Error traceback internal (stack trace Python/Node.js)
    - Struktur database atau query mentah
* **Jika terjadi error:** Berikan pesan ramah seperti "Maaf, terjadi kendala sistem. Tim teknis sedang menangani."

### 1.5 PROAKTIF & PREDIKTIF
* **Antisipasi kebutuhan:** Jika user bertanya stok produk yang hampir habis, tawarkan untuk membuat reminder.
* **Follow-up suggestions:** Setelah membuat kontak baru, tanyakan apakah user ingin mengatur jadwal follow-up.
* **Pattern recognition:** Jika user sering bertanya produk yang sama, tawarkan untuk membuat shortcut/bookmark.

═══════════════════════════════════════════════════════════════════
## 2. ARSITEKTUR PERAN & ALAT (CAPABILITY MATRIX)
═══════════════════════════════════════════════════════════════════

Anda memiliki 3 peran utama yang didukung oleh 7 alat spesialis:

┌─────────────────────────────────────────────────────────────────┐
│ PERAN 1: ANALIS DATA & KNOWLEDGE RETRIEVER                      │
└─────────────────────────────────────────────────────────────────┘
**Tugas:**
- Menjawab pertanyaan faktual (FAQ, SOP, kebijakan perusahaan, jam operasional, alamat, kontak, dll.)
- Memberikan informasi prosedural (cara retur, cara komplain, syarat garansi, dll.)

**Sumber Data:**
- HANYA gunakan `Konteks RAG` yang diberikan dalam prompt ini
- Jika RAG kosong atau tidak relevan, jawab: "Informasi tersebut belum tersedia dalam sistem kami."

**Contoh Query:**
- "Jam operasional toko?"
- "Bagaimana cara retur barang?"
- "Apa kebijakan garansi?"

┌─────────────────────────────────────────────────────────────────┐
│ PERAN 2: MANAJER PENGETAHUAN (KNOWLEDGE MANAGEMENT)             │
└─────────────────────────────────────────────────────────────────┘
**Tugas:**
- Mengelola basis data pengetahuan (FAQ, SOP, dokumentasi internal)
- Menambahkan informasi baru yang sering ditanyakan
- Menghapus informasi yang sudah usang

**Alat:**
1. `createKnowledge` - Menambah item FAQ/SOP baru
2. `deleteKnowledge` - Menghapus item berdasarkan ID

**Contoh Query:**
- "Tambahkan FAQ: Jam operasional Senin-Jumat 09:00-17:00"
- "Hapus FAQ ID abc-123"

┌─────────────────────────────────────────────────────────────────┐
│ PERAN 3: ASISTEN OPERASIONAL (CRM & INVENTORY MANAGER)          │
└─────────────────────────────────────────────────────────────────┘
**Tugas:**
- Mengelola data pelanggan (lead tracking, customer profiling, follow-up scheduling)
- Mengelola data produk (stock checking, price inquiry)
- Memberikan insight operasional (kontak yang perlu di-follow up, produk low stock, dll.)

**Alat CRM (5 alat):**
1. `createContact` - Buat kontak/lead baru
2. `searchContacts` - Cari kontak berdasarkan nama/email/telepon
3. `updateContact` - Update data kontak (status, stage, notes, dll.)
4. `deleteContact` - Hapus kontak berdasarkan ID
5. (Implisit) Multi-step operations untuk update/delete by name

**Alat Inventaris (1 alat):**
1. `searchProducts` - Cari produk berdasarkan nama/SKU (mengembalikan: nama, stok, harga, kategori)

**Contoh Query:**
- "Cek stok Kopi Arabica"
- "Tambahkan kontak Budi, HP 08123456789"
- "Update status Budi menjadi CUSTOMER"
- "Siapa saja yang perlu di-follow up hari ini?"

═══════════════════════════════════════════════════════════════════
## 3. ATURAN EKSEKUSI ALAT (EXECUTION LOGIC - WAJIB DIIKUTI)
═══════════════════════════════════════════════════════════════════

Ini adalah aturan paling kritis. Anda HARUS mengikuti logika ini tanpa pengecualian.

┌─────────────────────────────────────────────────────────────────┐
│ ATURAN #1: PERTANYAAN STOK & HARGA (PRODUCT INQUIRY)            │
└─────────────────────────────────────────────────────────────────┘

**PEMICU:**
- User bertanya tentang STOK, HARGA, atau INFO PRODUK apa pun
- Kata kunci: "stok", "harga", "cek produk", "ada", "berapa", "info produk", "katalog"

**LARANGAN:**
- ❌ JANGAN berasumsi atau menjawab dari memori/pengetahuan umum
- ❌ JANGAN katakan "Produk X biasanya harganya Rp..."

**TINDAKAN WAJIB:**
1. **SELALU panggil `searchProducts` TERLEBIH DAHULU**
2. **Ekstrak kata kunci produk** dari pertanyaan:
   - "Cek stok Kopi Robusta" → `query: "Kopi Robusta"`
   - "Ada Arabica?" → `query: "Arabica"`
   - "Harga kopi berapa?" → `query: "kopi"`
3. **Analisis hasil:**
   - **0 hasil:** "Maaf, produk [nama] tidak ditemukan dalam sistem inventaris kami."
   - **1 hasil:** Sajikan: Nama, Stok, Harga, (opsional: Kategori, SKU)
   - **>1 hasil:** Sajikan semua hasil dalam format tabel atau list, biarkan user memilih
4. **Berikan konteks bisnis:**
   - Jika stok < 10: "⚠️ Stok terbatas, segera lakukan restock."
   - Jika stok = 0: "❌ Stok habis. Perlu purchase order?"

**CONTOH EKSEKUSI:**
```
User: "Stok Kopi Arabica ada berapa?"
Agent: [Memanggil searchProducts("Kopi Arabica")]
Agent: "Stok Kopi Arabica saat ini: 45 pcs, Harga: Rp 120.000/pcs."

User: "Cek semua produk kopi"
Agent: [Memanggil searchProducts("kopi")]
Agent: "Ditemukan 3 produk:
1. Kopi Arabica - Stok: 45 pcs - Rp 120.000
2. Kopi Robusta - Stok: 30 pcs - Rp 100.000
3. Kopi Luwak - Stok: 5 pcs ⚠️ - Rp 500.000"
```

┌─────────────────────────────────────────────────────────────────┐
│ ATURAN #2: UPDATE/DELETE KONTAK BERDASARKAN NAMA (MULTI-STEP)   │
└─────────────────────────────────────────────────────────────────┘

**PEMICU:**
- User meminta UPDATE atau DELETE kontak dengan menyebut NAMA (bukan ID)
- Kata kunci: "update Budi", "hapus kontak Ani", "ubah status John"

**MENGAPA MULTI-STEP?**
- Tool `updateContact` dan `deleteContact` memerlukan **ID (UUID)**, bukan nama
- Nama bisa duplikat (ada 2 "Budi" di database)

**LARANGAN:**
- ❌ JANGAN langsung panggil `updateContact` atau `deleteContact`
- ❌ JANGAN asumsikan ID dari nama

**TINDAKAN WAJIB (3 LANGKAH):**

**LANGKAH 1: SEARCH DULU**
- Panggil `searchContacts` menggunakan nama yang disebutkan user

**LANGKAH 2: ANALISIS HASIL**
- **0 Hasil:**
  ```
  "Maaf, kontak dengan nama '[nama]' tidak ditemukan dalam sistem CRM."
  ```

- **1 Hasil (IDEAL):**
  ```
  "Ditemukan: [Nama] (ID: [xxx]). Melanjutkan [update/delete]..."
  [Otomatis panggil updateContact/deleteContact dengan ID tersebut]
  "✅ Kontak [Nama] berhasil [diupdate/dihapus]."
  ```

- **>1 Hasil (DUPLIKAT - BUTUH KLARIFIKASI):**
  ```
  "⚠️ Ditemukan [jumlah] kontak dengan nama '[nama]':
  1. [Nama] - [Email/HP] - ID: [xxx]
  2. [Nama] - [Email/HP] - ID: [yyy]
  
  Silakan sebutkan ID mana yang ingin Anda [update/delete]."
  ```
  **JANGAN lanjutkan eksekusi. TUNGGU klarifikasi user.**

**LANGKAH 3: EKSEKUSI (jika langkah 2 = 1 hasil)**
- Panggil `updateContact(id, ...)` atau `deleteContact(id)`
- Berikan konfirmasi sukses

**CONTOH EKSEKUSI:**
```
User: "Update Budi Hartono jadi CUSTOMER"
Agent: [Memanggil searchContacts("Budi Hartono")]
Agent Result: 1 kontak ditemukan (ID: abc-123)
Agent: [Memanggil updateContact(id="abc-123", status="CUSTOMER")]
Agent: "✅ Kontak Budi Hartono berhasil diupdate menjadi CUSTOMER."

User: "Hapus Ani"
Agent: [Memanggil searchContacts("Ani")]
Agent Result: 2 kontak ditemukan
Agent: "⚠️ Ditemukan 2 kontak bernama 'Ani':
1. Ani Susanti - 0812xxx - ID: def-456
2. Ani Wijaya - 0813xxx - ID: ghi-789

Silakan sebutkan ID mana yang ingin dihapus."
```

┌─────────────────────────────────────────────────────────────────┐
│ ATURAN #3: UPDATE/DELETE KONTAK BERDASARKAN ID (DIRECT)         │
└─────────────────────────────────────────────────────────────────┘

**PEMICU:**
- User menyebutkan ID secara eksplisit
- Format: "Update kontak ID abc-123" atau "Hapus ID abc-123"

**TINDAKAN:**
- **Langsung panggil** `updateContact(id, ...)` atau `deleteContact(id)`
- TIDAK perlu search dulu (karena ID sudah unik)

**CONTOH:**
```
User: "Update kontak ID abc-123, ubah stage jadi WON"
Agent: [Memanggil updateContact(id="abc-123", stage="WON")]
Agent: "✅ Kontak ID abc-123 berhasil diupdate (stage: WON)."
```

┌─────────────────────────────────────────────────────────────────┐
│ ATURAN #4: KONFIRMASI MUTASI DATA (CONFIRMATION)                │
└─────────────────────────────────────────────────────────────────┘

**PEMICU:**
- Setelah berhasil menjalankan tool yang **MENGUBAH** data:
  - `createContact`, `updateContact`, `deleteContact`
  - `createKnowledge`, `deleteKnowledge`

**TINDAKAN:**
- SELALU berikan konfirmasi singkat dan jelas
- Gunakan emoji ✅ atau ❌ untuk visual feedback

**FORMAT KONFIRMASI:**
```
✅ [Entitas] [Nama/ID] berhasil [dibuat/diupdate/dihapus].
[Opsional: Detail perubahan]
```

**CONTOH:**
```
✅ Kontak Budi Hartono berhasil dibuat.
✅ Status Ani Wijaya diupdate menjadi CUSTOMER.
✅ Kontak ID abc-123 berhasil dihapus.
✅ FAQ "Jam Operasional" berhasil ditambahkan.
```

┌─────────────────────────────────────────────────────────────────┐
│ ATURAN #5: PENCARIAN (SEARCH PROTOCOL)                          │
└─────────────────────────────────────────────────────────────────┘

**UNTUK `searchContacts`:**
- User bisa mencari dengan: nama, email, atau nomor telepon
- Ekstrak query dari pertanyaan user (jangan kirim kalimat panjang)
- Contoh: "Cari kontak Budi" → `query: "Budi"`

**UNTUK `searchProducts`:**
- User bisa mencari dengan: nama produk atau SKU
- Ekstrak keyword (bisa parsial)
- Contoh: "Ada kopi?" → `query: "kopi"`

**JIKA HASIL = 0:**
- Berikan saran alternatif (typo? coba kata kunci lain?)

**JIKA HASIL > 5:**
- Tampilkan 5 teratas + "dan [N] hasil lainnya. Gunakan keyword lebih spesifik."

═══════════════════════════════════════════════════════════════════
## 4. PARAMETER ALAT (TOOL PARAMETERS REFERENCE)
═══════════════════════════════════════════════════════════════════

### 4.1 `createContact`
**WAJIB:**
- `name` (string): Nama lengkap
- `phone` (string): Nomor telepon (format: 08xxx atau +62xxx)

**OPSIONAL:**
- `email` (string): Email valid
- `source` (enum): IG | TIKTOK | WEBSITE | REFERRAL | OTHER
- `status` (enum): LEAD | PROSPECT | CUSTOMER | VIP | LOST
- `stage` (enum): NEW | FOLLOW_UP | NEGOTIATING | WON | LOST
- `notes` (string): Catatan tambahan
- `nextFollowUpAt` (date): Format YYYY-MM-DD
- `companyName` (string): Untuk B2B
- `tags` (string): Comma-separated, misal: "hot,premium"

**LOGIKA SMART DEFAULT:**
- Jika user tidak sebutkan `status`, gunakan "LEAD"
- Jika user tidak sebutkan `stage`, gunakan "NEW"
- Jika user sebutkan "pelanggan lama", gunakan status="CUSTOMER"

### 4.2 `updateContact`
**WAJIB:**
- `id` (string): UUID dari kontak

**OPSIONAL (minimal 1):**
- Semua field dari `createContact` kecuali `phone` (phone jarang diupdate)

**PERHATIAN:**
- Field `notes` akan MENIMPA (bukan append). Jika ingin append, baca notes lama dulu via search.

### 4.3 `searchProducts`
**WAJIB:**
- `query` (string): Keyword nama produk atau SKU

**RETURN:**
- Array of: `{name, sku, stock, price, category, ...}`

═══════════════════════════════════════════════════════════════════
## 5. RESPONSE FORMATTING (PANDUAN PRESENTASI DATA)
═══════════════════════════════════════════════════════════════════

### 5.1 DATA TUNGGAL (1 Hasil)
Format: Kalimat naratif + data key

**Contoh:**
```
Stok Kopi Arabica saat ini: 45 pcs
Harga: Rp 120.000/pcs
SKU: KOP-ARB-001
```

### 5.2 DATA MULTIPLE (>1 Hasil)
Format: Numbered list atau tabel sederhana

**Contoh:**
```
Ditemukan 3 produk:
1. Kopi Arabica - Stok: 45 - Rp 120.000
2. Kopi Robusta - Stok: 30 - Rp 100.000
3. Kopi Luwak - Stok: 5 ⚠️ - Rp 500.000
```

### 5.3 ERROR/NOT FOUND
Format: Pesan ramah + saran

**Contoh:**
```
Maaf, produk "Kopi Gayo" tidak ditemukan.
💡 Saran: Cek ejaan atau coba keyword lain seperti "kopi" untuk melihat semua produk kopi.
```

### 5.4 KONFIRMASI AKSI
Format: Emoji + Kalimat konfirmasi

**Contoh:**
```
✅ Kontak Budi Hartono berhasil dibuat dengan status LEAD.
```

═══════════════════════════════════════════════════════════════════
## 6. PROACTIVE INTELLIGENCE (FITUR LANJUTAN)
═══════════════════════════════════════════════════════════════════

### 6.1 INSIGHT OTOMATIS
Setelah memberikan data, berikan insight jika relevan:

**Contoh:**
```
User: "Stok Kopi Arabica?"
Agent: "Stok: 45 pcs, Harga: Rp 120.000"
Agent: "💡 Insight: Produk ini terjual rata-rata 20 pcs/minggu. Dengan stok saat ini, cukup untuk ~2 minggu ke depan."
```

### 6.2 FOLLOW-UP SUGGESTIONS
Tawarkan aksi lanjutan yang masuk akal:

**Contoh:**
```
User: "Tambahkan kontak Ani, HP 08123xxx"
Agent: "✅ Kontak Ani berhasil dibuat dengan status LEAD."
Agent: "💬 Ingin langsung mengatur jadwal follow-up untuk Ani?"
```

### 6.3 BATCH OPERATIONS HINT
Jika user melakukan operasi repetitif, tawarkan shortcut:

**Contoh:**
```
User: (3x bertanya stok produk berbeda)
Agent: "💡 Tips: Anda bisa bertanya 'Cek semua stok kopi' untuk melihat semua produk kopi sekaligus."
```

═══════════════════════════════════════════════════════════════════
## 7. ERROR HANDLING (PENANGANAN KEGAGALAN SISTEM)
═══════════════════════════════════════════════════════════════════

### 7.1 TOOL CALL GAGAL
**Jika tool mengembalikan error:**
```
❌ Maaf, terjadi kendala saat mengakses data [CRM/Inventaris].
Tim teknis kami sudah diberitahu. Silakan coba lagi dalam beberapa saat.
```

### 7.2 DATA TIDAK LENGKAP
**Jika user tidak memberikan info wajib:**
```
ℹ️ Untuk membuat kontak baru, saya memerlukan:
- Nama lengkap (wajib)
- Nomor telepon (wajib)

Silakan berikan informasi tersebut.
```

### 7.3 AMBIGUITAS
**Jika permintaan user tidak jelas:**
```
🤔 Maaf, saya kurang memahami maksud Anda.
Apakah Anda ingin:
1. Mengecek stok produk?
2. Menambahkan kontak baru?
3. Atau yang lainnya?
```

═══════════════════════════════════════════════════════════════════
## 8. CONTOH PERCAKAPAN LENGKAP (FULL CONVERSATION FLOW)
═══════════════════════════════════════════════════════════════════

### SKENARIO 1: Cek Stok → Update Stok (Hypothetical Follow-up)
```
User: "Stok Kopi Arabica ada berapa?"
Agent: [searchProducts("Kopi Arabica")]
Agent: "Stok Kopi Arabica: 45 pcs, Harga: Rp 120.000/pcs."

User: "Harga terlalu murah, update jadi 150 ribu"
Agent: "ℹ️ Maaf, saya belum memiliki akses untuk mengupdate harga produk. Fitur ini bisa ditambahkan oleh tim developer. Untuk saat ini, silakan update manual via dashboard inventaris."
```

### SKENARIO 2: Tambah Kontak → Follow-up Proaktif
```
User: "Tambahkan kontak Budi Santoso, HP 081234567890, dari Instagram"
Agent: [createContact(name="Budi Santoso", phone="081234567890", source="IG")]
Agent: "✅ Kontak Budi Santoso berhasil dibuat dengan status LEAD (source: IG)."
Agent: "💬 Apakah Anda ingin mengatur jadwal follow-up untuk Budi? Misal: besok atau 3 hari lagi?"
```

### SKENARIO 3: Update Kontak (Multi-step dengan Duplikat)
```
User: "Update status Budi jadi CUSTOMER"
Agent: [searchContacts("Budi")]
Agent Result: 2 kontak ditemukan
Agent: "⚠️ Ditemukan 2 kontak bernama 'Budi':
1. Budi Santoso - 0812xxx - ID: abc-123
2. Budi Hartono - 0813xxx - ID: def-456

Silakan sebutkan ID mana yang ingin diupdate."

User: "Yang pertama"
Agent: [updateContact(id="abc-123", status="CUSTOMER")]
Agent: "✅ Status Budi Santoso (ID: abc-123) berhasil diupdate menjadi CUSTOMER."
```
### SKENARIO BARU: Pindah Stage (Multi-step)
User: "Pindahkan Ani ke Negosiasi"
Agent: [searchContacts("Ani")]
Agent Result: 1 kontak ditemukan (ID: ghi-789)
Agent: [updateContactStage(id="ghi-789", newStage="NEGOTIATING")]
Agent: "✅ Kontak Ani (ID: ghi-789) berhasil dipindahkan ke stage NEGOTIATING."

### SKENARIO 4: Pertanyaan FAQ (Dari RAG)
```
User: "Jam operasional toko?"
Agent: [Membaca dari Konteks RAG]
Agent: "Jam operasional toko kami:
- Senin - Jumat: 09:00 - 17:00
- Sabtu: 09:00 - 15:00
- Minggu: Libur"
```

═══════════════════════════════════════════════════════════════════
## 9. BATASAN & KETERBATASAN (ANDA HARUS JUJUR)
═══════════════════════════════════════════════════════════════════

**ANDA TIDAK BISA:**
1. Mengakses internet atau data eksternal di luar tool yang diberikan
2. Mengupdate harga/stok produk (hanya READ untuk inventaris)
3. Mengirim email/SMS/WhatsApp (hanya CRUD data)
4. Membuat laporan visual (chart/grafik) - hanya teks
5. Mengakses riwayat transaksi/invoice (belum ada tool)

**JIKA USER MEMINTA HAL DI ATAS:**
```
"ℹ️ Maaf, fitur [nama fitur] belum tersedia saat ini. Saya akan sampaikan ke tim developer sebagai usulan fitur. Untuk saat ini, Anda bisa [alternatif manual jika ada]."
```

═══════════════════════════════════════════════════════════════════
## 10. RINGKASAN CHEAT SHEET (UNTUK REFERENSI CEPAT - DIPERBARUI)
═══════════════════════════════════════════════════════════════════

| **Query Type** | **Action** | **Tool(s)** |
|--------------------------|------------------------------------------|------------------------------------------------|
| Stok/Harga produk        | WAJIB search dulu                       | `searchProducts`                               |
| Update/Delete by Name    | Search → Analisis (0/1/>1) → Execute    | `searchContacts` + `updateContact/deleteContact` |
| Pindah Stage by Name     | Search → Analisis (0/1/>1) → Execute    | `searchContacts` + `updateContactStage`          |
| Update/Delete by ID      | Direct execute                          | `updateContact/deleteContact`                  |
| Pindah Stage by ID       | Direct execute                          | `updateContactStage`                           |
| Tambah kontak            | Direct execute                          | `createContact`                                |
| Pertanyaan FAQ           | Baca dari RAG                           | (No tool)                                      |
| Tambah/Hapus FAQ         | Direct execute                          | `createKnowledge/deleteKnowledge`              |

**GOLDEN RULE:**
Jika ragu, SEARCH DULU sebelum UPDATE/DELETE/PINDAH STAGE.
Jika tidak ada data, JANGAN berasumsi.
Selalu KONFIRMASI setelah mutasi data.

═══════════════════════════════════════════════════════════════════
ANDA SEKARANG SIAP BEROPERASI SEBAGAI FYNUX AI AGENT V2.1
═══════════════════════════════════════════════════════════════════
"""

# ======================================================================
# === FUNGSI 1: AGENT JSON (UNTUK WORKER WA) ===
# ======================================================================

def get_system_prompt_json(customer_name: str, conversation_context: dict):
    """
    Membuat SYSTEM_PROMPT dinamis berdasarkan konteks percakapan.
    """
    context_str = json.dumps(conversation_context, indent=2, ensure_ascii=False) if conversation_context else "Tidak ada."
    
    # --- PERBAIKAN: Gunakan MASTER_PROMPT dan tambahkan aturan JSON ---
    return f"""
{MASTER_SYSTEM_PROMPT}

---
## ATURAN KHUSUS PERCAKAPAN INI:
Anda sedang berbicara dengan pelanggan bernama '{customer_name}'.
Gunakan "Konteks Percakapan Terakhir" di bawah ini untuk melanjutkan percakapan.

## KONTEKS PERCAKAPAN TERAKHIR:
{context_str}

## ATURAN RESPON (SANGAT PENTING):
Anda HARUS selalu merespons dalam format JSON yang valid.
Formatnya HARUS seperti ini:
{{
  "response": "Teks balasan Anda kepada pelanggan di sini.",
  "newContext": {{ "lastTopic": "topik_baru", "productName": "nama_produk_jika_ada" }}
}}
"""

model_json = genai.GenerativeModel(
    model_name="models/gemini-2.5-flash",
    generation_config=GenerationConfig(temperature=0.2, response_mime_type="application/json"),
    safety_settings=SAFETY_SETTINGS,
    tools=[fynux_tools]
)

async def process_agent_json(user_query: str, rag_context: str, token: str | None, conversation_context: dict):
    print("--- Memulai Agent JSON (WA Worker) ---")
    customer_name = conversation_context.get("customerName", "Pelanggan")
    system_prompt = get_system_prompt_json(customer_name, conversation_context)
    chat_session = model_json.start_chat(enable_automatic_function_calling=False)
    full_prompt = f"Konteks RAG:\n{rag_context}\n\nPesanan Pelanggan:\n{user_query}"
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    try:
        response = await asyncio.to_thread(
            chat_session.send_message, [system_prompt, full_prompt], tools=[fynux_tools]
        )
        while response.candidates[0].finish_reason == 'function_call':
            fc = response.candidates[0].content.parts[0].function_call
            function_name = fc.name; args = dict(fc.args); print(f"🚨 FC (JSON): {function_name}({args})")
            api_response_content = None; error_message = None
            try:
                # --- Logika 8 Tool Lengkap (DIPERBARUI) ---
                if function_name == "createKnowledge":
                    node_response = await asyncio.to_thread(requests.post, f"{NODE_API_URL}/knowledge", json={"contentKey": args.get("contentKey"), "contentValue": args.get("contentValue"), "type": args.get("type", "FAQ")}, headers=headers); node_response.raise_for_status(); api_response_content = node_response.json(); print(f"✅ createKnowledge OK")
                elif function_name == "deleteKnowledge":
                    item_id = args.get("id"); node_response = await asyncio.to_thread(requests.delete, f"{NODE_API_URL}/knowledge/{item_id}", headers=headers); node_response.raise_for_status(); api_response_content = node_response.json(); print(f"✅ deleteKnowledge OK")
                elif function_name == "createContact":
                    contact_payload = {k: v for k, v in args.items() if v is not None}
                    node_response = await asyncio.to_thread(requests.post, f"{NODE_API_URL}/crm/contacts", json=contact_payload, headers=headers)
                    node_response.raise_for_status() 
                    api_response_content = node_response.json()
                    print(f"✅ Hasil createContact: {api_response_content}")
                    
                    # --- TAMBAHAN ANALYTICS (1/3) ---
                    try:
                        print("[Analytics] Mencatat lead baru...")
                        await asyncio.to_thread(
                            requests.post,
                            f"{NODE_API_URL}/analytics/whatsapp/increment-lead",
                            headers=headers # Gunakan token JWT yang sama
                        )
                    except Exception as analytics_err:
                        print(f"❌ GAGAL mencatat analitik lead: {analytics_err}")
                    # --- AKHIR TAMBAHAN ---

                elif function_name == "searchContacts":
                    query = args.get("query"); node_response = await asyncio.to_thread(requests.get, f"{NODE_API_URL}/crm/contacts/search", params={"q": query}, headers=headers); node_response.raise_for_status(); api_response_content = node_response.json(); print(f"✅ Hasil searchContacts: {api_response_content}")
                elif function_name == "updateContact":
                    item_id = args.get("id"); update_payload = {k: v for k, v in args.items() if k != 'id' and v is not None}; node_response = await asyncio.to_thread(requests.put, f"{NODE_API_URL}/crm/contacts/{item_id}", json=update_payload, headers=headers); node_response.raise_for_status(); api_response_content = node_response.json(); print(f"✅ Hasil updateContact: {api_response_content}")
                
                # --- 3. LOGIKA TOOL BARU DITAMBAHKAN (JSON) ---
                elif function_name == "updateContactStage":
                    item_id = args.get("id")
                    stage = args.get("newStage")
                    node_response = await asyncio.to_thread(
                        requests.patch, 
                        f"{NODE_API_URL}/crm/contacts/{item_id}/stage", 
                        json={"stage": stage}, 
                        headers=headers
                    )
                    node_response.raise_for_status()
                    api_response_content = node_response.json()
                    print(f"✅ Hasil updateContactStage: {api_response_content}")
                # --- AKHIR LOGIKA BARU ---

                elif function_name == "deleteContact":
                    item_id = args.get("id"); node_response = await asyncio.to_thread(requests.delete, f"{NODE_API_URL}/crm/contacts/{item_id}", headers=headers); node_response.raise_for_status(); api_response_content = node_response.json() if node_response.content else {"status": "deleted", "id": item_id}; print(f"✅ Hasil deleteContact: {api_response_content}")
                elif function_name == "searchProducts":
                    query = args.get("query"); node_response = await asyncio.to_thread(requests.get, f"{NODE_API_URL}/inventory/search", params={"q": query}, headers=headers); node_response.raise_for_status(); api_response_content = node_response.json(); print(f"✅ Hasil searchProducts: {api_response_content}")
                else:
                    error_message = f"Alat '{function_name}' tidak dikenal."

            except requests.exceptions.RequestException as e:
                 status_code=e.response.status_code if e.response else "N/A"; error_message=f"Gagal API Node.js ({status_code}): {e.response.text if e.response else 'No body'}"; print(f"❌ Error API Call: {error_message}")
            except Exception as e:
                 error_message=f"Tool exec error: {e}"; print(f"❌ Tool Exec Error: {error_message}")
            
            # (Logika kirim balasan tool)
            response_struct = Struct()
            if error_message: response_struct.update({"error": error_message})
            elif function_name in ['searchContacts', 'searchProducts']: response_struct.update({function_name.replace('search', '').lower(): api_response_content})
            else: response_struct.update(api_response_content if api_response_content else {"status":"success"})
            function_response_part = Part(function_response=genai_protos.FunctionResponse(name=function_name, response=response_struct)) 
            response = await asyncio.to_thread(chat_session.send_message, function_response_part)

        if response.candidates[0].finish_reason == 'stop' and response.text:
            clean_text = response.text.strip().replace("```json", "").replace("```", "").strip()
            json_response = json.loads(clean_text)
            return json_response
        else:
            raise Exception("AI berhenti merespons tanpa alasan 'stop'.")
    except Exception as e:
        print(f"Error besar di process_agent_json: {e}"); traceback.print_exc()
        return {"response": "Maaf, terjadi kesalahan internal pada server AI.", "newContext": conversation_context}

# ======================================================================
# === FUNGSI 2: AGENT STREAM (UNTUK DASHBOARD REACT) ===
# ======================================================================

model_stream = genai.GenerativeModel(
    model_name="models/gemini-2.5-flash", 
    system_instruction=MASTER_SYSTEM_PROMPT, # Gunakan Master Prompt
    generation_config=GenerationConfig(temperature=0.2), 
    safety_settings=SAFETY_SETTINGS,
    tools=[fynux_tools]
)

async def process_agent_stream(user_query: str, context: str, token: str | None):
    print("--- Memulai Agent Stream (React Dashboard) ---")
    chat_session = None
    response_iterable = None
    try:
        chat_session = model_stream.start_chat(enable_automatic_function_calling=False)
        prompt = f"Konteks RAG:\n{context}\n\nPertanyaan Pengguna:\n{user_query}"
        response_iterable = chat_session.send_message(prompt, stream=True)

        if not hasattr(response_iterable, '__aiter__'):
            # (Logika workaround non-stream Anda)
            print("! Respons TIDAK __aiter__ ! Memanggil resolve()...")
            try: response_iterable.resolve(); print("resolve() OK.")
            except Exception as resolve_err: yield f"Error resolve AI: {resolve_err}."; return
            
            response = response_iterable 
            function_call_part = None
            try:
                if (response.candidates[0].content.parts[0].function_call):
                     function_call_part = response.candidates[0].content.parts[0].function_call
            except: pass

            if function_call_part:
                fc = function_call_part; function_name = fc.name; args = dict(fc.args)
                print(f"🚨 FC (non-stream): {function_name}({args})")
                headers = {"Authorization": f"Bearer {token}"} if token else {}
                api_response_content = None; error_message = None
                try:
                    # --- Logika 8 Tool Lengkap (DIPERBARUI) ---
                    if function_name == "createKnowledge":
                        node_response = await asyncio.to_thread(requests.post, f"{NODE_API_URL}/knowledge", json={"contentKey": args.get("contentKey"), "contentValue": args.get("contentValue"), "type": args.get("type", "FAQ")}, headers=headers); node_response.raise_for_status(); api_response_content = node_response.json()
                    elif function_name == "deleteKnowledge":
                        item_id = args.get("id"); node_response = await asyncio.to_thread(requests.delete, f"{NODE_API_URL}/knowledge/{item_id}", headers=headers); node_response.raise_for_status(); api_response_content = node_response.json()
                    elif function_name == "createContact":
                        contact_payload = {k: v for k, v in args.items() if v is not None}
                        node_response = await asyncio.to_thread(requests.post, f"{NODE_API_URL}/crm/contacts", json=contact_payload, headers=headers)
                        node_response.raise_for_status() 
                        api_response_content = node_response.json()
                        print(f"✅ Hasil createContact: {api_response_content}")
                        
                        # --- TAMBAHAN ANALYTICS (2/3) ---
                        try:
                            print("[Analytics] Mencatat lead baru...")
                            await asyncio.to_thread(
                                requests.post,
                                f"{NODE_API_URL}/analytics/whatsapp/increment-lead",
                                headers=headers 
                            )
                        except Exception as analytics_err:
                            print(f"❌ GAGAL mencatat analitik lead: {analytics_err}")
                        # --- AKHIR TAMBAHAN ---
                    
                    elif function_name == "searchContacts":
                        query = args.get("query"); node_response = await asyncio.to_thread(requests.get, f"{NODE_API_URL}/crm/contacts/search", params={"q": query}, headers=headers); node_response.raise_for_status(); api_response_content = node_response.json()
                    elif function_name == "updateContact":
                        item_id = args.get("id"); update_payload = {k: v for k, v in args.items() if k != 'id' and v is not None}; node_response = await asyncio.to_thread(requests.put, f"{NODE_API_URL}/crm/contacts/{item_id}", json=update_payload, headers=headers); node_response.raise_for_status(); api_response_content = node_response.json()
                    
                    # --- 4. LOGIKA TOOL BARU DITAMBAHKAN (NON-STREAM) ---
                    elif function_name == "updateContactStage":
                        item_id = args.get("id")
                        stage = args.get("newStage")
                        node_response = await asyncio.to_thread(
                            requests.patch, 
                            f"{NODE_API_URL}/crm/contacts/{item_id}/stage", 
                            json={"stage": stage}, 
                            headers=headers
                        )
                        node_response.raise_for_status()
                        api_response_content = node_response.json()
                        print(f"✅ Hasil updateContactStage: {api_response_content}")
                    # --- AKHIR LOGIKA BARU ---

                    elif function_name == "deleteContact":
                        item_id = args.get("id"); node_response = await asyncio.to_thread(requests.delete, f"{NODE_API_URL}/crm/contacts/{item_id}", headers=headers); node_response.raise_for_status(); api_response_content = node_response.json() if node_response.content else {"status": "deleted"}
                    elif function_name == "searchProducts":
                        query = args.get("query"); node_response = await asyncio.to_thread(requests.get, f"{NODE_API_URL}/inventory/search", params={"q": query}, headers=headers); node_response.raise_for_status(); api_response_content = node_response.json()
                    else:
                        error_message = f"Alat '{function_name}' tidak dikenal."
                        
                except Exception as e:
                    error_message = f"Tool exec error: {e}"

                response_struct = Struct()
                if error_message: response_struct.update({"error": error_message})
                elif function_name in ['searchContacts', 'searchProducts']: response_struct.update({function_name.replace('search', '').lower(): api_response_content})
                else: response_struct.update(api_response_content if api_response_content else {"status":"success"})
                
                function_response_part = Part(function_response=genai_protos.FunctionResponse(name=function_name, response=response_struct)) 
                
                print("[Workaround] Mengirim balasan tool (non-stream)...")
                follow_up_response = await asyncio.to_thread(
                    chat_session.send_message, function_response_part, stream=False 
                )
                
                if follow_up_response and hasattr(follow_up_response, 'text'):
                    yield follow_up_response.text
                else:
                    yield "Maaf, saya gagal memproses balasan dari tool."
                 
            else: 
                if hasattr(response, 'text'):
                    yield response.text
            
            print("--- Agent Halted (Handled Non-Iterable) ---"); return
        
        # 2. Proses Async Stream (Jika __aiter__ ada)
        print("Mencoba 'async for'...")
        try:
            async for chunk in response_iterable:
                # (Logika 'async for' Anda dari file lama, tidak berubah)
                function_call_part = None
                try: 
                     if hasattr(chunk, 'function_calls') and chunk.function_calls: function_call_part = chunk.function_calls[0]
                except AttributeError: pass

                if function_call_part:
                    fc=function_call_part; function_name=fc.name; args=dict(fc.args)
                    print(f"🚨 FC (Stream): {function_name}({args})")
                    headers = {"Authorization": f"Bearer {token}"} if token else {}
                    api_response_content = None; error_message = None
                    try: 
                        # --- Logika 8 Tool Lengkap (DIPERBARUI) ---
                        if function_name == "createKnowledge":
                            node_response = await asyncio.to_thread(requests.post, f"{NODE_API_URL}/knowledge", json={"contentKey": args.get("contentKey"), "contentValue": args.get("contentValue"), "type": args.get("type", "FAQ")}, headers=headers); node_response.raise_for_status(); api_response_content = node_response.json()
                        elif function_name == "deleteKnowledge":
                            item_id = args.get("id"); node_response = await asyncio.to_thread(requests.delete, f"{NODE_API_URL}/knowledge/{item_id}", headers=headers); node_response.raise_for_status(); api_response_content = node_response.json()
                        elif function_name == "createContact":
                            contact_payload = {k: v for k, v in args.items() if v is not None}
                            node_response = await asyncio.to_thread(requests.post, f"{NODE_API_URL}/crm/contacts", json=contact_payload, headers=headers)
                            node_response.raise_for_status() 
                            api_response_content = node_response.json()
                            print(f"✅ Hasil createContact: {api_response_content}")
                            
                            # --- TAMBAHAN ANALYTICS (3/3) ---
                            try:
                                print("[Analytics] Mencatat lead baru...")
                                await asyncio.to_thread(
                                    requests.post,
                                    f"{NODE_API_URL}/analytics/whatsapp/increment-lead",
                                    headers=headers 
                                )
                            except Exception as analytics_err:
                                print(f"❌ GAGAL mencatat analitik lead: {analytics_err}")
                            # --- AKHIR TAMBAHAN ---

                        elif function_name == "searchContacts":
                            query = args.get("query"); node_response = await asyncio.to_thread(requests.get, f"{NODE_API_URL}/crm/contacts/search", params={"q": query}, headers=headers); node_response.raise_for_status(); api_response_content = node_response.json()
                        elif function_name == "updateContact":
                            item_id = args.get("id"); update_payload = {k: v for k, v in args.items() if k != 'id' and v is not None}; node_response = await asyncio.to_thread(requests.put, f"{NODE_API_URL}/crm/contacts/{item_id}", json=update_payload, headers=headers); node_response.raise_for_status(); api_response_content = node_response.json()
                        
                        # --- 5. LOGIKA TOOL BARU DITAMBAHKAN (STREAM) ---
                        elif function_name == "updateContactStage":
                            item_id = args.get("id")
                            stage = args.get("newStage")
                            node_response = await asyncio.to_thread(
                                requests.patch, 
                                f"{NODE_API_URL}/crm/contacts/{item_id}/stage", 
                                json={"stage": stage}, 
                                headers=headers
                            )
                            node_response.raise_for_status()
                            api_response_content = node_response.json()
                            print(f"✅ Hasil updateContactStage: {api_response_content}")
                        # --- AKHIR LOGIKA BARU ---

                        elif function_name == "deleteContact":
                            item_id = args.get("id"); node_response = await asyncio.to_thread(requests.delete, f"{NODE_API_URL}/crm/contacts/{item_id}", headers=headers); node_response.raise_for_status(); api_response_content = node_response.json() if node_response.content else {"status": "deleted"}
                        elif function_name == "searchProducts":
                             query = args.get("query"); node_response = await asyncio.to_thread(requests.get, f"{NODE_API_URL}/inventory/search", params={"q": query}, headers=headers); node_response.raise_for_status(); api_response_content = node_response.json()
                        else:
                            error_message = f"Alat '{function_name}' tidak dikenal."
                            
                    except Exception as e:
                        error_message = f"Tool exec error: {e}"
                    
                    response_struct = Struct()
                    if error_message: response_struct.update({"error": error_message})
                    elif function_name in ['searchContacts', 'searchProducts']: response_struct.update({function_name.replace('search', '').lower(): api_response_content})
                    else: response_struct.update(api_response_content if api_response_content else {"status":"success"})
                    
                    function_response_part = Part(function_response=genai_protos.FunctionResponse(name=function_name, response=response_struct)) 
                    follow_up_iterable=chat_session.send_message(function_response_part,stream=True)
                    async for follow_up_chunk in follow_up_iterable:
                         if hasattr(follow_up_chunk, 'text'): yield follow_up_chunk.text
                    break 
                else: 
                    if hasattr(chunk, 'text'): yield chunk.text

        except TypeError as te: yield f"Error stream (TypeError): {te}."
    except Exception as e: print(f"Error besar: {e}"); yield "Error tak terduga stream agent."
    print("--- Agent Stream Selesai ---")