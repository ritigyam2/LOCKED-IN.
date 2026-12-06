// Focus Studio V2 — Character Study Operating System Configuration
// Curated asset mapping (local library only), mode methodologies, dial photography treatments,
// collections, achievements, and ambient recipes for Rory, Elle, Rachel, Jessica, and Closer.

export const STUDY_MODES = ['rory', 'elle', 'rachel', 'jessica', 'closer'];
export const ENVIRONMENT_MODES = ['default', 'midnight-ivy'];

export const PRIMARY_SELECTOR_CARDS = [
  {
    id: 'rory',
    title: 'Rory Gilmore',
    badge: 'Ivy & Coffee',
    sub: 'Deep learning · Reading · Theory',
    thumb: '/assets/studio/rory-dial-bookstore.jpg',
  },
  {
    id: 'elle',
    title: 'Elle Woods',
    badge: 'Pink Power',
    sub: 'Practice · Exams · Confidence',
    thumb: '/assets/studio/elle-dial-planner.jpg',
  },
  {
    id: 'suits-group',
    modes: ['rachel', 'jessica', 'closer'],
    defaultMode: 'closer',
    title: 'Rachel & Jessica',
    badge: 'Closer Mode',
    sub: 'Execution · Strategy · Deadlines',
    thumb: '/assets/studio/jessica-dial-office.jpg',
  },
];

export const SUITS_SUBMODES = [
  { id: 'rachel', label: 'RACHEL', hint: 'Execution & Research' },
  { id: 'jessica', label: 'JESSICA', hint: 'Strategy & Control' },
  { id: 'closer', label: 'CLOSER', hint: 'Jessica × Rachel' },
];

export const DAILY_IDENTITY_CHOICES = [
  { id: 'rory', name: 'Rory', line: 'I need to understand.' },
  { id: 'elle', name: 'Elle', line: 'I need to prove I can do it.' },
  { id: 'rachel', name: 'Rachel', line: 'I need to execute.' },
  { id: 'jessica', name: 'Jessica', line: 'I need to take control.' },
  { id: 'closer', name: 'Closer', line: 'I need results today.' },
];

