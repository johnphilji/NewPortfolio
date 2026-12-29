// Everything you'd want to edit lives here: projects, colours and the timeline.
const gh = 'https://github.com/';

// White keys, C to B. `ink` is the text colour that reads on `color`.
export const white = [
  { note: 'C', color: '#f0402c', ink: '#1a0612', name: 'PyroClass', line: 'What is burning, and is it a problem?',
    text: 'Satellites see heat, not causes. PyroClass takes NASA fire detections over India, adds land and industry data, and sorts forest fires from factories. About 90% accurate on weakly labelled test data, with the reasons shown.',
    by: 'With a team, for a Smart India Hackathon problem', tech: 'XGBoost, SHAP, FastAPI, PostGIS, React',
    img: 'pyroclass.svg', alt: 'Dots across India, each one a satellite heat detection, dense along the north-east and central forests', fit: 'contain',
    cap: '3,600 detections from our training data. Yellow is likely forest fire.', links: [['Code', gh + 'SAnto-spec/pyroclass']] },
  { note: 'D', color: '#ffd21f', ink: '#1a0612', name: 'Swarm AI', line: 'Six agents that read the rulebook',
    text: 'Indian regulators publish new circulars all the time. Six agents watch RBI, SEBI and MCA, compare each new document with company policy, and write up which departments it affects.',
    by: 'With a team, HackArena 2.0', tech: 'LangChain, ChromaDB, FastAPI, Next.js',
    img: 'swarm.webp', alt: 'Swarm AI landing page: The swarm is watching', links: [['Code', gh + 'armaan-syed/Swarm_AI']] },
  { note: 'E', color: '#7fd0ff', ink: '#1a0612', name: 'Secret Santa', line: 'A draw inside a snow globe',
    text: 'We were drawing chits and I picked my own sister, so I built a version where that can’t happen. Cousins join on their phones, the host shakes the globe, and every screen shakes with it. Not even the host can see your match.',
    by: 'Solo, for my cousins', tech: 'JavaScript, Firebase, Firestore rules',
    img: 'santa.webp', alt: 'An opened gift in the snow revealing the name Sam', links: [['Open it', 'https://secret-santa-aab95.web.app'], ['Code', gh + 'johnphilji/Secret-Santa']] },
  { note: 'F', color: '#ff8fc4', ink: '#1a0612', name: 'Hackathon Alert', line: 'Find it before it closes',
    text: 'Hundreds of hackathons from across the web, ranked by what you build and where you live. It drafts your application from a profile that stays on your phone. Free, with no account and no trackers.',
    by: 'Solo', tech: 'JavaScript, GitHub Actions, no dependencies',
    img: 'hackathon-alert.webp', alt: 'Three phone screens: choosing interests, a suggested hackathon, and a list sorted by prize', links: [['Open it', 'https://johnphilji.github.io/Hackathon-Alert/'], ['Code', gh + 'johnphilji/Hackathon-Alert']] },
  { note: 'G', color: '#ff9326', ink: '#1a0612', name: 'AutoTrader AI', line: 'Trading ideas, tested in plain English',
    text: 'Type “buy when the price crosses the 50-day average”. Six agents turn it into rules, test it on past market data, try to improve it, and show both versions side by side.',
    by: 'Hackathon build', tech: 'Python, FastAPI, Gemini, Yahoo Finance data',
    img: 'autotrader.webp', alt: 'AutoTrader AI panel with a strategy typed in and the agent pipeline below', links: [['Code', gh + 'johnphilji/Sunhacks']] },
  { note: 'A', color: '#8cf0ae', ink: '#1a0612', name: 'ASHA Saathi', line: 'Voice notes that become health records',
    text: 'The app from the top of this page. It hears “56 kilos, no, 54 kilos” and saves 54. Here is the pregnancy register it fills in, ready to copy into the paper one.',
    by: 'Solo, Scaler × Wispr Flow finale', tech: 'Next.js, TypeScript, Vosk, IndexedDB, Supabase',
    img: 'asha-register.webp', alt: 'Pregnancy register in Hindi with two demo patients', links: [['Try the app', 'https://wispr-flow-hackathon.vercel.app'], ['Code', gh + 'johnphilji/Wispr_flow_Hackathon']] },
  { note: 'B', color: '#4a6bff', ink: '#ffffff', name: 'Responsible AI', line: 'A loan decision that explains itself',
    text: 'The same loan application goes to a black-box model and to a scorecard that shows its working. A fairness check then flips details like gender or location to see if the answer changes.',
    by: 'Alongside my published paper', tech: 'Python, FastAPI, scikit-learn, Gemini',
    img: 'responsible-ai.webp', alt: 'Loan form beside a black-box model that says declined and a scorecard engine', links: [['Code', gh + 'johnphilji/Responsible-AI']] },
];

