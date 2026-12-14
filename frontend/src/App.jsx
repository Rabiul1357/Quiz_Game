import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import { Navbar } from './components/Navbar';
import { UserSection } from './components/UserSection';
import { AdminSection } from './components/AdminSection';

export default function App() {
  const [activeSection, setActiveSection] = useState('user');
  const [chapters, setChapters] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState('');

  const loadData = useCallback(async () => {
    try {
      setBackendError('');
      const [chapterList, recentAttempts] = await Promise.all([
        api.getChapters(),
        api.getRecentAttempts(),
      ]);
      setChapters(chapterList);
      setAttempts(recentAttempts);
    } catch (err) {
      setBackendError(
        `Unable to reach Spring Boot backend (${err.message}). Make sure backend is running on port 8080.`
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div className="app-shell">
      <Navbar activeSection={activeSection} onSwitchSection={setActiveSection} />

      <main className="main-container">
        {backendError && (
          <div className="alert alert-error" style={{ marginBottom: 18 }}>
            <span>{backendError}</span>
          </div>
        )}

        {activeSection === 'user' ? (
          <UserSection
            chapters={chapters}
            attempts={attempts}
            loading={loading}
            onRefresh={loadData}
          />
        ) : (
          <AdminSection chapters={chapters} onRefresh={loadData} />
        )}
      </main>
    </div>
  );
}