// Exact cropping, brightness, contrast, and role metadata for local uploaded imagery
export const FOCUS_IMAGE_LIBRARY = [
  // RORY — Books, annotated notes, bags, Harvard Book Store, coffee, rewards
  {
    id: 'rory-notes',
    src: '/assets/studio/rory-dial-notes.jpg',
    mode: 'rory',
    role: 'focus-dial',
    label: 'Annotated Notebook & Highlighter Tabs',
    objectPosition: 'center center',
    overlayStrength: 0.42,
    brightness: 0.94,
    contrast: 1.04,
  },
  {
    id: 'rory-corduroy',
    src: '/assets/studio/rory-dial-corduroy.jpg',
    mode: 'rory',
    role: 'focus-dial',
    label: 'Corduroy Bag & Classics with Headphones',
    objectPosition: 'center 42%',
    overlayStrength: 0.44,
    brightness: 0.92,
    contrast: 1.03,
  },
  {
    id: 'rory-messenger',
    src: '/assets/studio/rory-dial-messenger.jpg',
    mode: 'rory',
    role: 'focus-dial',
    label: 'Pride & Prejudice in Leather Satchel',
    objectPosition: 'center center',
    overlayStrength: 0.46,
    brightness: 0.92,
    contrast: 1.04,
  },
  {
    id: 'rory-bookstore',
    src: '/assets/studio/rory-dial-bookstore.jpg',
    mode: 'rory',
    role: 'focus-dial',
    label: 'Harvard Book Store Facade',
    objectPosition: 'center 35%',
    overlayStrength: 0.46,
    brightness: 0.92,
    contrast: 1.05,
  },
  {
    id: 'rory-deskfloor',
    src: '/assets/studio/rory-dial-deskfloor.jpg',
    mode: 'rory',
    role: 'focus-dial',
    label: 'Laptop, Coffee & Study Sheets',
    objectPosition: 'center 55%',
    overlayStrength: 0.44,
    brightness: 0.94,
    contrast: 1.03,
  },
  {
    id: 'rory-hero',
    src: '/assets/focus/moods/rory-books.jpg',
    mode: 'rory',
    role: 'hero',
    label: 'Wuthering Heights, Coffee & Annotated Pages',
    objectPosition: 'center 38%',
    overlayStrength: 0.35,
    brightness: 0.96,
    contrast: 1.02,
  },
  {
    id: 'rory-companion',
    src: '/assets/studio/rory-companion-books.jpg',
    mode: 'rory',
    role: 'companion',
    label: 'Stacks of Books & Coffee Cup',
    objectPosition: 'center 25%',
    overlayStrength: 0.2,
    brightness: 0.98,
    contrast: 1.02,
  },
  {
    id: 'rory-reward-100',
    src: '/assets/studio/rory-reward-100.jpg',
    mode: 'rory',
    role: 'success',
    label: '100/100 Exam Sheet',
    objectPosition: 'center center',
    overlayStrength: 0.15,
    brightness: 1.0,
    contrast: 1.04,
  },
  {
    id: 'rory-reward-97',
    src: '/assets/studio/rory-reward-97.jpg',
    mode: 'rory',
    role: 'success',
    label: 'Outstanding Test 97%',
    objectPosition: 'center center',
    overlayStrength: 0.15,
    brightness: 1.0,
    contrast: 1.04,
  },
  {
    id: 'rory-reward-report',
    src: '/assets/studio/rory-reward-report.jpg',
    mode: 'rory',
    role: 'success',
    label: 'All A Grade Record',
    objectPosition: 'center center',
    overlayStrength: 0.15,
    brightness: 1.0,
    contrast: 1.04,
  },

  // ELLE — Pink planner, law books, library study, Beauty & Brains, 100/100 + graduation
  {
    id: 'elle-planner',
    src: '/assets/studio/elle-dial-planner.jpg',
    mode: 'elle',
    role: 'focus-dial',
    label: 'Pink Heart Gingham Binder & Textbooks',
    objectPosition: 'center center',
    overlayStrength: 0.42,
    brightness: 0.96,
    contrast: 1.02,
  },
  {
    id: 'elle-library',
    src: '/assets/studio/elle-dial-library.jpg',
    mode: 'elle',
    role: 'focus-dial',
    label: 'Elle Studying in Harvard Law Library',
    objectPosition: 'center 25%',
    overlayStrength: 0.44,
    brightness: 0.94,
    contrast: 1.04,
  },
  {
    id: 'elle-campus',
    src: '/assets/studio/elle-dial-campus.jpg',
    mode: 'elle',
    role: 'focus-dial',
    label: 'Carrying Criminal Justice Casebooks',
    objectPosition: 'center 22%',
    overlayStrength: 0.45,
    brightness: 0.96,
    contrast: 1.05,
  },
  {
    id: 'elle-hero',
    src: '/assets/focus/moods/elle-desk.jpg',
    mode: 'elle',
    role: 'hero',
    label: 'Pink Planner, Striped Coffee & Laptop Desk',
    objectPosition: 'center 45%',
    overlayStrength: 0.34,
    brightness: 0.98,
    contrast: 1.02,
  },
  {
    id: 'elle-companion',
    src: '/assets/inspo/elle-beauty-brains.jpg',
    mode: 'elle',
    role: 'companion',
    label: 'Beauty and Brains Whiteboard',
    objectPosition: 'center center',
    overlayStrength: 0.18,
    brightness: 0.98,
    contrast: 1.02,
  },
  {
    id: 'elle-vision-pretty',
    src: '/assets/studio/elle-vision-pretty-hard.jpg',
    mode: 'elle',
    role: 'moodboard',
    label: 'Pretty Girls Study Hard',
    objectPosition: 'center center',
    overlayStrength: 0.12,
    brightness: 1.0,
    contrast: 1.0,
  },
  {
    id: 'elle-reward-grad',
    src: '/assets/studio/elle-reward-grad.jpg',
    mode: 'elle',
    role: 'success',
    label: 'Harvard Graduation Confidence',
    objectPosition: 'center 22%',
    overlayStrength: 0.2,
    brightness: 1.0,
    contrast: 1.03,
  },

  // RACHEL — Binders, files, research desk, laptop, late night study
  {
    id: 'rachel-files',
    src: '/assets/studio/rachel-dial-files.jpg',
    mode: 'rachel',
    role: 'focus-dial',
    label: 'Law Library Stack of Case Files & Binders',
    objectPosition: 'center 22%',
    overlayStrength: 0.44,
    brightness: 0.93,
    contrast: 1.04,
  },
  {
    id: 'rachel-research',
    src: '/assets/studio/rachel-dial-research.jpg',
    mode: 'rachel',
    role: 'focus-dial',
    label: 'Laptop, Candle & Open Legal Notes',
    objectPosition: 'center 35%',
    overlayStrength: 0.44,
    brightness: 0.94,
    contrast: 1.03,
  },
  {
    id: 'rachel-indep',
    src: '/assets/inspo/suits-financially-indep.jpg',
    mode: 'rachel',
    role: 'companion',
    label: 'Polished Workday Poise & Matcha',
    objectPosition: 'center 35%',
    overlayStrength: 0.2,
    brightness: 0.98,
    contrast: 1.02,
  },

  // JESSICA — Executive office, night skyline, architectural poise, I Can & I Will, Financial Independence
  {
    id: 'jessica-office',
    src: '/assets/studio/jessica-dial-office.jpg',
    mode: 'jessica',
    role: 'focus-dial',
    label: 'Architectural Black Oval Executive Desk',
    objectPosition: 'center 42%',
    overlayStrength: 0.46,
    brightness: 0.92,
    contrast: 1.05,
  },
  {
    id: 'jessica-skyline',
    src: '/assets/studio/jessica-dial-skyline.jpg',
    mode: 'jessica',
    role: 'focus-dial',
    label: 'High-Rise Midnight City Skyline',
    objectPosition: 'center 45%',
    overlayStrength: 0.44,
    brightness: 0.88,
    contrast: 1.08,
  },
  {
    id: 'jessica-ican',
    src: '/assets/studio/jessica-vision-ican.jpg',
    mode: 'jessica',
    role: 'moodboard',
    label: 'I Can and I Will',
    objectPosition: 'center 25%',
    overlayStrength: 0.16,
    brightness: 0.98,
    contrast: 1.05,
  },
  {
    id: 'jessica-amex',
    src: '/assets/studio/jessica-vision-amex.jpg',
    mode: 'jessica',
    role: 'moodboard',
    label: 'Financial Independence Outcome',
    objectPosition: 'center center',
    overlayStrength: 0.15,
    brightness: 0.96,
    contrast: 1.04,
  },

  // CLOSER — City at night, executive desk, Dream So Big
  {
    id: 'closer-skyline',
    src: '/assets/focus/moods/suits-skyline.jpg',
    mode: 'closer',
    role: 'focus-dial',
    label: 'High-Rise Balcony & Night Skyline',
    objectPosition: 'center 26%',
    overlayStrength: 0.44,
    brightness: 0.90,
    contrast: 1.06,
  },
  {
    id: 'closer-office',
    src: '/assets/studio/jessica-dial-office.jpg',
    mode: 'closer',
    role: 'focus-dial',
    label: 'Executive Suite After Hours',
    objectPosition: 'center 42%',
    overlayStrength: 0.46,
    brightness: 0.90,
    contrast: 1.05,
  },
  {
    id: 'closer-files',
    src: '/assets/studio/rachel-dial-files.jpg',
    mode: 'closer',
    role: 'focus-dial',
    label: 'High-Stakes Matter Filing',
    objectPosition: 'center 22%',
    overlayStrength: 0.46,
    brightness: 0.90,
    contrast: 1.05,
  },
  {
    id: 'closer-companion',
    src: '/assets/inspo/suits-delusional-dreams.jpg',
    mode: 'closer',
    role: 'companion',
    label: 'Ambitious Results Headline',
    objectPosition: 'center 25%',
    overlayStrength: 0.16,
    brightness: 0.98,
    contrast: 1.03,
  },
];

