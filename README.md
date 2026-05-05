# InterviewAI — AI-Powered Interview Practice Tool

Practice job interviews with AI-generated questions, instant feedback, and a full suite of tools to sharpen your skills: countdown timer, free-form question navigation, skip-and-return flow, retry weak answers, and a rich results screen.

## Features

- **Tailored Questions** — 10 questions per session (60% technical, 40% behavioral) matched to your role, level, and skills
- **Dual AI Providers** — choose between Google Gemini 2.0 Flash or Anthropic Claude Sonnet 4 per session
- **Instant AI Feedback** — score out of 10, strengths, areas to improve, and an ideal answer for every response
- **Countdown Timer** — optional per-question timer (1–5 min) with color-coded urgency states; auto-skips on expiry
- **Question Navigator** — sidebar showing all questions with live status indicators; jump to any question at any time
- **Skip and Return** — skip hard questions and come back later; "Retry Skipped" shortcut on the results screen
- **Retry Weak Answers** — revise any answer after seeing feedback; AI re-evaluates and updates your score
- **Rich Results Screen** — expandable per-question breakdown with color-coded scores, answered/skipped counts, and average score
- **Session Tracking** — all sessions and answers saved to PostgreSQL
- **History Dashboard** — review past sessions with expandable question/feedback view and a score-over-time chart
- **Progress Stats** — total sessions, answers, average score, most practiced role

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router v6, Recharts, Axios |
| Backend | Node.js, Express, express-validator, Helmet, Morgan |
| Database | PostgreSQL (via `pg` Pool) |
| AI | Google Gemini 2.0 Flash · Anthropic Claude Sonnet 4 |
| Testing | Vitest, React Testing Library, fast-check (property-based) |

## Project Structure

```
interview-prep/
├── backend/
│   ├── src/
│   │   ├── config/database.js        # pg Pool + table init
│   │   ├── services/
│   │   │   ├── aiService.js          # provider abstraction
│   │   │   ├── geminiService.js      # Gemini API calls
│   │   │   └── claudeService.js      # Claude API calls
│   │   ├── controllers/              # business logic
│   │   ├── routes/                   # Express routers
│   │   ├── middleware/errorHandler.js
│   │   └── index.js                  # app entry point
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── CountdownTimer.jsx    # per-question countdown with progress bar
│   │   │   ├── QuestionNavigator.jsx # question status sidebar
│   │   │   ├── ResultsScreen.jsx     # rich session-complete screen
│   │   │   ├── Navbar.jsx
│   │   │   ├── LoadingSpinner.jsx
│   │   │   ├── ProgressDashboard.jsx
│   │   │   └── SessionHistory.jsx
│   │   ├── hooks/
│   │   │   └── useCountdownTimer.js  # interval-based countdown hook
│   │   ├── pages/
│   │   │   ├── Interview.jsx         # main session state machine
│   │   │   ├── Home.jsx
│   │   │   └── History.jsx
│   │   ├── services/api.js           # Axios API layer
│   │   ├── utils/
│   │   │   ├── timerUtils.js         # formatTime, getTimerColorState
│   │   │   └── sessionUtils.js       # skip logic, score helpers
│   │   ├── __tests__/               # Vitest + fast-check test suite
│   │   ├── App.jsx
│   │   └── index.css
│   ├── index.html
│   └── vite.config.js
├── .env.example
├── .gitignore
├── setup.bat
└── README.md
```

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- At least one AI provider API key:
  - Google Gemini: [aistudio.google.com](https://aistudio.google.com)
  - Anthropic Claude: [console.anthropic.com](https://console.anthropic.com)

### 1. Run setup

```bat
setup.bat
```

Or manually:

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure environment

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:

```env
GEMINI_API_KEY=AIza...
ANTHROPIC_API_KEY=sk-ant-...
DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/interview_prep
PORT=5000
NODE_ENV=development
```

Both keys are optional — you only need the key for the provider you want to use.

### 3. Create the database

```sql
CREATE DATABASE interview_prep;
```

Tables are created automatically on first backend start.

### 4. Start the servers

**Backend** (terminal 1):
```bash
cd backend
npm run dev
```

**Frontend** (terminal 2):
```bash
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Running Tests

```bash
cd frontend
npm test          # run all tests once
npm run test:ui   # open Vitest UI in browser
```

The test suite covers pure utility functions and React components using Vitest + React Testing Library. Property-based tests use [fast-check](https://github.com/dubzzz/fast-check) to verify correctness properties across hundreds of generated inputs.

## API Reference

| Method | Path | Description |
|---|---|---|
| POST | `/api/sessions` | Create a new session |
| GET | `/api/sessions` | List all sessions |
| GET | `/api/sessions/:id` | Get session with questions and answers |
| PUT | `/api/sessions/:id/complete` | Mark session complete, persist average score |
| POST | `/api/questions/generate` | Generate questions via AI provider |
| GET | `/api/questions/session/:id` | Get questions for a session |
| POST | `/api/answers` | Submit or retry an answer for AI evaluation |
| GET | `/api/stats` | Overall progress stats |
| GET | `/api/stats/history` | Score history for chart |
| GET | `/api/stats/topics` | All tracked topics |
| GET | `/api/health` | Health check |

## Security

- AI provider API keys are only used server-side — never sent to the browser
- Input validation via `express-validator` on all routes
- `helmet` sets secure HTTP headers
- CORS configured for localhost in development
