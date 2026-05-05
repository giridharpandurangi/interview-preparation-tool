# Implementation Plan: Interview Experience Enhancements

## Overview

Extend the existing `Interview.jsx` state machine with a countdown timer, free-form question navigation, skip-and-return flow, retry-weak-answers capability, and a rich results screen. The work is primarily frontend (React + Vitest + fast-check), with two small backend changes: a `skipped_questions` schema migration and an updated `completeSession` controller.

## Tasks

- [x] 1. Configure testing infrastructure
  - Install `vitest`, `@vitest/ui`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, and `fast-check` as dev dependencies in `frontend/`
  - Add a `test` script (`vitest --run`) and a `test:ui` script to `frontend/package.json`
  - Add a `test` section to `frontend/vite.config.js` configuring `environment: 'jsdom'` and `setupFiles` pointing to a `src/__tests__/setup.js` that imports `@testing-library/jest-dom`
  - Create `frontend/src/__tests__/setup.js`
  - _Requirements: all (testing infrastructure for the whole feature)_

- [x] 2. Add `skipped_questions` column and update `completeSession`
  - [x] 2.1 Migrate the database schema
    - In `backend/src/config/database.js`, add `ALTER TABLE sessions ADD COLUMN IF NOT EXISTS skipped_questions INTEGER DEFAULT 0;` to `initializeDatabase()`
    - _Requirements: 5.2, 5.7_
  - [x] 2.2 Update `completeSession` controller
    - In `backend/src/controllers/sessionController.js`, after computing `avgScore`, query the count of questions with no answer (`LEFT JOIN answers … WHERE a.id IS NULL`) and store it as `skipped_questions` in the `UPDATE sessions` statement
    - _Requirements: 5.7_

- [x] 3. Implement pure utility functions
  - [x] 3.1 Create `frontend/src/utils/timerUtils.js`
    - Export `getTimerColorState(secondsRemaining)` → `'neutral' | 'warning' | 'critical'` (critical ≤ 10, warning ≤ 30, neutral otherwise)
    - Export `formatTime(totalSeconds)` → `"MM:SS"` string
    - _Requirements: 1.1, 1.3, 1.4, 1.5_
  - [x] 3.2 Write property tests for `timerUtils`
    - **Property 1: Timer color state is determined solely by remaining seconds** — `fc.integer({ min: 0, max: 3600 })` verifies exhaustive, mutually exclusive ranges
    - **Validates: Requirements 1.3, 1.4, 1.5**
    - **Property 2: Time formatting produces valid MM:SS strings** — `fc.integer({ min: 0, max: 3599 })` verifies regex match and component values
    - **Validates: Requirements 1.1**
    - Place tests in `frontend/src/__tests__/timerUtils.test.js`
  - [x] 3.3 Create `frontend/src/utils/sessionUtils.js`
    - Export `getScoreColorClass(score)` → `'green' | 'amber' | 'red'` (green ≥ 8, amber 5–7, red < 5)
    - Export `computeSessionAverage(feedbacks, questionStatuses)` → arithmetic mean of scores for `'answered'` questions
    - Export `findNextUnanswered(statuses, currentIdx)` → lowest index `j > currentIdx` where `statuses[j] === 'unanswered'`, or `null` if none
    - Export `computeSkipTarget(statuses, currentIdx)` → same as `findNextUnanswered` but returns `'DONE'` instead of `null`
    - _Requirements: 3.1, 3.2, 5.1, 5.2, 5.6_
  - [x] 3.4 Write property tests for `sessionUtils`
    - **Property 5: Skip advances to the next unanswered question** — arbitrary status arrays and valid `currentIdx` values verify `computeSkipTarget` output
    - **Validates: Requirements 3.1, 3.2**
    - **Property 8: Session results use the most recent score per question** — arbitrary score arrays verify `computeSessionAverage` equals arithmetic mean
    - **Validates: Requirements 4.6, 5.1**
    - **Property 11: Score color classification is correct and exhaustive** — `fc.integer({ min: 1, max: 10 })` verifies `getScoreColorClass` ranges
    - **Validates: Requirements 5.6**
    - Place tests in `frontend/src/__tests__/sessionUtils.test.js`

- [x] 4. Implement `useCountdownTimer` hook
  - Create `frontend/src/hooks/useCountdownTimer.js`
  - Hook signature: `useCountdownTimer(durationSeconds)` → `{ secondsRemaining, isRunning, start, stop, reset }`
  - Use `setInterval` inside `useEffect`; clean up interval on unmount and when `isRunning` becomes false
  - `reset()` restores `secondsRemaining` to `durationSeconds` and stops the interval
  - When `secondsRemaining` reaches 0, set `isRunning` to false (caller is responsible for triggering skip via `useEffect` watching `secondsRemaining`)
  - _Requirements: 1.1, 1.6, 1.7, 1.8_

