const { pool } = require('../config/database');
const { evaluateAnswer } = require('../services/aiService');

async function submitAnswer(req, res, next) {
  try {
    const { question_id, answer_text, job_title, experience_level, provider } = req.body;

    // Get the question
    const questionResult = await pool.query(
      'SELECT * FROM questions WHERE id = $1',
      [question_id]
    );
    if (questionResult.rows.length === 0) {
      return res.status(404).json({ error: 'Question not found' });
    }
    const question = questionResult.rows[0];

    // Get AI feedback
    const feedback = await evaluateAnswer({
      question: question.question_text,
      answer: answer_text,
      jobTitle: job_title,
      experienceLevel: experience_level,
      provider,
    });

    // Check if answer already exists for this question
    const existingAnswer = await pool.query(
      'SELECT id FROM answers WHERE question_id = $1',
      [question_id]
    );

    let result;
    if (existingAnswer.rows.length > 0) {
      result = await pool.query(
        `UPDATE answers
         SET answer_text = $1, score = $2, feedback_good = $3,
             feedback_missing = $4, ideal_answer = $5
         WHERE question_id = $6 RETURNING *`,
        [answer_text, feedback.score, feedback.feedback_good,
         feedback.feedback_missing, feedback.ideal_answer, question_id]
      );
    } else {
      result = await pool.query(
        `INSERT INTO answers (question_id, answer_text, score, feedback_good, feedback_missing, ideal_answer)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [question_id, answer_text, feedback.score, feedback.feedback_good,
         feedback.feedback_missing, feedback.ideal_answer]
      );

      // Update session answered count
      await pool.query(
        `UPDATE sessions
         SET answered_questions = answered_questions + 1
         WHERE id = $1`,
        [question.session_id]
      );
    }

    res.json(result.rows[0]);
  } catch (err) {
    if (err instanceof SyntaxError || err.message?.includes('Invalid feedback format')) {
      return next(Object.assign(new Error('Failed to evaluate answer. Please try again.'), { status: 502 }));
    }
    next(err);
  }
}

module.exports = { submitAnswer };
