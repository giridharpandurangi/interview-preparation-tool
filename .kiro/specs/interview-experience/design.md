# Design Document: Interview Experience Enhancements

## Overview

This document describes the technical design for enhancing the InterviewAI interview practice flow. The current flow is strictly linear — users answer questions sequentially, receive feedback after each, and see a minimal summary at the end. The enhancements add:

1. **Countdown Timer** — configurable per-question timer with color-coded urgency states and auto-skip on expiry
2. **Question Navigator** — a sidebar/panel showing all questions with live status indicators, enabling free navigation
3. **Skip and Return** — non-linear question flow where skipped questions can be answered later
4. **Retry Weak Answers** — ability to revise an answer after seeing feedback, with AI re-evaluation
5. **Rich Results Screen** — expandable per-question breakdown with color-coded scores and a "Retry Skipped" shortcut

All changes are confined to the React frontend (`Interview.jsx` and new components) and minor backend additions. The existing PostgreSQL schema, AI service abstraction, and Express API routes require only small, backward-compatible changes.

---

## Architecture

The feature is primarily a frontend concern. The existing `Interview.jsx` orchestrates all session state; this design extends that state machine rather than replacing it.

```mermaid
graph TD
    subgraph Frontend
        Setup[SetupForm]
        QPanel[QuestionPanel]
        FPanel[FeedbackPanel]
        Done[ResultsScreen]
        Nav[QuestionNavigator]
        Timer[CountdownTimer]
    end

    subgraph Backend
        AC[answerController]
        SC[sessionController]
        AI[aiService]
        DB[(PostgreSQL)]
    end

    Setup -->|createSession + generateQuestions| SC
    QPanel -->|submitAnswer| AC
    AC -->|evaluateAnswer| AI
    AC -->|upsert answers| DB
    Done -->|completeSession| SC
    SC -->|UPDATE sessions| DB

    Nav -.->|onNavigate| QPanel
    Nav -.->|onNavigate| FPanel
    Timer -.->|onExpire → skip| QPanel
```

### State Machine

The `Interview` page manages a step enum. The new design adds a `RETRY_SKIPPED` mode but keeps the same four primary steps:

```
SETUP → QUESTION ⇄ FEEDBACK → DONE
                ↑                ↓
                └── RETRY_SKIPPED ┘
```

- `QUESTION` and `FEEDBACK` are now freely navigable via `QuestionNavigator`.
- `DONE` gains a "Retry Skipped" path that re-enters `QUESTION` with a filtered question set.

---

## Components and Interfaces

### New Components

#### `CountdownTimer`

A self-contained display component. It receives the remaining seconds as a prop and derives its color state from a pure helper function.

```jsx
// Props
{
  secondsRemaining: number,   // current countdown value
  totalSeconds: number,       // configured duration (for progress bar)
  isRunning: boolean,
}
```

Color state logic is extracted into a pure function so it can be unit-tested independently:

```js
// Returns 'neutral' | 'warning' | 'critical'
function getTimerColorState(secondsRemaining) {
  if (secondsRemaining <= 10) return 'critical';   // red
  if (secondsRemaining <= 30) return 'warning';    // amber
  return 'neutral';
}
```

Time formatting is also a pure function:

```js
// Returns "MM:SS" string
function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
```

The timer tick is managed by a `useCountdownTimer` custom hook in `Interview.jsx` using `setInterval` inside a `useEffect`. The hook exposes `{ secondsRemaining, isRunning, start, stop, reset }`.

#### `QuestionNavigator`

A vertical list of question status pills, rendered alongside the question/feedback panels.

```jsx
// Props
{
  questions: Array<{ id, question_text, order_number }>,
  statuses: Array<'unanswered' | 'answered' | 'skipped' | 'current'>,
  currentIndex: number,
  onNavigate: (index: number) => void,
}
```

Visual treatment per status:

