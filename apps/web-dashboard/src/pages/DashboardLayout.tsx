// src/pages/DashboardLayout.tsx
import { useNavigate, Outlet, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Chatbox } from '../components/Chatbox'; 
import apiClient from '../api/apiClient';
import './DashboardLayout.css';

// ... (Interface UserData Anda di sini) ...
interface UserData {
  id: number;
  email: string;
  role: string;
  business: {
    id: number;
    name: string;
  };
}

export function DashboardLayout() {
  // ... (Semua logika Anda: navigate, user, loading, useEffect, handleLogout) ...
  const navigate = useNavigate();
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true); 

  useEffect(() => {
    const token = localStorage.getItem('fynux_token'); 
    if (!token) {
      navigate('/login');
      return; 
    }
    const fetchUser = async () => {
      try {
        const userResponse = await apiClient.get<UserData>('/users/me'); 
        setUser(userResponse.data);
      } catch (err: any) { 
        if (err.response?.status === 401 || err.response?.status === 403) {
           localStorage.removeItem('fynux_token'); 
           navigate('/login');
        } else {
           console.error("DashboardLayout: Error tidak terduga saat fetch user.");
        }
      } finally {
        setLoading(false); 
      }
    };
    fetchUser();
  }, [navigate]); 

  const handleLogout = () => {
    localStorage.removeItem('fynux_token'); 
    navigate('/login');
  };

  if (loading && !user) {
     return <div>Loading dashboard layout...</div>;
  }

  return (
    <div className="dashboard-layout">

      {/* Kolom Sidebar */}
      <nav className="sidebar">
        <div className="sidebar-header">
          FYNUX AI
        </div>
        <ul className="sidebar-nav">
          <li><Link to="/">Dashboard (MySQL)</Link></li>
          <li><Link to="/crm">Manajemen Kontak (CRM)</Link></li>
          <li><Link to="/inventory">Manajemen Inventaris</Link></li>
          <li><Link to="/crm/pipeline">CRM Pipeline</Link></li>
          
          {/* --- TAMBAHKAN LINK BARU INI --- */}
          <li><Link to="/analytics">Analitik WhatsApp</Link></li>
          {/* --- BATAS LINK BARU --- */}

          <li style={{ marginTop: '20px', fontSize: '0.8rem', color: '#888', padding: '0 15px' }}>
            PENGATURAN
          </li>
          <li><Link to="/setup/whatsapp">Koneksi WhatsApp</Link></li>
        </ul>
      </nav>

      {/* Konten Utama */}
      <div className="main-content">
        {/* ... (Header dan Outlet Anda) ... */}
        <header className="main-header">
          <div>
            <h1>Selamat Datang, {user?.business?.name || 'Pengguna'}!</h1>
            <p>Anda login sebagai: {user?.email || '...'}</p>
          </div>
          <button onClick={handleLogout} className="logout-button">
            Logout
          </button>
        </header>
        <main className="page-content">
          <Outlet /> 
        </main>
      </div>

      {/* Chatbox (di luar main-content) */}
      <Chatbox />

    </div>
  );
}