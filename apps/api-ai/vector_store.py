import chromadb
# ... (impor Anda yang lain biarkan saja) ...

# =======================================================
# === AMBANG BATAS KEMIRIPAN (THRESHOLD) BARU ===
# =RELATIVITAS JARAK (DISTANCE): 0 = Identik, 2 = Berbeda Jauh
# Kita akan buang apa pun yang jaraknya di atas 0.7 (di bawah ~30% mirip)
# Sesuaikan angka ini jika AI Anda terlalu ketat/longgar
DISTANCE_THRESHOLD = 0.7 
# =======================================================

client = chromadb.PersistentClient(path="./chroma_db")

collection = client.get_or_create_collection(
    name="fynux_knowledge",
    metadata={"hnsw:space": "cosine"} # 'cosine' distance
)

def add_document(doc_id: str, document: str):
    # ... (Fungsi ini tidak berubah) ...
    try:
        collection.add(documents=[document], ids=[doc_id])
        print(f"Berhasil menambahkan dokumen: {doc_id}")
        return True
    except Exception as e:
        print(f"Error saat menambahkan dokumen: {e}")
        return False

# ===============================================
# === MODIFIKASI FUNGSI GET RELEVAN (OPSI 2.1) ===
# ===============================================
def get_relevant_documents(query: str, n_results: int = 2):
    """
    Fungsi ini sekarang mengembalikan DOKUMEN YANG SUDAH DIFILTER
    berdasarkan threshold.
    """
    try:
        # 1. Ambil hasil, termasuk 'distances' (jarak/skor)
        results = collection.query(
            query_texts=[query],
            n_results=n_results,
            include=["documents", "distances"] # <-- Minta distances
        )

        documents = results['documents'][0]
        distances = results['distances'][0]
        
        filtered_docs = []
        
        print(f"--- RAG DEBUG ---")
        print(f"Query: '{query}'")

        # 2. Filter hasilnya
        for i, doc in enumerate(documents):
            dist = distances[i]
            # 'cosine distance': 0.0 adalah paling mirip.
            if dist <= DISTANCE_THRESHOLD:
                print(f"-> Ditemukan: (Jarak: {dist:.4f}) {doc[:50]}...") # Log doc yang lolos
                filtered_docs.append(doc)
            else:
                # Dokumen ini tidak cukup relevan, kita buang
                print(f"-> DIBUANG: (Jarak: {dist:.4f}) {doc[:50]}...") # Log doc yang dibuang
        
        print(f"--- AKHIR DEBUG ---")

        # 3. Kembalikan HANYA dokumen yang lolos filter
        return filtered_docs

    except Exception as e:
        print(f"Error saat query dokumen: {e}")
        return []

def delete_document(doc_id: str):
    # ... (Fungsi ini tidak berubah) ...
    try:
        collection.delete(ids=[doc_id])
        print(f"Berhasil menghapus dokumen: {doc_id}")
        return True
    except Exception as e:
        print(f"Error saat menghapus dokumen: {e}")
        return False