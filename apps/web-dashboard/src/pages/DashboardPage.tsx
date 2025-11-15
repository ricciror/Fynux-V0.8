import { useEffect, useState, FormEvent } from 'react';
import apiClient from '../api/apiClient'; // <-- Gunakan apiClient
import './DashboardPage.css'; // <-- Kita akan buat file CSS terpisah

// Tipe data untuk item di Knowledge Base
interface KnowledgeItem {
  id: number; // Tipe ID di frontend/DB adalah number
  contentKey: string;
  contentValue: string;
  type: string;
}

// Tipe untuk data form baru
type KnowledgeType = 'FAQ' | 'SOP' | 'INFO';

export function DashboardPage() {
  // State untuk data
  const [knowledge, setKnowledge] = useState<KnowledgeItem[]>([]);

  // State untuk form
  const [key, setKey] = useState('');
  const [value, setValue] = useState('');
  // --- BARU: Tambahkan state untuk Tipe ---
  const [type, setType] = useState<KnowledgeType>('FAQ'); // Default 'FAQ'

  // State untuk loading/error
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Fungsi untuk mengambil data knowledge
  const fetchData = async () => {
    setLoading(true);
    setError(''); // Reset error
    try {
      const knowledgeResponse = await apiClient.get('/knowledge');
      setKnowledge(knowledgeResponse.data);
    } catch (err) {
      console.error("Error fetching knowledge:", err); 
      setError('Gagal mengambil data knowledge (MySQL).');
    } finally {
      setLoading(false);
    }
  };

  // Jalankan fetchData() saat halaman ini dibuka
  useEffect(() => {
    fetchData();
  }, []); 

  // Fungsi untuk MENAMBAH data
  const handleAddItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!key || !value) return;

    try {
      // --- MODIFIKASI: Kirim 'type' dari state ---
      await apiClient.post('/knowledge', {
        contentKey: key,
        contentValue: value,
        type: type, // Gunakan 'type' dari state
      });
      
      setKey('');
      setValue('');
      setType('FAQ'); // Reset form
      fetchData(); // Ambil ulang data
    } catch (err: any) { // Tangkap error
      console.error("Error adding knowledge:", err);
      // Tampilkan error dari backend (jika sync gagal)
      const errorMsg = err.response?.data?.message || 'Gagal menambah data';
      alert(`Error: ${errorMsg}`);
    }
  };

  // Fungsi untuk MENGHAPUS data
  const handleDeleteItem = async (id: number) => {
    if (!window.confirm('Anda yakin ingin menghapus data ini?')) {
      return;
    }

    try {
      await apiClient.delete(`/knowledge/${id}`);
      fetchData(); // Ambil ulang data
    } catch (err: any) { // Tangkap error
      console.error("Error deleting knowledge:", err);
      const errorMsg = err.response?.data?.message || 'Gagal menghapus data';
      alert(`Error: ${errorMsg}`);
    }
  };

  return (
    <> 
      <h1>Data Knowledge Base (Sinkronisasi Otomatis)</h1>
      <div className="db-page-container">
        {error && <div style={{ color: 'red', marginBottom: '15px' }}>Error: {error}</div>}

        {/* Bagian 1: Form untuk menambah data */}
        <section className="db-card">
          <h2>Tambah Data Pengetahuan Baru</h2>
          <p>Data yang ditambahkan di sini akan otomatis disinkronkan ke AI.</p>

          <form onSubmit={handleAddItem} className="db-form">
            <div className="db-form-group">
              <label>Pertanyaan / Key:</label>
              <input
                type="text"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="Contoh: Jam Buka"
              />
            </div>
            <div className="db-form-group">
              <label>Jawaban / Value:</label>
              <textarea
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="Contoh: 09:00 - 17:00"
                rows={4}
              />
            </div>

            {/* --- BARU: Input Select untuk Tipe --- */}
            <div className="db-form-group">
              <label>Tipe Data:</label>
              <select value={type} onChange={(e) => setType(e.target.value as KnowledgeType)}>
                <option value="FAQ">FAQ (Tanya Jawab)</option>
                <option value="INFO">INFO (Info Umum)</option>
                <option value="SOP">SOP (Standar Operasi)</option>
              </select>
            </div>
            {/* ---------------------------------- */}

            <button type="submit" className="db-button-add">Tambah & Sinkronkan ke AI</button>
          </form>
        </section>

        {/* Bagian 2: List data yang sudah ada */}
        <section className="db-card">
          <h2>Data Knowledge Anda Saat Ini (dari MySQL)</h2>
          {loading && <p>Memuat data...</p>}

          {!loading && knowledge.length === 0 && !error ? (
            <p>Belum ada data. Silakan tambahkan data baru di atas.</p>
          ) : !loading && !error ? ( 
            <table className="db-table">
              <thead>
                <tr>
                  <th>Tipe</th>
                  <th>Pertanyaan (Key)</th>
                  <th>Jawaban (Value)</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {knowledge.map((item) => (
                  <tr key={item.id}>
                    <td><span className={`db-type-badge type-${item.type.toLowerCase()}`}>{item.type}</span></td>
                    <td>{item.contentKey}</td>
                    <td>{item.contentValue}</td>
                    <td>
                      <button
                        className="db-button-delete"
                        onClick={() => handleDeleteItem(item.id)}
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null } 
        </section>
      </div>
    </>
  );
}