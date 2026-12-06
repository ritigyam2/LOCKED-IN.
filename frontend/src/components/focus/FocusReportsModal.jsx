import React, { useMemo, useState } from 'react';
import { addDaysISO, formatDateHeading } from '../../../../shared/dateUtils';
import { buildFocusReport } from '../../../../shared/focusAnalytics';
import {
  FOCUS_CATEGORIES,
  FOCUS_MOOD_CATALOG,
  formatHoursMinutes,
  hoursToGoalMinutes,
} from '../../../../shared/focusTimer';
import { SoundManager } from '../../utils/SoundManager';

function buildSmoothCurvePath(points) {
  if (!points.length) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0.x + p1.x) / 2;
    d += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

/**
 * Rich, non-blank Daily, Weekly, and Monthly Focus Analytics & Offline Block Logger Modal.
 */
export default function FocusReportsModal({
  isOpen,
  onClose,
  todayISO,
  activeMood = 'elle',
  sessions = [],
  subjects = [],
  dailyGoalHours = 6,
  onDeleteSession,
  onLogOfflineSession,
}) {
  const [range, setRange] = useState('weekly');
  const [modeFilter, setModeFilter] = useState('all'); // 'all' | 'rory' | 'elle' | 'rachel' | 'jessica' | 'closer'
  const [anchorDate, setAnchorDate] = useState(todayISO);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualMinutes, setManualMinutes] = useState(50);
  const [manualCategory, setManualCategory] = useState('Study');
  const [manualSubjectId, setManualSubjectId] = useState('');

  const filteredSessions = useMemo(
    () =>
      modeFilter === 'all'
        ? sessions
        : sessions.filter((s) =>
            modeFilter === 'closer'
              ? s.mood === 'closer' || s.mood === 'suits'
              : s.mood === modeFilter
          ),
    [sessions, modeFilter]
  );

  const report = useMemo(
    () =>
      buildFocusReport({
        range,
        dateISO: anchorDate || todayISO,
        sessions: filteredSessions,
        subjects,
        dailyGoalHours,
      }),
    [range, anchorDate, todayISO, filteredSessions, subjects, dailyGoalHours]
  );

  if (!isOpen) return null;

  const moodSpec = FOCUS_MOOD_CATALOG[activeMood] || FOCUS_MOOD_CATALOG.elle;
  const goalMinutes = hoursToGoalMinutes(dailyGoalHours);

  const shiftAnchor = (delta) => {
    SoundManager.playClick();
    if (range === 'daily') {
      setAnchorDate((d) => addDaysISO(d || todayISO, delta));
    } else if (range === 'weekly') {
      setAnchorDate((d) => addDaysISO(d || todayISO, delta * 7));
    } else {
      setAnchorDate((d) => addDaysISO(d || todayISO, delta * 30));
    }
  };

  // Shared SVG Bezier trend curve geometry for Weekly (7 days) & Monthly (Wk 1..Wk 5)
  const curveSeries =
    range === 'weekly'
      ? report.days || []
      : range === 'monthly'
        ? report.weeklyCurve || []
        : [];
  const chartW = 580;
  const chartH = 185;
  const padX = 36;
  const padTop = 24;
  const padBottom = 30;
  const innerH = chartH - padTop - padBottom;
  const innerW = chartW - padX * 2;
  const baselineHours = range === 'monthly' ? (goalMinutes / 60) * 7 : goalMinutes / 60;
  const maxCurveHrs = Math.max(
    baselineHours,
    ...curveSeries.map((d) => d.focusedHours || 0),
    2
  );
  const goalY =
    padTop + innerH - (Math.min(maxCurveHrs, baselineHours) / maxCurveHrs) * innerH;

  const curvePts = curveSeries.map((d, idx) => {
    const x =
      curveSeries.length > 1
        ? padX + (idx / (curveSeries.length - 1)) * innerW
        : padX + innerW / 2;
    const y = padTop + innerH - ((d.focusedHours || 0) / maxCurveHrs) * innerH;
    return { ...d, x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
  });

  const linePath = buildSmoothCurvePath(curvePts);
  const areaPath =
    curvePts.length > 0
      ? `${linePath} L ${curvePts[curvePts.length - 1].x} ${padTop + innerH} L ${curvePts[0].x} ${padTop + innerH} Z`
      : '';

  // SVG Category Donut geometry
  const donutCategories = (report.allCategoryBreakdown || []).filter((c) => c.minutes > 0);
  const donutTotal = donutCategories.reduce((acc, c) => acc + c.minutes, 0);
  const donutRadius = 40;
  const donutCircum = 2 * Math.PI * donutRadius;
  let donutOffset = 0;

  const handleSaveOffline = (e) => {
    e.preventDefault();
    if (!onLogOfflineSession) return;
    const title = manualTitle.trim() || 'Offline Desk Focus Session';
    const mins = Math.max(5, Math.min(480, Math.round(Number(manualMinutes) || 50)));
    const nowISO = new Date().toISOString();
    SoundManager.playTaskComplete();
    onLogOfflineSession({
      sessionDate: anchorDate || todayISO,
      startedAt: nowISO,
      endedAt: nowISO,
      plannedMinutes: mins,
      actualMinutes: mins,
      breakMinutes: mins >= 45 ? 10 : 0,
      cyclesPlanned: 1,
      cyclesCompleted: 1,
      taskTitle: title,
      category: manualCategory,
      subjectId: manualSubjectId || null,
      mood: activeMood,
      status: 'completed',
      exitReason: '',
      distractionCount: 0,
    });
    setManualTitle('');
    setManualOpen(false);
  };

  return (
    <div
      className="cal-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Study Hours and Habit Reports"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          SoundManager.playClick();
          onClose();
        }
      }}
    >
      <div className="focus-reports-modal">
        {/* Cozy Editorial Mood Banner Strip */}
        <div className="focus-reports-editorial-strip">
          <img
            src={moodSpec.heroImage}
            alt={moodSpec.name}
            className="focus-reports-editorial-strip__img"
          />
          <div className="focus-reports-editorial-strip__copy">
            <span className="section-eyebrow">Visual Focus Insights · {moodSpec.name}</span>
            <h2 className="focus-card__title">Study Hours &amp; Habit Reports</h2>
            <p className="focus-reports-editorial-strip__quote">&ldquo;{moodSpec.quote}&rdquo;</p>
          </div>
          <button
            type="button"
            className="focus-secondary-btn"
            onClick={() => {
              SoundManager.playClick();
              setManualOpen((v) => !v);
            }}
          >
            {manualOpen ? 'Hide Logger' : '+ Log Offline Block'}
          </button>
        </div>

        {/* Mode Analytics Filter Row */}
        <div className="focus-reports-mode-row" role="group" aria-label="Filter reports by study mode">
          {[
            { id: 'all', label: 'All Modes' },
            { id: 'rory', label: 'Rory' },
            { id: 'elle', label: 'Elle' },
            { id: 'rachel', label: 'Rachel' },
            { id: 'jessica', label: 'Jessica' },
            { id: 'closer', label: 'Closer' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              className={`focus-reason-pill ${modeFilter === m.id ? 'focus-reason-pill--active' : ''}`}
              onClick={() => {
                SoundManager.playClick();
                setModeFilter(m.id);
              }}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Optional Inline Offline Study Block Logger */}
        {manualOpen && (
          <form onSubmit={handleSaveOffline} className="focus-offline-form">
            <input
              type="text"
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              placeholder="What did you study offline? (e.g., Library CN Notes)"
              className="focus-text-input"
              aria-label="Offline task title"
            />
            <select
              value={manualCategory}
              onChange={(e) => setManualCategory(e.target.value)}
              className="focus-select-input"
              aria-label="Offline category"
            >
              {FOCUS_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={manualSubjectId}
              onChange={(e) => setManualSubjectId(e.target.value)}
              className="focus-select-input"
              aria-label="Offline subject"
            >
              <option value="">General</option>
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.shortName || sub.name}
                </option>
              ))}
            </select>
            <label className="focus-offline-mins">
              <input
                type="number"
                min={5}
                max={480}
                value={manualMinutes}
                onChange={(e) => setManualMinutes(e.target.value)}
                className="focus-goal-num-input focus-tabular"
              />
              <span>min</span>
            </label>
            <button type="submit" className="focus-primary-btn">
              Add to {anchorDate}
            </button>
          </form>
        )}

        {/* Controls & Timeframe Switcher */}
        <div className="focus-reports-head">
          <p className="focus-reports-period">
            {range === 'daily' && formatDateHeading(report.dateISO)}
            {range === 'weekly' && `7-Day Window: ${report.startDateISO} to ${report.endDateISO}`}
            {range === 'monthly' && `Monthly Overview: ${report.yearMonth}`}
          </p>

          <div className="focus-reports-controls">
            <div className="focus-mode-tabs" role="tablist" aria-label="Report Timeframe">
              {['daily', 'weekly', 'monthly'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={range === tab}
                  className={`focus-mode-tab ${range === tab ? 'focus-mode-tab--active' : ''}`}
                  onClick={() => {
                    SoundManager.playClick();
                    setRange(tab);
                  }}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>

            <div className="focus-reports-nav">
              <button type="button" className="pastel-btn" onClick={() => shiftAnchor(-1)} aria-label="Previous period">
                &larr;
              </button>
              <button
                type="button"
                className="pastel-btn"
                onClick={() => {
                  SoundManager.playClick();
                  setAnchorDate(todayISO);
                }}
              >
                Today
              </button>
              <button type="button" className="pastel-btn" onClick={() => shiftAnchor(1)} aria-label="Next period">
                &rarr;
              </button>
              <button
                type="button"
                className="pastel-btn"
                onClick={() => {
                  SoundManager.playClick();
                  onClose();
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="focus-reports-kpis">
          <div className="focus-kpi-box">
            <span className="focus-kpi-box__val focus-tabular">
              {formatHoursMinutes(
                range === 'daily' ? report.focusedMinutes : report.totalMinutes
              )}
            </span>
            <span className="focus-kpi-box__lbl">Total Focused</span>
          </div>

          <div className="focus-kpi-box">
            <span className="focus-kpi-box__val focus-tabular">
              {range === 'daily'
                ? `${report.goalPercentage}%`
                : range === 'weekly'
                  ? `${report.consistencyDays}/7d`
                  : `${report.activeDays}d`}
            </span>
            <span className="focus-kpi-box__lbl">
              {range === 'daily'
                ? `Of ${formatHoursMinutes(goalMinutes)} Goal`
                : range === 'weekly'
                  ? 'Goal Consistency'
                  : 'Active Study Days'}
            </span>
          </div>

          <div className="focus-kpi-box">
            <span className="focus-kpi-box__val focus-tabular">{report.sessionCount}</span>
            <span className="focus-kpi-box__lbl">Focus Sessions</span>
          </div>

          <div className="focus-kpi-box">
            <span className="focus-kpi-box__val focus-tabular">
              {range === 'daily'
                ? `${report.longestBlockMinutes}m`
                : range === 'weekly'
                  ? `${report.bestDay?.focusedHours ?? 0}h`
                  : `${report.avgSessionMinutes}m`}
            </span>
            <span className="focus-kpi-box__lbl">
              {range === 'daily'
                ? 'Longest Block'
                : range === 'weekly'
                  ? `Best (${report.bestDay?.label || '-'})`
                  : 'Avg Block'}
            </span>
          </div>
        </div>

        {/* Curved Area Trend Chart for BOTH Weekly and Monthly */}
        {(range === 'weekly' || range === 'monthly') && (
          <div className="focus-chart-panel">
            <div className="focus-chart-panel__head">
              <strong>
                {range === 'weekly'
                  ? `7-Day Focus Curve (Target: ${formatHoursMinutes(goalMinutes)}/day)`
                  : `Monthly Weekly Momentum Curve (${report.yearMonth})`}
              </strong>
              <span className="focus-chart-legend">Dashed gold line = Goal Pace</span>
            </div>
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="focus-curve-svg" role="img" aria-label="Focus hours trend curve">
              <defs>
                <linearGradient id="focusAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#c96b88" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#c96b88" stopOpacity="0.03" />
                </linearGradient>
              </defs>
              <line
                x1={padX}
                y1={goalY}
                x2={chartW - padX}
                y2={goalY}
                stroke="#b5893d"
                strokeWidth="1.4"
                strokeDasharray="5 5"
              />
              <line
                x1={padX}
                y1={padTop + innerH}
                x2={chartW - padX}
                y2={padTop + innerH}
                stroke="#efd4de"
                strokeWidth="1"
              />
              {areaPath && <path d={areaPath} fill="url(#focusAreaGrad)" />}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#c96b88"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              )}
              {curvePts.map((pt) => (
                <g key={pt.dateISO || pt.label}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="4.5"
                    fill="#fffdf9"
                    stroke="#c96b88"
                    strokeWidth="2.5"
                  />
                  {pt.focusedHours > 0 && (
                    <text
                      x={pt.x}
                      y={Math.max(12, pt.y - 10)}
                      textAnchor="middle"
                      fill="#8e3b56"
                      fontSize="10"
                      fontWeight="700"
                    >
                      {pt.focusedHours.toFixed(1)}h
                    </text>
                  )}
                  <text
                    x={pt.x}
                    y={chartH - 8}
                    textAnchor="middle"
                    fill="#6e5d55"
                    fontSize="10.5"
                    fontWeight="600"
                  >
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        )}

        {/* Monthly Heat Calendar Grid */}
        {range === 'monthly' && (
          <div className="focus-chart-panel">
            <div className="focus-chart-panel__head">
              <strong>Monthly Focus Heat Grid (Click any date for Daily ledger)</strong>
              <span className="focus-chart-legend">Darker rose = closer to goal</span>
            </div>
            <div className="focus-heat-grid">
              {(report.days || []).map((day) => (
                <button
                  key={day.dateISO}
                  type="button"
                  className={`focus-heat-cell focus-heat-cell--lvl-${day.intensity}`}
                  title={`${day.dateISO}: ${day.focusedMinutes}m`}
                  onClick={() => {
                    SoundManager.playClick();
                    setAnchorDate(day.dateISO);
                    setRange('daily');
                  }}
                >
                  <span className="focus-heat-cell__num focus-tabular">{day.dayNumber}</span>
                  <span className="focus-heat-cell__hrs focus-tabular">
                    {day.focusedMinutes > 0 ? `${day.focusedHours.toFixed(1)}h` : '·'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Daily Ledger */}
        {range === 'daily' && (
          <div className="focus-chart-panel">
            <div className="focus-chart-panel__head">
              <strong>Logged Focus Blocks on {report.dateISO}</strong>
              <span className="focus-chart-legend">
                Distractions: {report.distractionCount} · Break time: {report.breakMinutes}m
              </span>
            </div>
            {report.sessions.length === 0 ? (
              <p className="focus-empty-copy">
                No blocks logged on this day yet. Complete a timer block or click &ldquo;+ Log Offline Block&rdquo; above.
              </p>
            ) : (
              <ul className="focus-ledger-list">
                {report.sessions.map((s) => (
                  <li key={s.id} className="focus-ledger-item">
                    <div>
                      <strong>{s.taskTitle}</strong>
                      <span className="focus-ledger-item__meta focus-tabular">
                        {s.category} · {s.actualMinutes}m · {s.status}
                        {s.exitReason ? ` (${s.exitReason})` : ''}
                      </span>
                    </div>
                    {onDeleteSession && (
                      <button
                        type="button"
                        className="focus-ghost-btn"
                        onClick={() => {
                          SoundManager.playTaskUncheck();
                          onDeleteSession(s.id);
                        }}
                      >
                        Delete
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Always-Visual 6 Category Bars + SVG Donut + Subject/Distraction Card */}
        <div className="focus-reports-split">
          <div className="focus-breakdown-card">
            <div className="focus-breakdown-head">
              <h3>Time by Category</h3>
              <svg viewBox="0 0 110 110" className="focus-donut-svg" aria-hidden="true">
                <circle
                  cx="55"
                  cy="55"
                  r={donutRadius}
                  fill="none"
                  stroke="#f2e2e8"
                  strokeWidth="14"
                />
                {donutCategories.map((cat) => {
                  const frac = cat.minutes / Math.max(1, donutTotal);
                  const segLen = frac * donutCircum;
                  const segOffset = donutOffset;
                  donutOffset += segLen;
                  return (
                    <circle
                      key={cat.category}
                      cx="55"
                      cy="55"
                      r={donutRadius}
                      fill="none"
                      stroke={cat.color}
                      strokeWidth="14"
                      strokeDasharray={`${segLen} ${donutCircum}`}
                      strokeDashoffset={-segOffset}
                      transform="rotate(-90 55 55)"
                    />
                  );
                })}
                <text
                  x="55"
                  y="59"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill="#4a3b42"
                >
                  {donutTotal > 0 ? `${report.sessionCount}x` : '0%'}
                </text>
              </svg>
            </div>

            <ul className="focus-bar-list">
              {(report.allCategoryBreakdown || []).map((row) => (
                <li key={row.category} className="focus-bar-row">
                  <div className="focus-bar-row__top">
                    <span className="focus-bar-cat">
                      <span className="focus-cat-dot" style={{ backgroundColor: row.color }} />
                      {row.category}
                    </span>
                    <span className="focus-tabular">
                      {formatHoursMinutes(row.minutes)} · {row.percentage}%
                    </span>
                  </div>
                  <div className="focus-bar-track">
                    <div
                      className="focus-bar-fill"
                      style={{ width: `${row.percentage}%`, backgroundColor: row.color }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="focus-breakdown-card">
            <h3>Subject Allocation &amp; Focus Hygiene</h3>
            {report.subjectBreakdown.length > 0 ? (
              <ul className="focus-bar-list">
                {report.subjectBreakdown.slice(0, 5).map((sub) => (
                  <li key={sub.subjectId} className="focus-bar-row">
                    <div className="focus-bar-row__top">
                      <span>{sub.label}</span>
                      <span className="focus-tabular">
                        {formatHoursMinutes(sub.minutes)} · {sub.percentage}%
                      </span>
                    </div>
                    <div className="focus-bar-track">
                      <div
                        className="focus-bar-fill"
                        style={{ width: `${sub.percentage}%`, backgroundColor: '#c96b88' }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="focus-bar-list">
                {subjects.slice(0, 4).map((sub) => (
                  <li key={sub.id} className="focus-bar-row focus-bar-row--idle">
                    <div className="focus-bar-row__top">
                      <span>{sub.shortName || sub.name}</span>
                      <span className="focus-tabular">0m · 0%</span>
                    </div>
                    <div className="focus-bar-track" />
                  </li>
                ))}
              </ul>
            )}

            <div className="focus-exit-summary">
              <span className="focus-field__label">Distraction Triggers Logged</span>
              {report.exitReasons.length > 0 ? (
                <div className="focus-exit-chips">
                  {report.exitReasons.map((er) => (
                    <span key={er.reason} className="focus-reason-pill focus-tabular">
                      {er.reason} ({er.count})
                    </span>
                  ))}
                </div>
              ) : (
                <span className="focus-empty-copy">
                  Zero early-exit interruptions logged in this window — stay locked in!
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
