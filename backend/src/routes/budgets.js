import { Router } from 'express';
import { query } from '../db.js';
import { asyncHandler, currentMonth, isValidMonth, toAmount } from '../utils.js';

const router = Router();

async function validate(body, userId) {
  const categoryId = Number(body.category_id);
  const amount = toAmount(body.amount);
  const month = body.month;
  if (!categoryId) return { error: 'Selecione uma categoria.' };
  if (!amount) return { error: 'Limite deve ser maior que zero.' };
  if (!isValidMonth(month)) return { error: 'Mês inválido (use AAAA-MM).' };
  const { rows } = await query('SELECT type FROM categories WHERE id = $1 AND user_id = $2', [categoryId, userId]);
  if (!rows[0]) return { error: 'Categoria não encontrada.' };
  if (rows[0].type !== 'despesa') return { error: 'Orçamentos só podem ser criados para categorias de despesa.' };
  return { categoryId, amount, month };
}

// GET /api/budgets?month=2026-12  -> orçamentos com o valor já gasto no mês
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const month = isValidMonth(req.query.month) ? req.query.month : currentMonth();
    const { rows } = await query(
      `SELECT b.*, c.name AS category_name, c.color AS category_color,
              COALESCE((
                SELECT SUM(t.amount) FROM transactions t
                WHERE t.user_id = b.user_id AND t.category_id = b.category_id
                  AND t.type = 'despesa' AND to_char(t.date, 'YYYY-MM') = b.month
              ), 0)::float AS spent
       FROM budgets b
       JOIN categories c ON c.id = b.category_id
       WHERE b.user_id = $1 AND b.month = $2
       ORDER BY c.name`,
      [req.userId, month]
    );
    res.json(rows);
  })
);

// POST /api/budgets
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const data = await validate(req.body, req.userId);
    if (data.error) return res.status(400).json({ error: data.error });
    try {
      const { rows } = await query(
        'INSERT INTO budgets (user_id, category_id, amount, month) VALUES ($1, $2, $3, $4) RETURNING *',
        [req.userId, data.categoryId, data.amount, data.month]
      );
      res.status(201).json(rows[0]);
    } catch (err) {
      if (err.code === '23505') {
        return res.status(409).json({ error: 'Já existe um orçamento para essa categoria neste mês.' });
      }
      throw err;
    }
  })
);

// PUT /api/budgets/:id
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const data = await validate(req.body, req.userId);
    if (data.error) return res.status(400).json({ error: data.error });
    try {
      const { rows } = await query(
        'UPDATE budgets SET category_id = $1, amount = $2, month = $3 WHERE id = $4 AND user_id = $5 RETURNING *',
        [data.categoryId, data.amount, data.month, req.params.id, req.userId]
      );
      if (!rows[0]) return res.status(404).json({ error: 'Orçamento não encontrado.' });
      res.json(rows[0]);
    } catch (err) {
      if (err.code === '23505') {
        return res.status(409).json({ error: 'Já existe um orçamento para essa categoria neste mês.' });
      }
      throw err;
    }
  })
);

// DELETE /api/budgets/:id
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const { rowCount } = await query('DELETE FROM budgets WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
    if (!rowCount) return res.status(404).json({ error: 'Orçamento não encontrado.' });
    res.status(204).end();
  })
);

export default router;