export const IMAGE_BY_ID = Object.fromEntries(FOCUS_IMAGE_LIBRARY.map((img) => [img.id, img]));

export function getDialImagesForMode(modeId) {
  const safe = STUDY_MODES.includes(modeId) ? modeId : 'elle';
  const list = FOCUS_IMAGE_LIBRARY.filter((i) => i.mode === safe && i.role === 'focus-dial');
  return list.length > 0 ? list : [FOCUS_IMAGE_LIBRARY[0]];
}

export function pickNextDialImageId(modeId, lastImageId = '') {
  const pool = getDialImagesForMode(modeId);
  if (pool.length === 1) return pool[0].id;
  const idx = pool.findIndex((item) => item.id === lastImageId);
  const nextIdx = idx === -1 ? 0 : (idx + 1) % pool.length;
  return pool[nextIdx].id;
}

export function normalizeStudyMood(rawMood, rawEnv = 'default') {
  if (rawMood === 'suits') return { studyMode: 'closer', environmentMode: rawEnv };
  if (rawMood === 'ivy') return { studyMode: 'rory', environmentMode: 'midnight-ivy' };
  const studyMode = STUDY_MODES.includes(rawMood) ? rawMood : 'elle';
  const environmentMode = ENVIRONMENT_MODES.includes(rawEnv) ? rawEnv : 'default';
  return { studyMode, environmentMode };
}