- [x] 5. Implement `CountdownTimer` component
  - Create `frontend/src/components/CountdownTimer.jsx`
  - Props: `{ secondsRemaining, totalSeconds, isRunning }`
  - Import `getTimerColorState` and `formatTime` from `timerUtils`
  - Render a progress bar (width = `secondsRemaining / totalSeconds * 100%`) and the formatted time string
  - Apply a CSS class or inline color derived from `getTimerColorState(secondsRemaining)`: neutral → `var(--text-secondary)`, warning → amber (`#f59e0b`), critical → red (`#ef4444`)
  - Do not render anything when `totalSeconds` is 0 or null
  - _Requirements: 1.1, 1.3, 1.4, 1.5_

- [x] 6. Implement `QuestionNavigator` component
  - Create `frontend/src/components/QuestionNavigator.jsx`
  - Props: `{ questions, statuses, currentIndex, onNavigate }`
  - Render a vertical list; each entry is a `<button>` showing the question number and a status icon/label
  - Apply distinct CSS classes per status: `nav-current`, `nav-answered`, `nav-skipped`, `nav-unanswered`
  - Clicking entry at index `i` calls `onNavigate(i)`
  - _Requirements: 2.1, 2.2, 2.3, 3.5_
  - [x] 6.1 Write property tests for `QuestionNavigator`
    - **Property 3: QuestionNavigator renders exactly one entry per question** — `fc.array` of question objects (1–20 items) verifies button count equals array length
    - **Validates: Requirements 2.1, 2.3**
    - **Property 4: QuestionNavigator status-to-style mapping is injective** — for each of the four status values, verify the rendered entry has a unique CSS class not shared by any other status
    - **Validates: Requirements 2.2, 3.5**
    - Place tests in `frontend/src/__tests__/QuestionNavigator.test.jsx`

- [x] 7. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Extend `SetupForm` with timer duration selector
  - In `Interview.jsx`, add `timerDuration: null` to the `SetupForm` local state
  - Render a labeled `<select>` (or button group) with options: None (`null`), 1 min (`60`), 2 min (`120`), 3 min (`180`), 5 min (`300`)
  - Pass the selected value up through `onStart(form)` so `Interview` can store it in `timerDuration` state
  - _Requirements: 1.2, 1.9_

- [x] 9. Refactor `Interview.jsx` state and navigation logic
  - Replace `answered[]` boolean array and `scores[]` array with:
    - `questionStatuses` — `Array<'unanswered' | 'answered' | 'skipped'>` initialized to all `'unanswered'`
    - `feedbacks` — plain object keyed by `question.id`, storing the full feedback response
  - Add `timerDuration` state (from setup form)
  - Add `retrySkippedMode` boolean state
  - Update `handleSkip` to use `computeSkipTarget` from `sessionUtils`: mark current question `'skipped'`, advance to next unanswered index, or transition to `DONE` if none remain
  - Update `handleSubmitAnswer` to store result in `feedbacks[q.id]` and set `questionStatuses[currentIdx]` to `'answered'`
  - Update `handleNext` to use `findNextUnanswered` to advance to the next unanswered question rather than always incrementing by 1
  - Add `handleNavigate(index)` that sets `currentIdx` to `index` and sets `step` to `STEPS.QUESTION` (or `STEPS.FEEDBACK` if that question is already answered)
  - Add `handleRetry(previousAnswerText)` that sets `step` to `STEPS.QUESTION` and passes `previousAnswerText` as `initialAnswer` to `QuestionPanel`
  - Add `handleRetrySkipped` that sets `retrySkippedMode` to `true`, finds the first skipped question index, sets `currentIdx` to it, and sets `step` to `STEPS.QUESTION`
  - Update `handleFinish` to call `completeSession`, then transition to `STEPS.DONE` using `questionStatuses` and `feedbacks` (no longer uses transient `currentFeedback` for summary)
  - _Requirements: 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 3.4, 4.3, 4.6, 5.1_

- [x] 10. Integrate `CountdownTimer` and `useCountdownTimer` into `Interview.jsx`
  - Import and call `useCountdownTimer(timerDuration ?? 0)` in `Interview`
  - In a `useEffect` watching `currentIdx` and `step`: call `timer.reset()` then `timer.start()` when entering `STEPS.QUESTION` and `timerDuration` is non-null; call `timer.stop()` when leaving `STEPS.QUESTION`
  - In a `useEffect` watching `timer.secondsRemaining`: when it reaches 0 and `step === STEPS.QUESTION`, call `handleSkip()`
  - In `handleSubmitAnswer`, call `timer.stop()` before the API call to prevent race conditions
  - Pass `{ secondsRemaining: timer.secondsRemaining, totalSeconds: timerDuration, isRunning: timer.isRunning }` to `CountdownTimer` inside `QuestionPanel`'s render block (render `CountdownTimer` above the question card only when `timerDuration` is non-null)
  - On navigation to a skipped question (`handleNavigate` where `questionStatuses[index] === 'skipped'`), call `timer.reset()` then `timer.start()`
  - _Requirements: 1.1, 1.6, 1.7, 1.8, 1.9_

