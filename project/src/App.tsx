import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Trading from './pages/Trading';
import Portfolio from './pages/Portfolio';

function AppContent() {
  const { user, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState<'dashboard' | 'trading' | 'portfolio'>('dashboard');
  const [selectedAsset, setSelectedAsset] = useState<string | undefined>();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  const handleNavigate = (page: 'dashboard' | 'trading' | 'portfolio') => {
    setCurrentPage(page);
  };

  const handleSelectAsset = (symbol: string) => {
    setSelectedAsset(symbol);
  };

  return (
    <Layout currentPage={currentPage} onNavigate={handleNavigate}>
      {currentPage === 'dashboard' && (
        <Dashboard onNavigate={handleNavigate} onSelectAsset={handleSelectAsset} />
      )}
      {currentPage === 'trading' && <Trading selectedAsset={selectedAsset} />}
      {currentPage === 'portfolio' && <Portfolio />}
    </Layout>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