export const MODE_METHODOLOGY = {
  rory: {
    id: 'rory',
    name: 'Rory Gilmore',
    heroTitle: 'THE SCHOLAR',
    heroTag: 'RORY GILMORE · IVY & COFFEE',
    subtitle: 'Read deeply. Know more than the syllabus asks.',
    heroStatus: 'READ · THINK · MASTER',
    dialPaperBg: 'rgba(250, 245, 235, 0.78)',
    dialVeilGradient: 'radial-gradient(circle at 50% 48%, rgba(250, 245, 235, 0.34) 0%, rgba(56, 36, 26, 0.52) 100%)',
    watchEdition: 'CHILTERN · CAL. 01',
    pactLabel: "TODAY'S ACADEMIC PACT",
    pactSubHint: 'Depth, active recall & conceptual mastery',
    timerName: 'LIBRARY BLOCK',
    timerStatusIdle: 'OPEN THE PAGE',
    timerStatusLive: 'CHAPTER IN PROGRESS',
    timerCtaStart: 'Begin Library Block',
    timerCtaResume: 'Return to the Book',
    queueTitle: 'Reading Stack',
    queueMeta: 'Understand · Recall · Test',
    strictTitle: 'LIBRARY SILENCE',
    strictSubtitle: 'You came here to read.',
    collectionName: 'Private Library',
    methodSteps: ['READ', 'CLOSE', 'RECALL', 'EXPLAIN', 'TEST'],
    intentions: ['Understand', 'Memorize', 'Analyze', 'Read', 'Write', 'Recall'],
    completionTitle: 'ACADEMIC PACT COMPLETE',
    completionVerb: 'Shelved',
    successImage: '/assets/studio/rory-dial-bookstore.jpg',
    rewardHighImage: '/assets/studio/rory-reward-100.jpg',
    soundPresets: [
      { id: 'chilton-lib', label: 'Chilton Library', mix: { library: 0.55, rain: 0.32, lofi: 0, cafe: 0, moon: 0 } },
      { id: 'lukes-morn', label: "Luke's Morning", mix: { cafe: 0.48, library: 0.2, lofi: 0, rain: 0, moon: 0 } },
      { id: 'yale-room', label: 'Yale Reading Room', mix: { library: 0.68, lofi: 0, rain: 0, cafe: 0, moon: 0 } },
      { id: 'stars-rain', label: 'Stars Hollow Rain', mix: { rain: 0.62, library: 0.25, lofi: 0, cafe: 0, moon: 0 } },
      { id: 'mid-essay', label: 'Midnight Essay', mix: { rain: 0.4, lofi: 0.22, library: 0.45, cafe: 0, moon: 0 } },
    ],
    collectionItems: [
      { key: 'lib-card', name: 'Sterling Library Card', thresholdMin: 25, desc: 'First completed scholar block' },
      { key: 'fountain-pen', name: 'Brass Fountain Pen', thresholdMin: 90, desc: '90m focused theory study' },
      { key: 'coffee-cup', name: "Luke's Mug", thresholdMin: 180, desc: '3 hours immersed reading' },
      { key: 'annotated-vol', name: 'Margin-Annotated Volume', thresholdMin: 300, desc: '5 hours concept recall' },
      { key: 'desk-lamp', name: 'Green Bankers Lamp', thresholdMin: 480, desc: '8 hours Ivy stamina' },
      { key: 'stacked-books', name: 'Tall Reference Stack', thresholdMin: 720, desc: '12 hours scholar archive' },
    ],
    visionFilters: [
      { src: '/assets/studio/rory-reward-100.jpg', tag: '100/A+', title: 'Exam Mastery Sheet' },
      { src: '/assets/studio/rory-reward-97.jpg', tag: 'MASTER', title: '97% Outstanding Test' },
      { src: '/assets/studio/rory-dial-notes.jpg', tag: 'READ', title: 'Tabbed Monograph' },
      { src: '/assets/studio/rory-dial-bookstore.jpg', tag: 'KNOW', title: 'Harvard Book Store' },
      { src: '/assets/studio/rory-reward-report.jpg', tag: 'DEEP WORK', title: 'Straight-A Ledger' },
    ],
  },

  elle: {
    id: 'elle',
    name: 'Elle Woods',
    heroTitle: 'THE PINK POWERHOUSE',
    heroTag: 'ELLE WOODS · PINK POWER',
    subtitle: 'Confidence gets you started. Preparation makes you undeniable.',
    heroStatus: '179 ENERGY',
    dialPaperBg: 'rgba(255, 250, 248, 0.78)',
    dialVeilGradient: 'radial-gradient(circle at 50% 48%, rgba(255, 245, 248, 0.30) 0%, rgba(164, 58, 102, 0.34) 100%)',
    watchEdition: 'MAISON PEONY · 179',
    pactLabel: "TODAY'S CASE",
    pactSubHint: 'Active practice, error repair & measurable targets',
    timerName: 'CASE PREP',
    timerStatusIdle: 'EXHIBIT A READY',
    timerStatusLive: 'PREPARING CASE',
    timerCtaStart: 'Open Case Prep',
    timerCtaResume: 'Back to the Case',
    queueTitle: 'Case Docket',
    queueMeta: 'Practice · Accuracy Target',
    strictTitle: 'COURT IN SESSION',
    strictSubtitle: 'Objection. Irrelevant tab.',
    collectionName: 'Case Wall',
    methodSteps: ['PRACTICE', 'SCORE', 'DIAGNOSE', 'REPAIR', 'RETEST'],
    intentions: ['Practice Problems', 'PYQ Mock', 'Algorithm Trace', 'Repair Weak Spot', 'Retest'],
    completionTitle: 'CASE CLOSED',
    completionVerb: 'Proved',
    successImage: '/assets/studio/elle-dial-planner.jpg',
    rewardHighImage: '/assets/studio/elle-reward-grad.jpg',
    soundPresets: [
      { id: 'bright-lib', label: 'Bright Law Library', mix: { library: 0.45, cafe: 0.2, lofi: 0, rain: 0, moon: 0 } },
      { id: 'california-cafe', label: 'Sunlit Matcha Café', mix: { cafe: 0.45, lofi: 0.25, rain: 0, library: 0, moon: 0 } },
      { id: 'rhodes-focus', label: 'Polished Piano Mix', mix: { lofi: 0.48, cafe: 0.15, rain: 0, library: 0, moon: 0 } },
      { id: 'harvard-yard', label: 'Quiet Campus Drizzle', mix: { rain: 0.4, cafe: 0.25, lofi: 0, library: 0, moon: 0 } },
    ],
    collectionItems: [
      { key: 'pink-pad', name: 'Pink Legal Pad', thresholdMin: 25, desc: 'First active case block' },
      { key: 'pencil', name: 'Monogram Study Pencil', thresholdMin: 90, desc: '90m problem drills' },
      { key: 'law-vol', name: 'Torts Reference Volume', thresholdMin: 180, desc: '3 hours test prep' },
      { key: 'case-folder', name: 'Ribbon Case Binder', thresholdMin: 300, desc: '5 hours repair & retest' },
      { key: 'court-badge', name: '179 Honors Medallion', thresholdMin: 540, desc: '9 hours high-score stamina' },
      { key: 'diploma', name: 'Law Degree Crest', thresholdMin: 900, desc: '15 hours unstoppable proof' },
    ],
    visionFilters: [
      { src: '/assets/inspo/elle-moodboard.jpg', tag: '179', title: '100/100 Case Prep' },
      { src: '/assets/inspo/elle-beauty-brains.jpg', tag: 'BEAUTY + BRAINS', title: 'Whiteboard Derivation' },
      { src: '/assets/studio/elle-reward-grad.jpg', tag: 'CASE CLOSED', title: 'Have Faith in Yourself' },
      { src: '/assets/studio/elle-dial-planner.jpg', tag: 'PREPARED', title: 'Gingham Law Binder' },
      { src: '/assets/studio/elle-vision-pretty-hard.jpg', tag: 'PROVE IT', title: 'Pretty Girls Study Hard' },
    ],
  },

  rachel: {
    id: 'rachel',
    name: 'Rachel Zane',
    heroTitle: 'THE ASSOCIATE',
    heroTag: 'RACHEL ZANE · MANHATTAN EXECUTION',
    subtitle: 'Be the person they trust with difficult work.',
    heroStatus: 'DETAILS WIN CASES.',
    dialPaperBg: 'rgba(248, 243, 234, 0.78)',
    dialVeilGradient: 'radial-gradient(circle at 50% 48%, rgba(248, 243, 234, 0.34) 0%, rgba(74, 48, 38, 0.56) 100%)',
    watchEdition: 'ZANE · ASSOCIATE',
    pactLabel: "TODAY'S DELIVERABLES",
    pactSubHint: 'Hours are input. Deliverables are output.',
    timerName: 'BILLABLE BLOCK',
    timerStatusIdle: 'MATTER READY',
    timerStatusLive: 'RESEARCH IN PROGRESS',
    timerCtaStart: 'Start Billable Block',
    timerCtaResume: 'Resume Billable',
    queueTitle: 'Assignments',
    queueMeta: 'Deliverable · Case Stage',
    strictTitle: 'BILLABLE HOURS',
    strictSubtitle: "This isn't part of the assignment.",
    collectionName: 'Career Portfolio',
    methodSteps: ['DEFINE', 'RESEARCH', 'PRODUCE', 'REVIEW', 'FILE'],
    intentions: ['Deliverable Build', 'Deep Research', 'Technical Drill', 'Draft Notes', 'File Work'],
    completionTitle: 'WORK FILED',
    completionVerb: 'Filed',
    successImage: '/assets/studio/rachel-dial-files.jpg',
    rewardHighImage: '/assets/studio/rachel-dial-files.jpg',
    soundPresets: [
      { id: 'law-lib', label: 'Associates Research Desk', mix: { library: 0.5, rain: 0.25, lofi: 0, cafe: 0, moon: 0 } },
      { id: 'nyc-office', label: 'Manhattan Rain Glass', mix: { rain: 0.45, lofi: 0.3, library: 0, cafe: 0, moon: 0 } },
      { id: 'morning-latte', label: 'Midtown Espresso Pour', mix: { cafe: 0.42, library: 0.22, lofi: 0, rain: 0, moon: 0 } },
    ],
    collectionItems: [
      { key: 'matter-tab', name: 'Tabbed Legal Brief', thresholdMin: 25, desc: 'First filed deliverable' },
      { key: 'leather-folio', name: 'Camel Leather Folio', thresholdMin: 120, desc: '2 billable hours logged' },
      { key: 'structured-bag', name: 'Structured Tote', thresholdMin: 240, desc: '4 hours research depth' },
      { key: 'lsat-dossier', name: 'Admitted Associate File', thresholdMin: 480, desc: '8 hours consistent delivery' },
      { key: 'senior-seal', name: 'Senior Associate Briefcase', thresholdMin: 780, desc: '13 hours indispensable work' },
    ],
    visionFilters: [
      { src: '/assets/studio/rachel-dial-files.jpg', tag: 'RESEARCH', title: '400-Page Research' },
      { src: '/assets/studio/rachel-dial-research.jpg', tag: 'DELIVER', title: 'Late Desk Notes' },
      { src: '/assets/inspo/suits-financially-indep.jpg', tag: 'INDEPENDENCE', title: 'Poise & Self-Reliance' },
      { src: '/assets/studio/jessica-dial-office.jpg', tag: 'FILED', title: 'Prepared Work Space' },
    ],
  },

  jessica: {
    id: 'jessica',
    name: 'Jessica Pearson',
    heroTitle: 'MANAGING PARTNER MODE',
    heroTag: 'JESSICA PEARSON · EXECUTIVE CONTROL',
    subtitle: 'Your time is expensive. Allocate it accordingly.',
    heroStatus: 'THE FIRM IS OPEN',
    dialPaperBg: 'rgba(248, 244, 238, 0.78)',
    dialVeilGradient: 'radial-gradient(circle at 50% 48%, rgba(248, 244, 238, 0.26) 0%, rgba(36, 18, 26, 0.66) 100%)',
    watchEdition: 'PEARSON · PARTNER',
    pactLabel: "TODAY'S EXECUTION",
    pactSubHint: 'Seven priorities means no priorities. Choose three.',
    timerName: 'EXECUTIVE BLOCK',
    timerStatusIdle: 'MATTER QUEUED',
    timerStatusLive: 'ALLOCATED FOCUS',
    timerCtaStart: 'Begin Executive Block',
    timerCtaResume: 'Return to Work',
    queueTitle: 'The Big Three',
    queueMeta: 'Critical Leverage Only',
    strictTitle: 'ACCESS DENIED',
    strictSubtitle: 'Not a priority.',
    collectionName: 'The Firm',
    methodSteps: ['PRIORITIZE', 'ALLOCATE', 'EXECUTE', 'REVIEW'],
    intentions: ['Big Three Outcome', 'Exam Strategy', 'Architecture', 'High-Value Solve', 'Partner Review'],
    completionTitle: 'EXECUTION COMPLETE',
    completionVerb: 'Closed',
    successImage: '/assets/studio/jessica-dial-office.jpg',
    rewardHighImage: '/assets/studio/jessica-dial-skyline.jpg',
    soundPresets: [
      { id: 'corner-suite', label: 'Corner Office Suite', mix: { lofi: 0.38, library: 0.32, rain: 0, cafe: 0, moon: 0 } },
      { id: 'city-rain', label: 'Skyline Storm Glass', mix: { rain: 0.55, lofi: 0.25, library: 0, cafe: 0, moon: 0 } },
      { id: 'quiet-room', label: 'Executive Composure', mix: { library: 0.4, moon: 0.3, rain: 0, cafe: 0, lofi: 0 } },
    ],
    collectionItems: [
      { key: 'partner-key', name: 'Managing Partner Key', thresholdMin: 45, desc: 'First Big Three closed' },
      { key: 'brass-scale', name: 'Executive Judgment Seal', thresholdMin: 150, desc: '2.5h high-leverage focus' },
      { key: 'manhattan-pass', name: 'Corner Suite Window', thresholdMin: 360, desc: '6 hours calm command' },
      { key: 'partner-wall', name: 'Name on the Wall', thresholdMin: 900, desc: '15 hours executive stamina' },
    ],
    visionFilters: [
      { src: '/assets/studio/jessica-dial-office.jpg', tag: 'THE BIG THREE', title: 'Managing Partner Desk' },
      { src: '/assets/studio/jessica-vision-ican.jpg', tag: 'COMPOSURE', title: 'I Can and I Will' },
      { src: '/assets/studio/jessica-dial-skyline.jpg', tag: 'LEVERAGE', title: 'Above the City' },
      { src: '/assets/studio/jessica-vision-amex.jpg', tag: 'RESULTS', title: 'Earned Autonomy' },
    ],
  },

  closer: {
    id: 'closer',
    name: 'Closer Mode',
    heroTitle: 'CLOSER MODE',
    heroTag: 'JESSICA STRATEGY × RACHEL EXECUTION',
    subtitle: 'Choose what matters. Then close it.',
    heroStatus: 'CLOSING TIME',
    dialPaperBg: 'rgba(246, 240, 232, 0.75)',
    dialVeilGradient: 'radial-gradient(circle at 50% 48%, rgba(246, 240, 232, 0.22) 0%, rgba(28, 18, 22, 0.72) 100%)',
    watchEdition: 'CLOSER · 11:48 PM',
    pactLabel: "TODAY'S MANDATE",
    pactSubHint: 'Critical strategy + concrete deliverable execution',
    timerName: 'CLOSING BLOCK',
    timerStatusIdle: 'MANDATE SET',
    timerStatusLive: 'CLOSING DEADLINE',
    timerCtaStart: 'Start Closing Block',
    timerCtaResume: 'Close the Block',
    queueTitle: 'Closing Docket',
    queueMeta: 'Priority × Deliverable',
    strictTitle: 'CLOSING ROOM',
    strictSubtitle: 'The deadline gets the next hour.',
    collectionName: 'Corner Office',
    methodSteps: ['CHOOSE', 'DEFINE', 'EXECUTE', 'CLOSE'],
    intentions: ['Critical Deadline', 'Exam Crunch', 'Full Unit Closure', 'Delivery Sprint'],
    completionTitle: 'MATTER CLOSED',
    completionVerb: 'Closed',
    successImage: '/assets/studio/closer-dial-skyline.jpg',
    rewardHighImage: '/assets/studio/closer-dial-skyline.jpg',
    soundPresets: [
      { id: 'closer-night', label: '11:48 PM Skyline Glass', mix: { rain: 0.45, lofi: 0.4, moon: 0.2, cafe: 0, library: 0 } },
      { id: 'war-room', label: 'Late-Night War Room', mix: { library: 0.35, rain: 0.35, lofi: 0.25, cafe: 0, moon: 0 } },
    ],
    collectionItems: [
      { key: 'redline-pen', name: 'Closer Redline Pen', thresholdMin: 45, desc: 'First deadline block' },
      { key: 'night-brief', name: 'Midnight Closing Binder', thresholdMin: 180, desc: '3 hours crunch closure' },
      { key: 'tower-key', name: '50th Floor Keycard', thresholdMin: 420, desc: '7 hours high-stakes delivery' },
      { key: 'corner-desk', name: 'Corner Office View', thresholdMin: 840, desc: '14 hours Closer mastery' },
    ],
    visionFilters: [
      { src: '/assets/studio/closer-dial-skyline.jpg', tag: 'EXECUTE', title: 'City Night Crunch' },
      { src: '/assets/inspo/suits-delusional-dreams.jpg', tag: 'RESULTS', title: 'Delusional Ambition' },
      { src: '/assets/studio/rachel-dial-files.jpg', tag: 'DELIVER', title: 'Filed Before Deadline' },
      { src: '/assets/studio/jessica-dial-office.jpg', tag: 'LEVERAGE', title: 'Executive Suite' },
    ],
  },
};

