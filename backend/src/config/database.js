const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

async function initializeDatabase() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        id SERIAL PRIMARY KEY,
        job_title VARCHAR(255) NOT NULL,
        experience_level VARCHAR(50) NOT NULL,
        skills TEXT,
        average_score DECIMAL(4,2),
        total_questions INTEGER DEFAULT 0,
        answered_questions INTEGER DEFAULT 0,
        completed BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS questions (
        id SERIAL PRIMARY KEY,
        session_id INTEGER REFERENCES sessions(id) ON DELETE CASCADE,
        question_text TEXT NOT NULL,
        question_type VARCHAR(50) NOT NULL,
        order_number INTEGER NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS answers (
        id SERIAL PRIMARY KEY,
        question_id INTEGER REFERENCES questions(id) ON DELETE CASCADE,
        answer_text TEXT,
        score INTEGER,
        feedback_good TEXT,
        feedback_missing TEXT,
        ideal_answer TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS topics (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) UNIQUE NOT NULL,
        times_practiced INTEGER DEFAULT 0,
        total_score DECIMAL(10,2) DEFAULT 0,
        average_score DECIMAL(4,2) DEFAULT 0
      );
    `);
    // Migrations for existing databases
    await client.query(`
      ALTER TABLE sessions ADD COLUMN IF NOT EXISTS skipped_questions INTEGER DEFAULT 0;
    `);
    console.log('Database initialized successfully');
  } finally {
    client.release();
  }
}

module.exports = { pool, initializeDatabase };
