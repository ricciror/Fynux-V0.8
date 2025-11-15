import React, { useState } from 'react';
import apiClient from '../api/apiClient'; // <-- Impor klien API kita
import './KnowledgeBase.css'; // <-- File CSS tetap sama
import axios from 'axios'; // <-- Impor axios untuk pengecekan error

// Kita buat "interface" untuk mendefinisikan bentuk state feedback
interface FeedbackState {
  message: string;
  type: 'success' | 'error' | ''; // Hanya boleh diisi string ini
}

function KnowledgeBase(): React.ReactElement {
  // Memberi tipe pada state kita
  const [docId, setDocId] = useState<string>('');
  const [docText, setDocText] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<FeedbackState>({ message: '', type: '' });

  // Memberi tipe pada event form
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); // Mencegah form refresh halaman
    
    if (!docId || !docText) {
      setFeedback({ message: 'ID Dokumen dan Teks Konten tidak boleh kosong.', type: 'error' });
      return;
    }

    setIsLoading(true);
    setFeedback({ message: '', type: '' });

    try {
      const response = await apiClient.post('/knowledge/ingest', {
        id: docId,
        text: docText,
      });

      // Sukses!
      setFeedback({ message: response.data.message, type: 'success' });
      setDocId('');
      setDocText('');

    } catch (error) {
      // Gagal! Kita gunakan "axios.isAxiosError" untuk penanganan error
      let errorMessage = 'Terjadi kesalahan server.';
      if (axios.isAxiosError(error)) {
        errorMessage = error.response?.data?.message || 'Terjadi kesalahan saat menghubungi server.';
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      setFeedback({ message: errorMessage, type: 'error' });
      
    } finally {
      setIsLoading(false);
    }
  };

  // JSX di bawah ini SAMA PERSIS dengan sebelumnya
  return (
    <div className="kb-container">
      <div className="kb-header">
        <h1>Knowledge Base</h1>
        <p>Tambahkan pengetahuan baru untuk "diajarkan" kepada AI FYNUX.</p>
      </div>

      <form className="kb-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="docId">ID Dokumen (Slug)</label>
          <input
            type="text"
            id="docId"
            value={docId}
            onChange={(e) => setDocId(e.target.value)}
            placeholder="cth: harga-pro-plan-2025"
          />
          <small>Gunakan format unik tanpa spasi (cth: 'nama-data-unik').</small>
        </div>

        <div className="form-group">
          <label htmlFor="docText">Teks Konten (Pengetahuan)</label>
          <textarea
            id="docText"
            rows="10"
            value={docText}
            onChange={(e) => setDocText(e.target.value)}
            placeholder="cth: Harga Pro Plan FYNUX adalah Rp 500.000 per bulan..."
          />
        </div>

        <div className="form-actions">
          <button type="submit" className="submit-button" disabled={isLoading}>
            {isLoading ? 'Menyimpan...' : 'Ajarkan ke AI'}
          </button>
        </div>
      </form>
      
      {feedback.message && (
        <div className={`feedback-message ${feedback.type}`}>
          {feedback.message}
        </div>
      )}
    </div>
  );
}

export default KnowledgeBase;