// src/pages/CrmPage.tsx
import React, { useState, useEffect } from 'react';
import apiClient from '../api/apiClient';
import './CrmPage.css';
import { Link } from 'react-router-dom'; // Pastikan Link diimpor

// Definisikan Tipe Data Contact (sesuai dengan Prisma)
interface Contact {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  source?: string | null;
  status?: string | null;
  stage?: string | null; // Sesuai file Anda
  lastContactAt?: string | null;
  nextFollowUpAt?: string | null;
  assignedToId?: number | null;
  createdAt: string;
}

export function CrmPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fungsi untuk mengambil data kontak
  const fetchContacts = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.get<Contact[]>('/crm/contacts');
      setContacts(response.data);
    } catch (err) {
      console.error("Error fetching contacts:", err);
      setError('Gagal memuat data kontak.');
    } finally {
      setLoading(false);
    }
  };

  // Ambil data saat komponen dimuat
  useEffect(() => {
    fetchContacts();
  }, []);

  // Format tanggal (helper function)
  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return '-';
    try {
      return new Date(dateString).toLocaleDateString('id-ID', {
        day: '2-digit', month: 'short', year: 'numeric'
      });
    } catch {
      return 'Invalid Date';
    }
  };

  // --- FUNGSI BARU UNTUK DELETE ---
  const handleDelete = async (contactId: string) => {
    // 1. Tampilkan konfirmasi
    if (!window.confirm("Apakah Anda yakin ingin menghapus kontak ini? Tindakan ini tidak dapat dibatalkan.")) {
      return;
    }

    setError(null); // Bersihkan error sebelumnya
    try {
      // 2. Panggil API delete
      await apiClient.delete(`/crm/contacts/${contactId}`);
      
      // 3. Update state di frontend agar UI sinkron tanpa refresh
      setContacts(prevContacts => 
        prevContacts.filter(contact => contact.id !== contactId)
      );

    } catch (err) {
      console.error("Gagal menghapus kontak:", err);
      setError("Gagal menghapus kontak. Silakan coba lagi.");
    }
  };
  // --- BATAS FUNGSI BARU ---


  // === DEBUGGING LOG (Biarkan saja atau hapus jika sudah tidak perlu) ===
  // console.log('CrmPage Rendering:', { loading, error, contacts });
  // ====================================================================

  return (
    <div className="crm-page-container">
      <div className="crm-header">
        <h1>Manajemen Kontak (CRM)</h1>
        <Link to="/crm/add" className="crm-add-button">
          Tambah Kontak Baru
        </Link>
      </div>

      {/* Tampilkan error JIKA ADA */}
      {error && <div className="crm-error" style={{ marginBottom: '15px' }}>{error}</div>}

      <div className="crm-table-container">
        {/* Tampilkan loading JIKA loading true */}
        {loading && <div className="crm-loading">Memuat data kontak...</div>}

        {!loading && (
          <table className="crm-table">
            <thead>
              <tr>
                <th>Nama</th>
                <th>Telepon</th>
                <th>Email</th>
                <th>Status</th>
                <th>Tahap</th> {/* Sesuai file Anda (stage) */}
                <th>Follow Up Berikutnya</th>
                <th>Tgl Dibuat</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {contacts.length === 0 && !error ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center' }}>Belum ada kontak.</td>
                </tr>
              ) : !error ? (
                contacts.map((contact) => (
                  <tr key={contact.id}>
                    <td>{contact.name}</td>
                    <td>{contact.phone}</td>
                    <td>{contact.email || '-'}</td>
                    <td>{contact.status || '-'}</td>
                    <td>{contact.stage || '-'}</td> {/* Sesuai file Anda (stage) */}
                    <td>{formatDate(contact.nextFollowUpAt)}</td>
                    <td>{formatDate(contact.createdAt)}</td>
                    
                    {/* --- MODIFIKASI SEL AKSI --- */}
                    <td className="crm-action-buttons">
                      <button className="crm-action-button view">Lihat</button>
                      
                      {/* Tombol Edit (menggunakan Link) */}
                      <Link 
                        to={`/crm/edit/${contact.id}`} 
                        className="crm-action-button edit"
                      >
                        Edit
                      </Link>

                      {/* Tombol Delete (menggunakan onClick) */}
                      <button 
                        className="crm-action-button delete"
                        onClick={() => handleDelete(contact.id)}
                      >
                        Delete
                      </button>

                      {/* Logika Follow Up yang sudah ada */}
                      {contact.status !== 'CUSTOMER' && contact.status !== 'VIP' && contact.status !== 'LOST' && (
                         <button className="crm-action-button follow-up">Follow Up</button>
                      )}
                    </td>
                    {/* --- BATAS MODIFIKASI SEL AKSI --- */}
                  </tr>
                ))
              ) : null}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}