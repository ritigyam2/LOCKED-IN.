import React from 'react';
import Hero from '../components/Hero';
import OverallProgress from '../components/OverallProgress';
import Calendar from '../components/Calendar';
import DailyPlan from '../components/DailyPlan';

export default function HomePage({ onNavigate }) {
  return (
    <div className="page-fade">
      <Hero />
      <OverallProgress />
      <Calendar />
      <DailyPlan onNavigate={onNavigate} />
    </div>
  );
}
