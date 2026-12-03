import React, { useState } from 'react';
import { StudyProvider, useStudy } from './context/StudyContext';
import Navigation from './components/Navigation';
import HomePage from './pages/HomePage';
import SubjectProgressPage from './pages/SubjectProgressPage';
import EndSemPlanPage from './pages/EndSemPlanPage';
import SelfCarePage from './pages/SelfCarePage';

function AppShell() {
  const [currentPage, setCurrentPage] = useState('home');
  const { setSelectedDate, overallProgress } = useStudy();

  const handleNavigate = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectDateAndGoHome = (dateISO) => {
    setSelectedDate(dateISO);
    setCurrentPage('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="site-shell">
      <div className="site-canvas">
        <Navigation currentPage={currentPage} onNavigate={handleNavigate} />

        <main>
          {currentPage === 'home' && <HomePage onNavigate={handleNavigate} />}
          {currentPage === 'subjects' && <SubjectProgressPage />}
          {currentPage === 'plan' && (
            <EndSemPlanPage onSelectDateAndGoHome={handleSelectDateAndGoHome} />
          )}
          {currentPage === 'selfcare' && <SelfCarePage />}
        </main>

        <footer className="site-footer">
          <div>
            <span className="brand-mark__script" style={{ fontSize: '1.6rem' }}>
              Locked In.
            </span>
            <span className="footer-note" style={{ marginLeft: '12px' }}>
              Personal End-Semester Command · December 2026
            </span>
          </div>
          <div className="footer-note">
            Progress auto-saved locally · {overallProgress.completed} of {overallProgress.total} syllabus units complete ({overallProgress.percentage}%)
          </div>
        </footer>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <StudyProvider>
      <AppShell />
    </StudyProvider>
  );
}
