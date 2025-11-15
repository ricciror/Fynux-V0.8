// File: apps/web-dashboard/src/pages/WhatsAppSetupPage.tsx
import React, { useState, useEffect, FormEvent } from 'react';
import apiClient from '../api/apiClient';
// Kita gunakan CSS dari CRM & Form agar konsisten
import './CrmPage.css';
import '../components/ContactForm.css';

export const WhatsAppSetupPage: React.FC = () => {
  // State untuk data yang sedang dikonfigurasi
  const [currentConfigId, setCurrentConfigId] = useState<string | null>(null);
  
  // State untuk form
  const [phoneNumberId, setPhoneNumberId] = useState('');
  const [token, setToken] = useState('');
  
  // State untuk UI
  const [loading, setLoading] = useState(true); // Loading saat cek data awal
  const [submitting, setSubmitting] = useState(false); // Loading saat submit
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Efek untuk mengambil konfigurasi yang sudah ada saat halaman dimuat
  useEffect(() => {
    const fetchConfig = async () => {
      setLoading(true);
      try {
        const response = await apiClient.get('/agent-config');
        if (response.data && response.data.whatsappPhoneNumberId) {
          // Jika sudah ada, tampilkan ID yang terkonfigurasi
          setCurrentConfigId(response.data.whatsappPhoneNumberId);
          // Isi field form dengan ID yang ada
          setPhoneNumberId(response.data.whatsappPhoneNumberId);
        }
      } catch (err: any) {
        if (err.response?.status === 404) {
          // Ini normal, berarti belum ada konfigurasi
          console.log("Belum ada konfigurasi agen.");
        } else {
          setError("Gagal mengambil konfigurasi yang ada.");
        }
      } finally {
        setLoading(false);
      }
    };
    fetchConfig();
  }, []);

  // Handler untuk submit form
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    if (!phoneNumberId || !token) {
      setError("ID Nomor Telepon dan Token WA wajib diisi.");
      setSubmitting(false);
      return;
    }

    try {
      const response = await apiClient.post('/agent-config', {
        whatsappPhoneNumberId: phoneNumberId,
        whatsappToken: token,
      });

      setSuccess(response.data.message || 'Konfigurasi berhasil disimpan!');
      // Perbarui ID yang ditampilkan
      setCurrentConfigId(response.data.whatsappPhoneNumberId);
      // Kosongkan field token demi keamanan
      setToken(''); 

    } catch (err: any) {
      setError(err.response?.data?.message || 'Gagal menyimpan konfigurasi.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="crm-loading">Memuat konfigurasi...</div>;
  }

  return (
    <div className="crm-page-container">
      <div className="crm-header">
        <h1>Koneksi WhatsApp Agent</h1>
      </div>
      
      <form className="contact-form" onSubmit={handleSubmit}>
        <h2>Atur Kredensial Meta WhatsApp</h2>
        <p style={{ marginTop: '-10px', color: '#555' }}>
          Masukkan kredensial dari dashboard Meta Business Anda.
        </p>

        {currentConfigId && (
          <div style={{ padding: '10px', backgroundColor: '#e6fffa', border: '1px solid #38b2ac', borderRadius: '5px', marginBottom: '15px' }}>
            <strong>Status:</strong> Terkonfigurasi <br />
            <strong>ID Nomor WA Saat Ini:</strong> {currentConfigId}
          </div>
        )}

        {/* Tampilkan pesan Error atau Sukses */}
        {error && <div className="form-error">{error}</div>}
        {success && <div style={{ padding: '10px', backgroundColor: '#e6fffa', color: '#2f855a', borderRadius: '5px', marginBottom: '15px' }}>{success}</div>}

        <div className="form-group">
          <label htmlFor="phoneNumberId">WhatsApp Phone Number ID*</label>
          <input
            type="text"
            id="phoneNumberId"
            value={phoneNumberId}
            onChange={(e) => setPhoneNumberId(e.target.value)}
            placeholder="Contoh: 1001234567890"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="token">WhatsApp Permanent Token (WABA)*</label>
          <input
            type="password"
            id="token"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Token rahasia Anda akan dienkripsi"
            required
          />
        </div>
        
        <div className="form-actions">
          <button type="submit" className="save-button" disabled={submitting}>
            {submitting ? 'Menyimpan...' : 'Simpan Konfigurasi'}
          </button>
        </div>
      </form>
    </div>
  );
};