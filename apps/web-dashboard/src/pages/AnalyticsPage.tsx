// File: apps/web-dashboard/src/pages/AnalyticsPage.tsx
import React, { useEffect, useState } from 'react';
import apiClient from '../api/apiClient';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import './AnalyticsPage.css'; // Kita akan buat file CSS ini
import './CrmPage.css'; // Kita pinjam style header-nya

// Tipe data untuk data yang kita terima dari API
interface AnalyticsSummary {
  totalMessages: number;
  aiResponses: number;
  leadsCaptured: number;
}

interface AnalyticsChartData {
  name: string; // "DD/MM"
  "Total Pesan": number;
  "Balasan AI": number;
  "Leads Baru": number;
}

export const AnalyticsPage: React.FC = () => {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [chartData, setChartData] = useState<AnalyticsChartData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await apiClient.get('/analytics');
        setSummary(response.data.summary);
        setChartData(response.data.chartData);
      } catch (err) {
        console.error("Error fetching analytics:", err);
        setError("Gagal memuat data analitik.");
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  if (loading) {
    return <div className="crm-loading">Memuat data analitik...</div>;
  }

  if (error) {
    return <div className="crm-error">{error}</div>;
  }

  return (
    <div className="crm-page-container">
      <div className="crm-header">
        <h1>Dashboard Analitik WhatsApp</h1>
      </div>

      {/* --- Bagian 1: Kartu Ringkasan --- */}
      <div className="analytics-summary-grid">
        <div className="summary-card">
          <div className="card-title">Total Pesan Diterima</div>
          <div className="card-value">{summary?.totalMessages || 0}</div>
          <div className="card-subtitle">(7 hari terakhir)</div>
        </div>
        <div className="summary-card">
          <div className="card-title">Total Balasan AI</div>
          <div className="card-value">{summary?.aiResponses || 0}</div>
          <div className="card-subtitle">(7 hari terakhir)</div>
        </div>
        <div className="summary-card">
          <div className="card-title">Leads Baru Tercatat</div>
          <div className="card-value">{summary?.leadsCaptured || 0}</div>
          <div className="card-subtitle">(Coming soon)</div>
        </div>
      </div>

      {/* --- Bagian 2: Grafik --- */}
      <div className="analytics-chart-container">
        <h2>Aktivitas Pesan (7 Hari Terakhir)</h2>
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart
              data={chartData}
              margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="Total Pesan" stroke="#8884d8" activeDot={{ r: 8 }} />
              <Line type="monotone" dataKey="Balasan AI" stroke="#82ca9d" />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <p>Belum ada data yang cukup untuk ditampilkan di grafik.</p>
        )}
      </div>
    </div>
  );
};