| Status      | Color / Style                        |
|-------------|--------------------------------------|
| `current`   | Primary accent border, bold text     |
| `answered`  | Green background tint, checkmark     |
| `skipped`   | Amber background tint, dash icon     |
| `unanswered`| Default border, muted text           |

#### `ResultsScreen` (replaces `DoneScreen`)

Replaces the existing minimal `DoneScreen`. Adds:
- Average score display (existing)
- Answered / Skipped / Total counts
- Expandable per-question accordion list
- "Retry Skipped Questions" button (conditional)

```jsx
// Props
{
  session: object,
  questions: Array,
  questionStatuses: Array<'answered' | 'skipped'>,
  feedbacks: Map<questionId, feedbackObject>,
  onRestart: () => void,
  onRetrySkipped: () => void,
}
```

### Modified Components

#### `SetupForm`

Adds a **Time Limit** selector to the existing form:

```jsx
// New field in form state
timerDuration: null | 60 | 120 | 180 | 300  // seconds; null = "None"
```

Options rendered as a `<select>` or button group: None, 1 min, 2 min, 3 min, 5 min.

#### `QuestionPanel`

- Receives `initialAnswer` prop (string) for pre-populating retry flow.
- Renders `CountdownTimer` above the question card when `timerDuration` is set.
- Timer expiry calls `onSkip()` automatically.

#### `FeedbackPanel`

- Always renders a **Retry Answer** button (requirements 4.1 and 4.2 both require it regardless of score).
- Retry button calls `onRetry(previousAnswerText)`.

### State Shape in `Interview.jsx`

The main component's state is extended:

```js
// Existing
const [step, setStep] = useState(STEPS.SETUP);
const [session, setSession] = useState(null);
const [questions, setQuestions] = useState([]);
const [currentIdx, setCurrentIdx] = useState(0);
const [formData, setFormData] = useState(null);

// New / changed
const [questionStatuses, setQuestionStatuses] = useState([]);
// Array<'unanswered' | 'answered' | 'skipped'>, indexed by question position

const [feedbacks, setFeedbacks] = useState({});
// Map of questionId → { score, feedback_good, feedback_missing, ideal_answer, answer_text }

const [timerDuration, setTimerDuration] = useState(null);
// null | 60 | 120 | 180 | 300 (seconds)

const [retrySkippedMode, setRetrySkippedMode] = useState(false);
// When true, navigator only shows skipped questions
```

The old `answered[]` boolean array and `scores[]` array are replaced by `questionStatuses` and `feedbacks` map, which carry richer per-question state.

---

## Data Models

### Frontend State

No new API endpoints are required. The existing `submitAnswer` endpoint already performs an upsert (UPDATE if answer exists, INSERT otherwise), so retry is handled transparently.

The `feedbacks` map is keyed by `question.id` and stores the full feedback object returned by `POST /api/answers`:

```js
{
  [questionId]: {
    answer_text: string,
    score: number,          // 1–10
    feedback_good: string,
    feedback_missing: string,
    ideal_answer: string,
  }
}
```

### Backend — No Schema Changes Required

The existing schema supports all requirements:

- `answers` table already has `answer_text`, `score`, `feedback_good`, `feedback_missing`, `ideal_answer`.
- `answerController.submitAnswer` already upserts — a retry simply calls the same endpoint.
- `sessionController.completeSession` already computes `AVG(score)` from the `answers` table, so it naturally uses the latest score after a retry.

The only backend change needed is to the `completeSession` endpoint: it must also persist a `skipped_questions` count. This requires a small schema addition:

```sql
-- Migration: add skipped_questions column to sessions
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS skipped_questions INTEGER DEFAULT 0;
```

And the `completeSession` controller is updated to compute and store this count:

```js
const skippedResult = await pool.query(
  `SELECT COUNT(*) AS skipped
   FROM questions q
   LEFT JOIN answers a ON a.question_id = q.id
   WHERE q.session_id = $1 AND a.id IS NULL`,
  [id]
);
```

### `getSessionById` Response

