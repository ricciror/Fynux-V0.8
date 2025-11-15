import React from 'react';
import { Outlet } from 'react-router-dom';
import './AuthLayout.css'; // File styling baru yang akan kita buat

export function AuthLayout() {
  return (
    <div className="auth-layout">
      <div className="auth-container">
        
        {/* Header Sederhana untuk Logo/Nama Brand */}
        <div className="auth-header">
          {/* Anda bisa ganti ini dengan logo FYNUX Anda */}
          <h1>FYNUX AI</h1>
        </div>
        
        {/* <Outlet /> akan merender entah <LoginPage> atau <RegisterPage> */}
        <div className="auth-content">
          <Outlet />
        </div>
        
      </div>
    </div>
  );
}