- [x] 11. Update `QuestionPanel` to support retry pre-population and `CountdownTimer`
  - Add `initialAnswer` prop (string, default `''`) to `QuestionPanel`
  - Initialize `answerText` state from `initialAnswer` instead of `''`
  - Update the `useEffect` that resets on `question.id` change to also reset to `initialAnswer` when provided
  - Accept and render a `timerSlot` prop (or render `CountdownTimer` as a child) above the question card
  - Update the placeholder text to reflect that a timer may be active
  - _Requirements: 1.1, 4.3_

- [x] 12. Update `FeedbackPanel` to always show "Retry Answer" button
  - Add `onRetry` prop to `FeedbackPanel`; it receives `feedback.answer_text` as argument
  - Render a "Retry Answer" button unconditionally (regardless of score) alongside the existing Next/Finish button
  - _Requirements: 4.1, 4.2, 4.3_
  - [x] 12.1 Write property test for `FeedbackPanel` retry button
    - **Property 7: Retry Answer button is always present in FeedbackPanel** — `fc.integer({ min: 1, max: 10 })` verifies the button is rendered for every score value
    - **Validates: Requirements 4.1, 4.2**
    - Place tests in `frontend/src/__tests__/FeedbackPanel.test.jsx`

- [x] 13. Implement `ResultsScreen` component
  - Create `frontend/src/components/ResultsScreen.jsx` to replace the inline `DoneScreen`
  - Props: `{ session, questions, questionStatuses, feedbacks, onRestart, onRetrySkipped }`
  - Display average score (computed via `computeSessionAverage` from `sessionUtils`)
  - Display answered / skipped / total counts; verify `answered + skipped === total`
  - Render a per-question accordion list: each entry shows question number, question text, status badge, and score (if answered); clicking an entry expands it to show `feedback_good`, `feedback_missing`, and `ideal_answer`
  - Apply `getScoreColorClass` from `sessionUtils` to color-code score badges
  - Render "Retry Skipped Questions" button only when `questionStatuses.filter(s => s === 'skipped').length > 0`
  - Render "Practice Again" and "View History" buttons
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_
  - [x] 13.1 Write property tests for `ResultsScreen`
    - **Property 9: Results screen counts are consistent** — arbitrary arrays of `'answered'`/`'skipped'` statuses verify `answered + skipped === total` and `total === questions.length`
    - **Validates: Requirements 5.2**
    - **Property 10: Per-question breakdown renders all questions** — `fc.array` of question objects (1–20 items) verifies exactly N entries are rendered
    - **Validates: Requirements 5.3**
    - **Property 12: "Retry Skipped" button visibility matches skipped count** — arbitrary status arrays verify button presence iff skipped count > 0
    - **Validates: Requirements 5.5**
    - Place tests in `frontend/src/__tests__/ResultsScreen.test.jsx`

- [x] 14. Wire `QuestionNavigator` and `ResultsScreen` into `Interview.jsx`
  - Import `QuestionNavigator` and render it alongside the `QUESTION` and `FEEDBACK` step panels (e.g., in a two-column layout or collapsible sidebar)
  - Pass `questions`, `questionStatuses`, `currentIdx`, and `handleNavigate` to `QuestionNavigator`
  - Replace the `DoneScreen` render with `ResultsScreen`, passing `session`, `questions`, `questionStatuses`, `feedbacks`, `handleRestart`, and `handleRetrySkipped`
  - Remove the old `DoneScreen` function and the `currentFeedback` summary object (summary data now comes from `feedbacks` and `questionStatuses`)
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_

- [x] 15. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 16. Update `api.js` to pass `answer_text` back in submit response
  - Verify that `submitAnswer` in `frontend/src/services/api.js` returns the full answer record (including `answer_text`) from the backend; the existing `answerController` already returns `result.rows[0]` which includes `answer_text`, so no backend change is needed — confirm and document
  - _Requirements: 4.3_

- [x] 17. Final checkpoint — Ensure all tests pass
  - Run `cd frontend && npx vitest --run` and confirm all unit and property-based tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at logical boundaries
- Property tests validate universal correctness properties (Properties 1–13 from the design document)
- Unit tests validate specific examples and edge cases
- The backend changes (tasks 2.1–2.2) are backward-compatible; existing sessions without `skipped_questions` will default to 0
- `fast-check` must be installed before running any property-based tests (task 1)
 