The existing `getSessionById` already joins questions with answers, so the `ResultsScreen` can be populated from a single API call when viewing history. No changes needed.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Timer color state is determined solely by remaining seconds

*For any* integer value of `secondsRemaining`, `getTimerColorState(secondsRemaining)` returns `'critical'` when `secondsRemaining ≤ 10`, `'warning'` when `secondsRemaining` is in `[11, 30]`, and `'neutral'` when `secondsRemaining > 30`. The three ranges are exhaustive and mutually exclusive.

**Validates: Requirements 1.3, 1.4, 1.5**

---

### Property 2: Time formatting produces valid MM:SS strings

*For any* non-negative integer `totalSeconds` in the range `[0, 3599]`, `formatTime(totalSeconds)` returns a string matching the pattern `^\d{2}:\d{2}$` where the minutes component equals `Math.floor(totalSeconds / 60)` and the seconds component equals `totalSeconds % 60`.

**Validates: Requirements 1.1**

---

### Property 3: QuestionNavigator renders exactly one entry per question

*For any* array of N questions passed to `QuestionNavigator`, the component renders exactly N clickable entries, and clicking entry at index `i` invokes `onNavigate(i)`.

**Validates: Requirements 2.1, 2.3**

---

### Property 4: QuestionNavigator status-to-style mapping is injective

*For any* question with a status value in `{current, answered, skipped, unanswered}`, the rendered entry has a CSS class or data attribute that uniquely identifies that status — no two distinct statuses produce the same visual class.

**Validates: Requirements 2.2, 3.5**

---

### Property 5: Skip advances to the next unanswered question

*For any* session state (array of question statuses and a current index), calling the skip handler marks the current question as `'skipped'` and sets `currentIdx` to the lowest index `j > currentIdx` where `questionStatuses[j] === 'unanswered'`, or transitions to `DONE` if no such `j` exists.

**Validates: Requirements 3.1, 3.2**

---

### Property 6: Submitting an answer to a skipped question transitions its status to answered

*For any* question index `i` where `questionStatuses[i] === 'skipped'`, successfully submitting an answer sets `questionStatuses[i]` to `'answered'` and stores the feedback in `feedbacks[questions[i].id]`.

**Validates: Requirements 3.4**

---

### Property 7: Retry Answer button is always present in FeedbackPanel

*For any* feedback object with a score in `[1, 10]`, `FeedbackPanel` renders a "Retry Answer" button regardless of the score value.

**Validates: Requirements 4.1, 4.2**

---

### Property 8: Session results use the most recent score per question

*For any* `feedbacks` map where some questions have been retried (i.e., their feedback was overwritten), the average score displayed on `ResultsScreen` equals the arithmetic mean of the most recent score for each answered question.

**Validates: Requirements 4.6, 5.1**

---

### Property 9: Results screen counts are consistent

*For any* completed session state, the counts displayed on `ResultsScreen` satisfy: `answered + skipped === total`, and `total === questions.length`.

**Validates: Requirements 5.2**

---

### Property 10: Per-question breakdown renders all questions

*For any* array of N questions, `ResultsScreen` renders exactly N entries in the breakdown list, each containing the question text, a status indicator, and (for answered questions) the score.

**Validates: Requirements 5.3**

---

### Property 11: Score color classification is correct and exhaustive

*For any* integer score in `[1, 10]`, `getScoreColorClass(score)` returns `'green'` for scores `≥ 8`, `'amber'` for scores in `[5, 7]`, and `'red'` for scores `< 5`. The three ranges are exhaustive and mutually exclusive.

**Validates: Requirements 5.6**

---

### Property 12: "Retry Skipped" button visibility matches skipped count

*For any* session completion state, `ResultsScreen` renders the "Retry Skipped Questions" button if and only if the count of questions with status `'skipped'` is greater than zero.

**Validates: Requirements 5.5**

---

### Property 13: Timer resets to full duration on navigation to skipped question

