import React, { useState, useCallback } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import UploadPage from "@/pages/UploadPage";
import DashboardPage from "@/pages/DashboardPage";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function AppContent() {
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [aiTriggers, setAiTriggers] = useState(null);
  const [loadingTriggers, setLoadingTriggers] = useState(false);

  const fetchAiTriggers = useCallback(async (items, metrics) => {
    setLoadingTriggers(true);
    try {
      const res = await axios.post(`${API}/analyze-triggers`, { items, metrics });
      setAiTriggers(res.data);
    } catch (err) {
      console.error("AI triggers error:", err);
    } finally {
      setLoadingTriggers(false);
    }
  }, []);

  const handleDataLoaded = useCallback((data) => {
    setDashboardData(data);
    setAiTriggers(null);
    navigate("/dashboard");
    fetchAiTriggers(data.items, data.metrics);
  }, [navigate, fetchAiTriggers]);

  const handleRefreshTriggers = useCallback(() => {
    if (dashboardData) {
      fetchAiTriggers(dashboardData.items, dashboardData.metrics);
    }
  }, [dashboardData, fetchAiTriggers]);

  const handleBackToUpload = useCallback(() => {
    navigate("/");
  }, [navigate]);

  return (
    <Routes>
      <Route path="/" element={<UploadPage onDataLoaded={handleDataLoaded} apiBase={API} />} />
      <Route
        path="/dashboard"
        element={
          <DashboardPage
            dashboardData={dashboardData}
            aiTriggers={aiTriggers}
            loadingTriggers={loadingTriggers}
            onRefreshTriggers={handleRefreshTriggers}
            onBack={handleBackToUpload}
            apiBase={API}
          />
        }
      />
    </Routes>
  );
}

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
      <Toaster position="top-right" richColors />
    </div>
  );
}

export default App;