// Mode-authentic contextual Study Companion messages (Section 46)
export function getContextualCompanionCopy(studyMode, context = {}) {
  const { phase = 'idle', distractions = 0, tasksCount = 0, lastAccuracy = null, hasDeliverable = false } = context;
  const isBreak = phase === 'short_break' || phase === 'long_break';
  const isRunning = phase === 'focus' || isBreak;

  if (studyMode === 'rory') {
    if (isBreak) return 'Step back, pour coffee, let what you just read settle into long-term memory.';
    if (distractions >= 2) return 'Return to the page. Ten calm minutes beats restarting.';
    if (isRunning) return 'Read deeply beyond surface bullet points. You will recall this without notes.';
    return tasksCount > 0 ? 'Pick a unit from your Reading Stack and start without ceremony.' : 'Book opens → work begins.';
  }

  if (studyMode === 'elle') {
    if (lastAccuracy !== null && lastAccuracy < 70) {
      return 'Good. Now the weak point is visible — run a 25m Repair Block and retest it.';
    }
    if (isBreak) return 'Stretch, hydrate, reset your posture. Beauty and preparation travel together.';
    if (isRunning) return 'Independent solve mode. Test yourself honestly before checking notes.';
    return 'Practice, score honestly, diagnose any gap, then prove mastery.';
  }

  if (studyMode === 'rachel') {
    if (!hasDeliverable && isRunning) return 'Define what concrete output exists before you spend the rest of this hour.';
    if (isBreak) return 'Reset cleanly. Then review one last detail before filing.';
    if (isRunning) return 'Hours are input; deliverables are output. Find the detail everyone else skipped.';
    return 'Pick an assignment, state the deliverable, and become impossible to replace.';
  }

  if (studyMode === 'jessica') {
    if (distractions >= 2) return 'Regain control of the block. The person who governs their attention governs the room.';
    if (tasksCount > 3) return 'Seven priorities means no priorities. Lock your Big Three and defer the rest.';
    if (isBreak) return 'Protect composure under load. Decisions improve when energy stays deliberate.';
    return 'Decide what moves the needle today, allocate the block, and close it cleanly.';
  }

  // closer mode alternates Jessica strategy + Rachel execution cleanly
  if (tasksCount > 3 && !isRunning) {
    return 'Managing Partner: "Narrow this list to what actually moves the needle first."';
  }
  if (isRunning) {
    return 'Associate: "Every minute is billable toward the deadline deliverable. Finish strong."';
  }
  return 'Choose the critical target like Jessica. Deliver every detail like Rachel.';
}