*For any* configured `timerDuration` (non-null) and any question index `i` where `questionStatuses[i] === 'skipped'`, navigating to question `i` resets `secondsRemaining` to `timerDuration`.

**Validates: Requirements 1.8**

---

## Error Handling

### Timer Edge Cases

- If `timerDuration` is `null` (None selected), the `CountdownTimer` component is not rendered and no interval is started.
- If the user submits an answer while the timer is in its final second, the submit handler calls `stop()` on the timer hook before the interval fires, preventing a race condition where both submit and auto-skip fire.
- The `useCountdownTimer` hook cleans up its interval in the `useEffect` return function to prevent memory leaks on unmount.

### Navigation State Consistency

- Navigating to an answered question while in `FEEDBACK` step: the `currentFeedback` is sourced from `feedbacks[question.id]` rather than transient state, so it is always available.
- Navigating away from a question mid-answer: the answer text is local to `QuestionPanel` state and is intentionally discarded on navigation (the user has not submitted). This is consistent with the existing behavior.
- If `onRetrySkipped` is called but there are no skipped questions (e.g., race condition), the handler is a no-op and the user remains on the results screen.

### Backend Answer Upsert

- The existing `answerController` already handles the upsert case. If a retry submission fails (network error, AI timeout), the previous answer and score remain intact in the database. The frontend shows the error inline and keeps the user on the question view.
- The `answered_questions` counter on the `sessions` table is only incremented on the first answer (INSERT path), not on retries (UPDATE path). This is already correctly implemented.

### Session Completion

- `completeSession` is called once when the user reaches `ResultsScreen`. If it fails, the results are still displayed from frontend state — the failure is non-critical and logged but not surfaced as a blocking error (matching existing behavior).

---

## Testing Strategy

### Unit Tests (Vitest + React Testing Library)

The project uses Vite, so **Vitest** is the natural test runner. React Testing Library handles component rendering.

**Pure function tests** (fast, no rendering needed):

- `getTimerColorState(seconds)` — boundary values and ranges
- `formatTime(seconds)` — format correctness across full range
- `getScoreColorClass(score)` — boundary values 4/5, 7/8
- Skip navigation logic — `findNextUnanswered(statuses, currentIdx)`
- Session average calculation — `computeSessionAverage(feedbacks, questionStatuses)`

**Component tests** (React Testing Library):

- `CountdownTimer` renders correct time string and applies correct color class
- `QuestionNavigator` renders N entries for N questions, applies correct status classes, fires `onNavigate` on click
- `FeedbackPanel` always renders Retry button; renders all feedback sections when data is present
- `ResultsScreen` shows correct counts, renders breakdown, conditionally shows Retry Skipped button, expands feedback on click
- `SetupForm` includes timer duration selector with correct options

### Property-Based Tests (fast-check)

**fast-check** is the standard property-based testing library for JavaScript/TypeScript. Install with:

```
npm install --save-dev fast-check
```

Each property test runs a minimum of **100 iterations**. Tests are tagged with a comment referencing the design property.

**Property 1 — Timer color state exhaustiveness:**
```js
// Feature: interview-experience, Property 1: timer color state is determined solely by remaining seconds
fc.assert(fc.property(fc.integer({ min: 0, max: 3600 }), (s) => {
  const state = getTimerColorState(s);
  if (s <= 10) return state === 'critical';
  if (s <= 30) return state === 'warning';
  return state === 'neutral';
}), { numRuns: 100 });
```

**Property 2 — Time formatting:**
```js
// Feature: interview-experience, Property 2: time formatting produces valid MM:SS strings
fc.assert(fc.property(fc.integer({ min: 0, max: 3599 }), (s) => {
  const result = formatTime(s);
  return /^\d{2}:\d{2}$/.test(result) &&
    parseInt(result.split(':')[0]) === Math.floor(s / 60) &&
    parseInt(result.split(':')[1]) === s % 60;
}), { numRuns: 100 });
```

