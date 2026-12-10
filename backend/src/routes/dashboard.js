import { Router } from 'express';
import { query } from '../db.js';
import { asyncHandler, currentMonth, isValidMonth } from '../utils.js';

const router = Router();

// GET /api/dashboard?month=2026-12
// Resumo do mês, gastos por categoria, evolução dos últimos 6 meses e últimas transações
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const month = isValidMonth(req.query.month) ? req.query.month : currentMonth();
    const uid = req.userId;

    const [summary, balance, byCategory, history, recent] = await Promise.all([
      query(
        `SELECT
           COALESCE(SUM(amount) FILTER (WHERE type = 'receita'), 0)::float AS income,
           COALESCE(SUM(amount) FILTER (WHERE type = 'despesa'), 0)::float AS expense,
           COUNT(*)::int AS count
         FROM transactions WHERE user_id = $1 AND to_char(date, 'YYYY-MM') = $2`,
        [uid, month]
      ),
      query(
        `SELECT COALESCE(SUM(CASE WHEN type = 'receita' THEN amount ELSE -amount END), 0)::float AS total
         FROM transactions WHERE user_id = $1 AND to_char(date, 'YYYY-MM') <= $2`,
        [uid, month]
      ),
      query(
        `SELECT COALESCE(c.name, 'Sem categoria') AS name, COALESCE(c.color, '#6B7280') AS color,
                SUM(t.amount)::float AS total
         FROM transactions t LEFT JOIN categories c ON c.id = t.category_id
         WHERE t.user_id = $1 AND t.type = 'despesa' AND to_char(t.date, 'YYYY-MM') = $2
         GROUP BY c.name, c.color ORDER BY total DESC`,
        [uid, month]
      ),
      query(
        `WITH months AS (
           SELECT to_char(d, 'YYYY-MM') AS month
           FROM generate_series(to_date($2, 'YYYY-MM') - INTERVAL '5 months', to_date($2, 'YYYY-MM'), INTERVAL '1 month') d
         )
         SELECT m.month,
                COALESCE(SUM(t.amount) FILTER (WHERE t.type = 'receita'), 0)::float AS income,
                COALESCE(SUM(t.amount) FILTER (WHERE t.type = 'despesa'), 0)::float AS expense
         FROM months m
         LEFT JOIN transactions t ON t.user_id = $1 AND to_char(t.date, 'YYYY-MM') = m.month
         GROUP BY m.month ORDER BY m.month`,
        [uid, month]
      ),
      query(
        `SELECT t.*, c.name AS category_name, c.color AS category_color
         FROM transactions t LEFT JOIN categories c ON c.id = t.category_id
         WHERE t.user_id = $1 ORDER BY t.date DESC, t.id DESC LIMIT 5`,
        [uid]
      ),
    ]);

    const { income, expense, count } = summary.rows[0];
    res.json({
      month,
      income,
      expense,
      result: Math.round((income - expense) * 100) / 100,
      balance: balance.rows[0].total,
      savingsRate: income > 0 ? Math.round(((income - expense) / income) * 1000) / 10 : 0,
      count,
      byCategory: byCategory.rows,
      history: history.rows,
      recent: recent.rows,
    });
  })
);

export default router;
