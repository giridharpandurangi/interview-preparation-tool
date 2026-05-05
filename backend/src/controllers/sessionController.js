const { pool } = require('../config/database');

async function createSession(req, res, next) {
  try {
    const { job_title, experience_level, skills } = req.body;

    const result = await pool.query(
      `INSERT INTO sessions (job_title, experience_level, skills)
       VALUES ($1, $2, $3) RETURNING *`,
      [job_title, experience_level, skills || null]
    );

    const session = result.rows[0];

    // Upsert topic
    await pool.query(
      `INSERT INTO topics (name, times_practiced)
       VALUES ($1, 1)
       ON CONFLICT (name) DO UPDATE
       SET times_practiced = topics.times_practiced + 1`,
      [job_title]
    );

    res.status(201).json(session);
  } catch (err) {
    next(err);
  }
}

async function getSessions(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT s.*,
              COUNT(q.id) AS total_questions,
              COUNT(a.id) AS answered_questions
       FROM sessions s
       LEFT JOIN questions q ON q.session_id = s.id
       LEFT JOIN answers a ON a.question_id = q.id AND a.score IS NOT NULL
       GROUP BY s.id
       ORDER BY s.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

async function getSessionById(req, res, next) {
  try {
    const { id } = req.params;

    const sessionResult = await pool.query('SELECT * FROM sessions WHERE id = $1', [id]);
    if (sessionResult.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const questionsResult = await pool.query(
      `SELECT q.*, a.answer_text, a.score, a.feedback_good, a.feedback_missing, a.ideal_answer
       FROM questions q
       LEFT JOIN answers a ON a.question_id = q.id
       WHERE q.session_id = $1
       ORDER BY q.order_number`,
      [id]
    );

    res.json({
      ...sessionResult.rows[0],
      questions: questionsResult.rows,
    });
  } catch (err) {
    next(err);
  }
}

async function completeSession(req, res, next) {
  try {
    const { id } = req.params;

    const avgResult = await pool.query(
      `SELECT ROUND(AVG(a.score)::numeric, 1) AS avg_score
       FROM answers a
       JOIN questions q ON q.id = a.question_id
       WHERE q.session_id = $1 AND a.score IS NOT NULL`,
      [id]
    );

    const avgScore = avgResult.rows[0].avg_score;

    const skippedResult = await pool.query(
      `SELECT COUNT(*) AS skipped
       FROM questions q
       LEFT JOIN answers a ON a.question_id = q.id
       WHERE q.session_id = $1 AND a.id IS NULL`,
      [id]
    );

    const skippedQuestions = parseInt(skippedResult.rows[0].skipped, 10);

    const result = await pool.query(
      `UPDATE sessions
       SET average_score = $1, completed = TRUE, skipped_questions = $2
       WHERE id = $3 RETURNING *`,
      [avgScore, skippedQuestions, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    // Update topic average score
    const session = result.rows[0];
    if (avgScore) {
      await pool.query(
        `UPDATE topics
         SET total_score = total_score + $1,
             average_score = ROUND(((total_score + $1) / times_practiced)::numeric, 1)
         WHERE name = $2`,
        [parseFloat(avgScore), session.job_title]
      );
    }

    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
}

module.exports = { createSession, getSessions, getSessionById, completeSession };