**Property 3 — Navigator entry count and click handler:**
```js
// Feature: interview-experience, Property 3: QuestionNavigator renders exactly one entry per question
fc.assert(fc.property(fc.array(fc.record({ id: fc.integer(), question_text: fc.string() }), { minLength: 1, maxLength: 20 }), (questions) => {
  const { getAllByRole } = render(<QuestionNavigator questions={questions} statuses={...} onNavigate={jest.fn()} />);
  return getAllByRole('button').length === questions.length;
}), { numRuns: 100 });
```

**Property 5 — Skip advances to next unanswered:**
```js
// Feature: interview-experience, Property 5: skip advances to the next unanswered question
fc.assert(fc.property(
  fc.array(fc.constantFrom('unanswered', 'answered', 'skipped'), { minLength: 1, maxLength: 10 }),
  fc.integer({ min: 0 }).filter((i, ctx) => i < ctx.statuses.length),
  (statuses, currentIdx) => {
    const result = computeSkipTarget(statuses, currentIdx);
    const nextUnanswered = statuses.findIndex((s, i) => i > currentIdx && s === 'unanswered');
    return nextUnanswered === -1 ? result === 'DONE' : result === nextUnanswered;
  }
), { numRuns: 100 });
```

**Property 7 — Retry button always present:**
```js
// Feature: interview-experience, Property 7: Retry Answer button is always present in FeedbackPanel
fc.assert(fc.property(fc.integer({ min: 1, max: 10 }), (score) => {
  const { getByText } = render(<FeedbackPanel feedback={{ score, feedback_good: '', feedback_missing: '', ideal_answer: '' }} onRetry={jest.fn()} onNext={jest.fn()} />);
  return !!getByText(/retry answer/i);
}), { numRuns: 100 });
```

**Property 8 — Session average uses most recent scores:**
```js
// Feature: interview-experience, Property 8: session results use the most recent score per question
fc.assert(fc.property(
  fc.array(fc.integer({ min: 1, max: 10 }), { minLength: 1, maxLength: 10 }),
  (scores) => {
    const feedbacks = Object.fromEntries(scores.map((s, i) => [i, { score: s }]));
    const statuses = scores.map(() => 'answered');
    const avg = computeSessionAverage(feedbacks, statuses);
    const expected = scores.reduce((a, b) => a + b, 0) / scores.length;
    return Math.abs(avg - expected) < 0.01;
  }
), { numRuns: 100 });
```

**Property 11 — Score color classification:**
```js
// Feature: interview-experience, Property 11: score color classification is correct and exhaustive
fc.assert(fc.property(fc.integer({ min: 1, max: 10 }), (score) => {
  const cls = getScoreColorClass(score);
  if (score >= 8) return cls === 'green';
  if (score >= 5) return cls === 'amber';
  return cls === 'red';
}), { numRuns: 100 });
```

**Property 12 — Retry Skipped button visibility:**
```js
// Feature: interview-experience, Property 12: Retry Skipped button visibility matches skipped count
fc.assert(fc.property(
  fc.array(fc.constantFrom('answered', 'skipped'), { minLength: 1, maxLength: 10 }),
  (statuses) => {
    const skippedCount = statuses.filter(s => s === 'skipped').length;
    const { queryByText } = render(<ResultsScreen questionStatuses={statuses} ... />);
    const btn = queryByText(/retry skipped/i);
    return skippedCount > 0 ? btn !== null : btn === null;
  }
), { numRuns: 100 });
```

### Integration Tests

- `POST /api/answers` with an existing `question_id` — verify the answer record is updated, not duplicated (validates Requirement 4.4)
- `PUT /api/sessions/:id/complete` — verify `completed = true` and `average_score` is set correctly in the DB (validates Requirement 5.7)

### Test Commands

```bash
# Frontend unit + property tests (single run, no watch)
cd frontend && npx vitest --run

# Backend integration tests
cd backend && npm test
```
