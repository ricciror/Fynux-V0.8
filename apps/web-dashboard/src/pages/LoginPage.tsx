import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom'; // <-- 1. Impor 'Link'
import '../AuthForm.css'; // <-- 2. Impor CSS Form kita

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  
  const navigate = useNavigate(); 

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setIsError(false);

    try {
      const response = await axios.post('http://localhost:5001/api/auth/login', {
        email: email,
        password: password,
      });

      const token = response.data.token;
      localStorage.setItem('fynux_token', token); // Simpan token

      setIsError(false);
      setMessage('Login berhasil! Mengarahkan...');
      
      setTimeout(() => {
        navigate('/'); // Arahkan ke dashboard
      }, 1000);

    } catch (error: any) {
      setIsError(true);
      setMessage(error.response?.data?.message || 'Terjadi kesalahan');
    }
  };

  // 3. Ubah JSX agar sesuai dengan class CSS baru
  return (
    <>
      <h2 style={{ textAlign: 'center', marginTop: 0, fontWeight: 600 }}>Login ke Akun Anda</h2>
      <form onSubmit={handleSubmit} className="auth-form">
        <div className="auth-form-group">
          <label htmlFor="email">Email:</label>
          <input 
            id="email"
            type="email" 
            value={email} 
            onChange={(e) => setEmail(e.target.value)} 
            required 
          />
        </div>
        <div className="auth-form-group">
          <label htmlFor="password">Password:</label>
          <input 
            id="password"
            type="password" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            required 
          />
        </div>
        <button type="submit" className="auth-button">Login</button>
      </form>
      
      {/* Tampilkan pesan feedback (sukses atau error) */}
      {message && (
        <div className={`auth-feedback ${isError ? 'error' : 'success'}`}>
          {message}
        </div>
      )}

      {/* Tambahkan link ke halaman Register */}
      <div className="auth-link">
        Belum punya akun? <Link to="/register">Daftar di sini</Link>
      </div>
    </>
  );
}