// Black keys. `after` is the white key each one sits next to.
export const black = [
  { note: 'C♯', after: 'C', color: '#b06bff', name: 'Dark Data Detective', text: 'A desktop app that scans your folders, finds duplicates and forgotten files, scores the risk, and says what to keep, archive or delete.', tech: 'Electron, React, FastAPI', by: 'With a team', links: [['Code', gh + 'armaan-syed/Dark-Data-Detective']] },
  { note: 'D♯', after: 'D', color: '#9fc3d6', name: 'Rocket telemetry', text: 'Motion, pressure and temperature readings from an ESP32 board, for the CRCE Rocket Team.', tech: 'ESP32, MPU6050, BMP180', by: 'CRCE Rocket Team', links: [] },
  { note: 'F♯', after: 'F', color: '#3fb8ff', name: 'Patchwork', text: 'Click any part of a website, say what to change, and get a reviewed code edit on its own Git branch. An eight-hour hackathon build.', tech: 'React, Node.js, Git, LLMs', by: 'With StrawHats, GDG Bit N Build', links: [['Code', gh + 'johnphilji/StrawHats_college_round']] },
  { note: 'G♯', after: 'G', color: '#d68bff', name: 'TaxWise', text: 'Upload a bank statement and compare India’s old and new tax regimes, with deductions worked out and tips for your credit score.', tech: 'React, FastAPI, Python', by: 'With StrawHats, BitNBuild 2025', links: [['Code', gh + 'chrisFernandes-590/BitNBuild-25_StrawHats']] },
  { note: 'A♯', after: 'A', color: '#ff9aa8', name: 'EduAchieve', text: 'Mock law exams that feel like the real computer-based test: timed papers, marking, solutions, payments and a full admin side.', tech: 'Next.js, Node.js, Prisma, Razorpay', by: 'Demo build', links: [['Code', gh + 'johnphilji/Law-Mock-Test-Demo']] },
];

// `step` is the height on the staff: 0 is the bottom line, each step is one line or space.
export const story = [
  { when: '2022', what: 'Finishes Class 10', more: 'Nazareth Convent High School, Mumbai', step: 0, midi: 64 },
  { when: '2024', what: 'Finishes Class 12', more: 'Allen Institute, Mumbai', step: 2, midi: 67 },
  { when: '2024', what: 'Grade 8 Keyboard', more: 'Trinity College London', step: 5, midi: 72, color: '#ff5fa8' },
  { when: 'Aug 2024', what: 'Starts computer engineering', more: 'Fr. Conceicao Rodrigues College of Engineering', step: 4, midi: 71 },
  { when: 'Sept 2025', what: 'Joins the Rocket Team council', more: 'Later runs “Simulate Life on Mars”', step: 2, midi: 67 },
  { when: 'Sept 2025', what: 'Builds TaxWise with StrawHats', more: 'BitNBuild hackathon', step: 3, midi: 69 },
  { when: 'Apr 2026', what: '5th at SunHacks 2K26', more: 'National agentic AI hackathon, Nashik', step: 6, midi: 74, color: '#ff9326' },
  { when: '2026', what: 'Publishes a paper on responsible AI', more: 'IJERT', step: 5, midi: 72, color: '#4a6bff' },
  { when: 'Oct 2026', what: 'Google Cloud Engineering Certificate', more: 'Cloud Career Launchpad', step: 4, midi: 71 },
  { when: 'Dec 2026', what: 'Solo to the Scaler × Wispr Flow finale', more: 'Top 500 teams, from about 1,00,000 registrations', step: 8, midi: 77, color: '#1fa463' },
  { when: 'Dec 2026', what: 'IT intern at VDA Infosolutions', more: 'Until January 2027', step: 7, midi: 76 },
  { when: 'May 2028', what: 'Graduates', more: 'Still being written', step: 9, midi: 79, open: true },
];

// One colour per semitone, C to B, used by the 3D piano.
export const noteColors = ['#f0402c', '#b06bff', '#ffd21f', '#9fc3d6', '#7fd0ff', '#ff8fc4', '#3fb8ff', '#ff9326', '#d68bff', '#8cf0ae', '#ff9aa8', '#4a6bff'];
