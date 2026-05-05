# Requirements Document

## Introduction

This feature enhances the core interview practice flow in InterviewAI. The current flow is strictly linear: users answer questions one by one, receive feedback after each, and see only a minimal summary at the end. This improvement adds a countdown timer for pacing practice, non-linear question navigation (jump to any question, skip and return), the ability to retry weak answers after seeing feedback, and a richer results screen with a per-question breakdown.

## Glossary

- **Interview_Page**: The React page component (`Interview.jsx`) that orchestrates the full interview session flow.
- **Session**: A single interview practice run, stored in the `sessions` table, identified by a numeric `id`.
- **Question**: A generated interview question belonging to a Session, stored in the `questions` table.
- **Answer**: A user's response to a Question, stored in the `answers` table, including AI-generated score and feedback fields.
- **Countdown_Timer**: A visible, per-question timer that counts down from a user-configured duration.
- **Question_Navigator**: A UI component that displays all questions in the session as selectable items, showing their status (unanswered, answered, skipped, current).
- **Feedback_Panel**: The UI panel shown after an answer is submitted, displaying score, strengths, gaps, and the ideal answer.
- **Results_Screen**: The session-complete screen shown after all questions have been addressed, displaying aggregate and per-question results.
- **AI_Evaluator**: The backend service (`aiService.js`) that scores and provides feedback on a submitted answer.
- **Answer_Controller**: The backend controller (`answerController.js`) that handles answer submission, AI evaluation, and persistence.
- **Session_Controller**: The backend controller (`sessionController.js`) that manages session lifecycle including completion.

---

## Requirements

### Requirement 1: Countdown Timer

**User Story:** As an interview candidate, I want a countdown timer on each question, so that I can practice answering within realistic time constraints.

#### Acceptance Criteria

1. WHEN the Interview_Page renders a Question, THE Countdown_Timer SHALL display the remaining time in MM:SS format.
2. WHEN the user begins the Setup form, THE Interview_Page SHALL allow the user to select a time limit per question from the options: None, 1 minute, 2 minutes, 3 minutes, and 5 minutes.
3. WHILE the Countdown_Timer is running and time remaining is greater than 30 seconds, THE Countdown_Timer SHALL display in a neutral color.
4. WHILE the Countdown_Timer is running and time remaining is 30 seconds or fewer, THE Countdown_Timer SHALL display in a warning color (amber) to signal urgency.
5. WHILE the Countdown_Timer is running and time remaining is 10 seconds or fewer, THE Countdown_Timer SHALL display in a critical color (red) to signal imminent expiry.
6. WHEN the Countdown_Timer reaches zero, THE Interview_Page SHALL automatically advance to the next unanswered question, treating the current question as skipped.
7. WHEN the user submits an answer before the Countdown_Timer reaches zero, THE Countdown_Timer SHALL stop.
8. WHEN the user navigates to a previously skipped question to retry it, THE Countdown_Timer SHALL reset to the full configured duration for that question.
9. WHERE the user selects "None" as the time limit, THE Interview_Page SHALL not display a Countdown_Timer.

---

### Requirement 2: Question Navigation

**User Story:** As an interview candidate, I want to jump between questions freely, so that I can tackle questions in any order and return to ones I skipped.

#### Acceptance Criteria

1. THE Question_Navigator SHALL display one entry per Question in the Session, showing the question number and its current status.
2. THE Question_Navigator SHALL indicate each question's status using a distinct visual treatment: current (highlighted), answered (green), skipped (amber), and unanswered (default).
3. WHEN the user selects a question entry in the Question_Navigator, THE Interview_Page SHALL navigate to that question.
4. WHEN the user navigates to an already-answered question, THE Interview_Page SHALL display that question's existing answer and feedback, with an option to retry.
5. WHEN the user navigates to a skipped or unanswered question, THE Interview_Page SHALL display the question in answerable state with a blank answer field.
6. THE Interview_Page SHALL allow the user to navigate to any question at any time during the session, including while viewing feedback.

---

### Requirement 3: Skip and Return

**User Story:** As an interview candidate, I want to skip a question and come back to it later, so that I can attempt easier questions first and not lose time on hard ones.

#### Acceptance Criteria

1. WHEN the user clicks "Skip" on a Question, THE Interview_Page SHALL mark that question as skipped and advance to the next unanswered question.
2. WHEN the user clicks "Skip" on the last unanswered question in the session, THE Interview_Page SHALL advance to the Results_Screen if all other questions have been answered or skipped.
3. WHEN the user navigates back to a skipped question via the Question_Navigator, THE Interview_Page SHALL present the question in answerable state.
4. WHEN the user submits an answer to a previously skipped question, THE Answer_Controller SHALL evaluate and persist the answer, and THE Interview_Page SHALL update that question's status from skipped to answered.
5. THE Question_Navigator SHALL display a distinct visual indicator for skipped questions so the user can identify them at a glance.

---

### Requirement 4: Retry Weak Answers

**User Story:** As an interview candidate, I want to revise my answer after seeing feedback, so that I can practice improving weak responses.

#### Acceptance Criteria

1. WHEN the Feedback_Panel is displayed and the answer score is less than 7, THE Feedback_Panel SHALL display a "Retry Answer" button.
2. WHEN the Feedback_Panel is displayed and the answer score is 7 or greater, THE Feedback_Panel SHALL display a "Retry Answer" button, allowing the user to attempt a higher score.
3. WHEN the user clicks "Retry Answer" in the Feedback_Panel, THE Interview_Page SHALL return to the question view with the previous answer pre-populated in the answer field for editing.
4. WHEN the user submits a revised answer, THE Answer_Controller SHALL re-evaluate the answer using the AI_Evaluator and overwrite the existing Answer record for that question.
5. WHEN a revised answer is submitted and evaluated, THE Interview_Page SHALL display the new Feedback_Panel with the updated score and feedback.
6. THE Interview_Page SHALL preserve the most recent score for each question when calculating session results.

---

### Requirement 5: Rich Results Screen

**User Story:** As an interview candidate, I want a detailed results screen after my session, so that I can review my performance on every question and identify areas to improve.

#### Acceptance Criteria

1. WHEN the session is complete, THE Results_Screen SHALL display the session's average score across all answered questions.
2. WHEN the session is complete, THE Results_Screen SHALL display a count of answered questions, skipped questions, and total questions.
3. WHEN the session is complete, THE Results_Screen SHALL display a per-question breakdown list, showing each question's text, status (answered/skipped), and score (if answered).
4. WHEN the user expands a question entry in the per-question breakdown, THE Results_Screen SHALL display that question's feedback: strengths, gaps, and ideal answer.
5. WHEN the session is complete and at least one question was skipped, THE Results_Screen SHALL display a "Retry Skipped Questions" button that returns the user to the interview flow with only the skipped questions active.
6. THE Results_Screen SHALL visually distinguish high-scoring answers (score ≥ 8, green), mid-scoring answers (score 5–7, amber), and low-scoring answers (score < 5, red).
7. WHEN the session is complete, THE Session_Controller SHALL persist the final average score and completion status to the Session record before the Results_Screen is displayed.
