import React, { useEffect, useState } from 'react';
import { StudyProvider, useStudy } from './context/StudyContext';
import { AmbientAudioEngine } from './utils/AmbientAudioEngine';
import { SoundManager } from './utils/SoundManager';
import Navigation from './components/Navigation';
import CreditsModal from './components/CreditsModal';
import FloatingFocusMiniPill from './components/focus/FloatingFocusMiniPill';
import FloatingSubliminalDock from './components/focus/FloatingSubliminalDock';
import HomePage from './pages/HomePage';
import FocusPlannerPage from './pages/FocusPlannerPage';
import SubjectProgressPage from './pages/SubjectProgressPage';
import EndSemPlanPage from './pages/EndSemPlanPage';
import SelfCarePage from './pages/SelfCarePage';

function AppShell() {
  const [currentPage, setCurrentPage] = useState('home');
  const [creditsOpen, setCreditsOpen] = useState(false);
  const { setSelectedDate, overallProgress, focusSettings } = useStudy();

  // Keep Web Audio foley ambient mix synchronized across all pages (layers cleanly under subliminals)
  useEffect(() => {
    AmbientAudioEngine.applyMix(focusSettings?.ambientMix || {});
  }, [focusSettings?.ambientMix]);

  const handleNavigate = (page) => {
    if (page !== currentPage) {
      SoundManager.playNavigate();
    } else {
      SoundManager.playClick();
    }
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectDateAndGoHome = (dateISO) => {
    SoundManager.playNavigate();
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
          {currentPage === 'focus' && <FocusPlannerPage onNavigate={handleNavigate} />}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <span className="footer-note">
              Progress auto-saved locally · {overallProgress.completed} of {overallProgress.total} syllabus units complete ({overallProgress.percentage}%)
            </span>
            <button
              type="button"
              className="pastel-btn"
              style={{ padding: '6px 14px', fontSize: '0.76rem' }}
              onClick={() => {
                SoundManager.playClick();
                setCreditsOpen(true);
              }}
            >
              Image Credits &amp; Attribution
            </button>
          </div>
        </footer>
      </div>

      <CreditsModal
        isOpen={creditsOpen}
        onClose={() => {
          SoundManager.playClick();
          setCreditsOpen(false);
        }}
      />

      <FloatingSubliminalDock />

      <FloatingFocusMiniPill
        currentPage={currentPage}
        onOpenStudio={() => handleNavigate('focus')}
      />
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
