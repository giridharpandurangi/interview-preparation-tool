const { pool } = require('../config/database');

async function getOverallStats(req, res, next) {
  try {
    const [sessionsResult, answersResult, topicResult, weakestResult] = await Promise.all([
      pool.query(`
        SELECT
          COUNT(*) AS total_sessions,
          ROUND(AVG(average_score)::numeric, 1) AS overall_avg_score
        FROM sessions
        WHERE completed = TRUE
      `),
      pool.query(`
        SELECT COUNT(*) AS total_answers
        FROM answers
        WHERE score IS NOT NULL
      `),
      pool.query(`
        SELECT name, times_practiced
        FROM topics
        ORDER BY times_practiced DESC
        LIMIT 1
      `),
      pool.query(`
        SELECT t.name, t.average_score
        FROM topics t
        WHERE t.times_practiced > 0 AND t.average_score > 0
        ORDER BY t.average_score ASC
        LIMIT 1
      `),
    ]);

    res.json({
      total_sessions: parseInt(sessionsResult.rows[0].total_sessions) || 0,
      total_questions_answered: parseInt(answersResult.rows[0].total_answers) || 0,
      overall_avg_score: parseFloat(sessionsResult.rows[0].overall_avg_score) || 0,
      most_practiced_role: topicResult.rows[0]?.name || null,
      weakest_topic: weakestResult.rows[0]?.name || null,
      weakest_topic_score: parseFloat(weakestResult.rows[0]?.average_score) || null,
    });
  } catch (err) {
    next(err);
  }
}

async function getScoreHistory(req, res, next) {
  try {
    const result = await pool.query(`
      SELECT id, job_title, average_score, created_at
      FROM sessions
      WHERE completed = TRUE AND average_score IS NOT NULL
      ORDER BY created_at ASC
      LIMIT 20
    `);

    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

async function getTopics(req, res, next) {
  try {
    const result = await pool.query(
      'SELECT * FROM topics ORDER BY times_practiced DESC'
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

module.exports = { getOverallStats, getScoreHistory, getTopics };
