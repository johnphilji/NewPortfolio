// Everything you'd want to edit lives here: projects, colours and the timeline.
const gh = 'https://github.com/';

export const projects = [
  { name: 'Swarm AI', color: '#ffd21f', line: 'Six agents that read the rulebook',
    text: 'Watches RBI, SEBI and MCA for new circulars, compares each one with company policy, and reports which departments it affects.',
    by: 'Team, HackArena 2.0', tech: 'LangChain, ChromaDB, FastAPI, Next.js',
    img: 'swarm.webp', alt: 'Swarm AI landing page: The swarm is watching', links: [['Code', gh + 'armaan-syed/Swarm_AI']] },
  { name: 'PyroClass', color: '#f0402c', line: 'Forest fire, or factory?',
    text: 'Sorts NASA heat detections over India into wildfires and industrial sites, and shows its reasons. About 90% accurate on weakly labelled test data.',
    by: 'Team, Smart India Hackathon problem', tech: 'XGBoost, SHAP, FastAPI, PostGIS, React',
    img: 'pyroclass.svg', alt: 'Dots across India, each one a satellite heat detection, dense along the north-east and central forests', fit: 'whole', links: [['Code', gh + 'SAnto-spec/pyroclass']] },
  { name: 'AutoTrader AI', color: '#ff9326', line: 'Trading ideas, tested in plain English',
    text: 'Type a strategy as a sentence. Six agents turn it into rules, test it on past market data, and show an improved version beside it.',
    by: 'Hackathon build', tech: 'Python, FastAPI, Gemini, Yahoo Finance data',
    img: 'autotrader.webp', alt: 'AutoTrader AI panel with a strategy typed in and the agent pipeline below', links: [['Code', gh + 'johnphilji/Sunhacks']] },
  { name: 'Responsible AI', color: '#4a6bff', line: 'A loan decision that explains itself',
    text: 'Runs one application through a black-box model and a readable scorecard, then changes details like gender or location to check for bias.',
    by: 'Alongside my published paper', tech: 'Python, FastAPI, scikit-learn, Gemini',
    img: 'responsible-ai.webp', alt: 'Loan form beside a black-box model that says declined and a scorecard engine', links: [['Code', gh + 'johnphilji/Responsible-AI']] },
  { name: 'Hackathon Alert', color: '#fe9eca', line: 'The right hackathon, before it closes',
    text: 'Collects hundreds of hackathons, ranks them by what you build and where you live, and drafts your application. No account, no trackers.',
    by: 'Solo', tech: 'JavaScript, GitHub Actions',
    img: 'hackathon-alert.webp', alt: 'Three phone screens: choosing interests, a suggested hackathon, and a list sorted by prize', fit: 'full', links: [['Open it', 'https://johnphilji.github.io/Hackathon-Alert/'], ['Code', gh + 'johnphilji/Hackathon-Alert']] },
  { name: 'Secret Santa', color: '#7fd0ff', line: 'A fair draw for a big family',
    text: 'Cousins join on their phones, the host shakes a snow globe, and everyone gets a match that only they can see.',
    by: 'Solo', tech: 'JavaScript, Firebase, Firestore rules',
    img: 'santa.webp', alt: 'An opened gift in the snow revealing the name Sam', fit: 'middle', links: [['Open it', 'https://secret-santa-aab95.web.app'], ['Code', gh + 'johnphilji/Secret-Santa']] },
];

export const more = [
  { name: 'Dark Data Detective', text: 'Finds duplicate and forgotten files, scores the risk, and says what to keep, archive or delete.', tech: 'Electron, React, FastAPI', link: gh + 'armaan-syed/Dark-Data-Detective' },
  { name: 'Patchwork', text: 'Click any part of a website, say what to change, and get a reviewed code edit on its own branch.', tech: 'React, Node.js, LLMs', link: gh + 'johnphilji/StrawHats_college_round' },
  { name: 'TaxWise', text: 'Reads a bank statement and compares India’s old and new tax regimes, with deductions worked out.', tech: 'React, FastAPI', link: gh + 'chrisFernandes-590/BitNBuild-25_StrawHats' },
  { name: 'EduAchieve', text: 'Mock law exams that feel like the real computer-based test, with marking, payments and an admin side.', tech: 'Next.js, Prisma, Razorpay', link: gh + 'johnphilji/Law-Mock-Test-Demo' },
];

// `step` is the height on the staff: 0 is the bottom line, each step is one line or space.
export const story = [
  { when: 'Aug 2024', what: 'Starts computer engineering', more: 'Fr. Conceicao Rodrigues College of Engineering', step: 0 },
  { when: 'Sept 2025', what: 'Joins the Rocket Team council', more: 'Later runs “Simulate Life on Mars”', step: 2 },
  { when: 'Apr 2026', what: '5th at SunHacks 2K26', more: 'National agentic AI hackathon, Nashik', step: 5, color: '#e8590c' },
  { when: '2026', what: 'Publishes on responsible AI', more: 'IJERT', step: 4, color: '#3454e6' },
  { when: 'Oct 2026', what: 'Google Cloud certificate', more: 'Cloud Career Launchpad', step: 3 },
  { when: 'Dec 2026', what: 'Wispr Flow hackathon finale, solo', more: 'With Scaler. Top 500 teams, from about 1,00,000 registrations', step: 8, color: '#0a7a4c' },
  { when: 'Dec 2026', what: 'IT intern, VDA Infosolutions', more: 'Until January 2027', step: 6 },
];

// One colour per semitone, C to B, used by the 3D piano.
export const noteColors = ['#f0402c', '#b06bff', '#ffd21f', '#9fc3d6', '#7fd0ff', '#ff8fc4', '#3fb8ff', '#ff9326', '#d68bff', '#8cf0ae', '#ff9aa8', '#4a6bff'];
