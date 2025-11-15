// src/components/ContactForm.tsx
import React, { useState, useEffect } from 'react';
// import { useNavigate } from 'react-router-dom'; // Kita hapus ini
import apiClient from '../api/apiClient';
import './ContactForm.css'; 
import axios from 'axios'; 

// Tipe data untuk properti form
interface ContactFormData {
  id?: string; 
  name?: string;
  phone?: string;
  email?: string;
  source?: string;
  status?: string;
  stage?: string;
  notes?: string;
  nextFollowUpAt?: string;
}

interface ContactFormProps {
  initialData?: ContactFormData; // Data awal untuk form edit
  onSuccess: () => void; // Props baru, wajib ada
}

// Perbarui definisi props
export function ContactForm({ initialData = {}, onSuccess }: ContactFormProps) {
  
  // Kita tentukan isEditMode di sini
  const isEditMode = Boolean(initialData.id);

  // State untuk setiap field form
  const [formData, setFormData] = useState<ContactFormData>({
    name: initialData.name || '',
    phone: initialData.phone || '',
    email: initialData.email || '',
    source: initialData.source || 'OTHER', // Default source
    status: initialData.status || 'LEAD',   // Default status
    stage: initialData.stage || 'NEW',     // Default stage
    notes: initialData.notes || '',
    nextFollowUpAt: initialData.nextFollowUpAt ? initialData.nextFollowUpAt.split('T')[0] : '', // Format YYYY-MM-DD
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // const navigate = useNavigate(); // Kita hapus ini

  // Handler untuk mengubah state saat input berubah
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Handler untuk submit form
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Siapkan payload data (Logika Anda sudah bagus)
    const payload: any = { ...formData };
    if (payload.nextFollowUpAt) {
        payload.nextFollowUpAt = new Date(payload.nextFollowUpAt).toISOString();
    } else {
        delete payload.nextFollowUpAt; 
    }

    Object.keys(payload).forEach(key => {
        if (payload[key] === '' || payload[key] === null) {
            if (key !== 'notes') delete payload[key];
        }
    });


    try {
      if (isEditMode && initialData?.id) {
        // Panggil API UPDATE
        await apiClient.put(`/crm/contacts/${initialData.id}`, payload);
        console.log("Kontak berhasil diperbarui");
        onSuccess(); // Panggil callback
      } else {
        // Panggil API CREATE
        await apiClient.post('/crm/contacts', payload);
        console.log("Kontak baru berhasil dibuat");
        onSuccess(); // Panggil callback
      }
    } catch (err) {
      console.error("Error submitting contact form:", err);
      let errorMessage = 'Gagal menyimpan data kontak.';
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        errorMessage = err.response.data.message; 
      }
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="contact-form">
      {/* Judul dinamis */}
      <h2>{isEditMode ? 'Edit Kontak' : 'Tambah Kontak Baru'}</h2>

      {error && <div className="form-error">{error}</div>}

      <div className="form-grid">
        {/* Kolom Kiri */}
        <div className="form-column">
          <div className="form-group">
            <label htmlFor="name">Nama Kontak*</label>
            <input type="text" id="name" name="name" value={formData.name} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label htmlFor="phone">Telepon*</label>
            <input type="tel" id="phone" name="phone" value={formData.phone} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input type="email" id="email" name="email" value={formData.email} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label htmlFor="source">Sumber Lead</label>
            <select id="source" name="source" value={formData.source} onChange={handleChange}>
              <option value="IG">Instagram</option>
              <option value="TIKTOK">TikTok</option>
              <option value="WEBSITE">Website</option>
              <option value="REFERRAL">Referral</option>
              <option value="OTHER">Lainnya</option>
            </select>
          </div>
        </div>

        {/* Kolom Kanan */}
        {/* --- INI DIA PERBAIKANNYA --- */}
        <div className="form-column"> 
           <div className="form-group">
            <label htmlFor="status">Status</label>
            <select id="status" name="status" value={formData.status} onChange={handleChange}>
              <option value="LEAD">Lead</option>
              <option value="PROSPECT">Prospect</option>
              <option value="CUSTOMER">Customer</option>
              <option value="VIP">VIP</option>
              <option value="LOST">Lost</option>
            </select>
          </div>
           <div className="form-group">
            <label htmlFor="stage">Tahap Pipeline</label>
            <select id="stage" name="stage" value={formData.stage} onChange={handleChange}>
              <option value="NEW">Baru</option>
              <option value="FOLLOW_UP">Follow Up</option>
              <option value="NEGOTIATING">Negosiasi</option>
              <option value="WON">Won</option>
              <option value="LOST">Lost</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="nextFollowUpAt">Jadwal Follow Up</label>
            <input type="date" id="nextFollowUpAt" name="nextFollowUpAt" value={formData.nextFollowUpAt} onChange={handleChange} />
          </div>
        </div>
      </div>

      {/* Field Notes (Lebar Penuh) */}
      <div className="form-group form-group-full">
        <label htmlFor="notes">Catatan Interaksi</label>
        <textarea id="notes" name="notes" rows={5} value={formData.notes} onChange={handleChange}></textarea>
      </div>

      <div className="form-actions">
        {/* Tombol Batal juga memanggil onSuccess (untuk kembali) */}
        <button type="button" onClick={onSuccess} disabled={loading} className="cancel-button">
          Batal
        </button>
        <button type="submit" disabled={loading} className="save-button">
          {loading ? 'Menyimpan...' : (isEditMode ? 'Simpan Perubahan' : 'Simpan Kontak')}
        </button>
      </div>
    </form>
  );
}