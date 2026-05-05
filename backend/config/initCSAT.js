const pool = require('./database');

const initCSAT = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ticket_csat (
        id          SERIAL PRIMARY KEY,
        ticket_id   INTEGER UNIQUE NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
        rating      SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
        comment     TEXT,
        submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    // Index for quick aggregate queries
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_csat_ticket_id ON ticket_csat(ticket_id);`);
  } catch (err) {
    console.error('[initCSAT] Error:', err.message);
  }
};

module.exports = initCSAT;
