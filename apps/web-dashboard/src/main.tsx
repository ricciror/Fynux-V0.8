import React from 'react'
import ReactDOM from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom';

// Import halaman-halaman kita
import { AuthLayout } from './pages/AuthLayout'; 
import { RegisterPage } from './pages/RegisterPage';
import { LoginPage } from './pages/LoginPage';

import { DashboardLayout } from './pages/DashboardLayout';
import { DashboardPage } from './pages/DashboardPage';
import KnowledgeBase from './pages/KnowledgeBase';
import { CrmPage } from './pages/CrmPage';
import { AddContactPage } from './pages/AddContactPage';

// --- TAMBAHKAN INI ---
// Impor halaman baru yang akan kita buat
import { EditContactPage } from './pages/EditContactPage';
import { InventoryPage } from './pages/InventoryPage';
import { AddProductPage } from './pages/AddProductPage';
import { EditProductPage } from './pages/EditProductPage';
// --------------------

// --- TAMBAHKAN IMPOR BARU INI (1/2) ---
import { WhatsAppSetupPage } from './pages/WhatsAppSetupPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
// --- BATAS IMPOR ---

// === 1. IMPORT HALAMAN PIPELINE BARU ===
import { CrmPipelinePage } from './pages/CrmPipelinePage';
// ======================================


import './index.css' 

const router = createBrowserRouter([
  // --- Rute Autentikasi (Punya Layout Sendiri) ---
  {
    element: <AuthLayout />, // Gunakan AuthLayout sebagai bingkai
    children: [
      {
        path: "/register",
        element: <RegisterPage />,
      },
      {
        path: "/login",
        element: <LoginPage />,
      }
    ]
  },

  // --- Rute Dashboard (Induk/Layout) ---
  {
    path: "/",
    element: <DashboardLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "knowledge", element: <KnowledgeBase /> },
      
      // Rute CRM
      { path: "crm", element: <CrmPage /> },
      { path: "crm/add", element: <AddContactPage /> }, 
      { path: "crm/edit/:id", element: <EditContactPage /> },
      
      // === 2. TAMBAHKAN RUTE PIPELINE BARU ===
      { path: "crm/pipeline", element: <CrmPipelinePage /> },
      // =====================================

      // Rute Inventory
      { path: "inventory", element: <InventoryPage /> },
      { path: "inventory/add", element: <AddProductPage /> },
      { path: "inventory/edit/:id", element: <EditProductPage /> },
      
      // Rute Setup & Analytics
      { path: "setup/whatsapp", element: <WhatsAppSetupPage /> },
      { path: "analytics", element: <AnalyticsPage /> },
    ]
  },

]);

ReactDOM.createRoot(document.getElementById('root')!).render(
  // Kita komentari StrictMode untuk menghindari bug 'ganda' (Sesuai file Anda)
  // <React.StrictMode>
    <RouterProvider router={router} />
  // </React.StrictMode>,
)