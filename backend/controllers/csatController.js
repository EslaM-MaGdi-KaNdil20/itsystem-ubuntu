const pool = require('../config/database');
const logger = require('../utils/logger');

/**
 * Submit a CSAT rating for a closed ticket.
 * Public endpoint — identified by ticket_number (no auth required).
 * POST /api/csat/:ticket_number
 */
exports.submitCSAT = async (req, res) => {
  try {
    const { ticket_number } = req.params;
    const { rating, comment } = req.body;

    const ratingNum = parseInt(rating, 10);
    if (!ratingNum || ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
    }

    // Validate ticket exists and is closed/resolved
    const ticketRes = await pool.query(
      `SELECT id, status, requester_email FROM tickets WHERE ticket_number = $1`,
      [ticket_number]
    );
    if (!ticketRes.rows.length) {
      return res.status(404).json({ error: 'Ticket not found.' });
    }
    const ticket = ticketRes.rows[0];
    if (!['resolved', 'closed'].includes(ticket.status)) {
      return res.status(400).json({ error: 'CSAT can only be submitted for resolved or closed tickets.' });
    }

    // Upsert — allow updating if they submit again
    await pool.query(`
      INSERT INTO ticket_csat (ticket_id, rating, comment)
      VALUES ($1, $2, $3)
      ON CONFLICT (ticket_id) DO UPDATE SET rating = $2, comment = $3, submitted_at = NOW()
    `, [ticket.id, ratingNum, comment?.trim() || null]);

    res.json({ success: true, message: 'Thank you for your feedback!' });
  } catch (err) {
    logger.error('CSAT submit error:', err.message);
    res.status(500).json({ error: 'Failed to submit feedback.' });
  }
};

/**
 * Get CSAT for a single ticket (for display in admin panel).
 * GET /api/csat/ticket/:id
 */
exports.getTicketCSAT = async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT * FROM ticket_csat WHERE ticket_id = $1`,
      [req.params.id]
    );
    res.json(rows[0] || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

/**
 * Get aggregate CSAT stats.
 * GET /api/csat/stats
 */
exports.getCSATStats = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        COUNT(*)::int                              AS total_responses,
        ROUND(AVG(rating)::numeric, 2)::float     AS avg_rating,
        COUNT(*) FILTER (WHERE rating = 5)::int   AS five_star,
        COUNT(*) FILTER (WHERE rating = 4)::int   AS four_star,
        COUNT(*) FILTER (WHERE rating = 3)::int   AS three_star,
        COUNT(*) FILTER (WHERE rating = 2)::int   AS two_star,
        COUNT(*) FILTER (WHERE rating = 1)::int   AS one_star
      FROM ticket_csat
    `);

    // Recent comments
    const comments = await pool.query(`
      SELECT c.rating, c.comment, c.submitted_at,
             t.ticket_number, t.subject
      FROM ticket_csat c
      JOIN tickets t ON t.id = c.ticket_id
      WHERE c.comment IS NOT NULL AND c.comment <> ''
      ORDER BY c.submitted_at DESC
      LIMIT 10
    `);

    res.json({ ...rows[0], recent_comments: comments.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
