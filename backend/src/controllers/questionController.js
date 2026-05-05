const { pool } = require('../config/database');
const { generateQuestions } = require('../services/aiService');

async function generateAndSaveQuestions(req, res, next) {
  try {
    const { session_id, job_title, experience_level, skills, provider } = req.body;

    // Verify session exists
    const sessionResult = await pool.query('SELECT * FROM sessions WHERE id = $1', [session_id]);
    if (sessionResult.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const questions = await generateQuestions({ jobTitle: job_title, experienceLevel: experience_level, skills, provider });

    // Save questions to database
    const savedQuestions = [];
    for (const q of questions) {
      const result = await pool.query(
        `INSERT INTO questions (session_id, question_text, question_type, order_number)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        [session_id, q.question_text, q.question_type, q.order_number]
      );
      savedQuestions.push(result.rows[0]);
    }

    // Update session question count
    await pool.query(
      'UPDATE sessions SET total_questions = $1 WHERE id = $2',
      [savedQuestions.length, session_id]
    );

    res.status(201).json({ questions: savedQuestions });
  } catch (err) {
    if (err instanceof SyntaxError || err.message?.includes('Invalid questions format')) {
      return next(Object.assign(new Error('Failed to generate questions. Please try again.'), { status: 502 }));
    }
    next(err);
  }
}

async function getQuestionsBySession(req, res, next) {
  try {
    const { sessionId } = req.params;

    const result = await pool.query(
      `SELECT q.*, a.answer_text, a.score, a.feedback_good, a.feedback_missing, a.ideal_answer
       FROM questions q
       LEFT JOIN answers a ON a.question_id = q.id
       WHERE q.session_id = $1
       ORDER BY q.order_number`,
      [sessionId]
    );

    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

module.exports = { generateAndSaveQuestions, getQuestionsBySession };
