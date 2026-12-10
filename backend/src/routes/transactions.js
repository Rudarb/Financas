import { Router } from 'express';
import { query } from '../db.js';
import { TYPES, asyncHandler, isValidDate, isValidMonth, toAmount } from '../utils.js';

const router = Router();

async function validate(body, userId) {
  const description = String(body.description || '').trim();
  const amount = toAmount(body.amount);
  const type = body.type;
  const date = body.date;
  const notes = body.notes ? String(body.notes).trim() : null;
  const categoryId = body.category_id ? Number(body.category_id) : null;

  if (!description) return { error: 'Descrição é obrigatória.' };
  if (!amount) return { error: 'Valor deve ser um número maior que zero.' };
  if (!TYPES.includes(type)) return { error: 'Tipo deve ser "receita" ou "despesa".' };
  if (!isValidDate(date)) return { error: 'Data inválida (use AAAA-MM-DD).' };

  if (categoryId) {
    const { rows } = await query('SELECT type FROM categories WHERE id = $1 AND user_id = $2', [categoryId, userId]);
    if (!rows[0]) return { error: 'Categoria não encontrada.' };
    if (rows[0].type !== type) return { error: 'A categoria escolhida não é do mesmo tipo da transação.' };
  }

  return { description, amount, type, date, notes, categoryId };
}

const SELECT = `SELECT t.*, c.name AS category_name, c.color AS category_color
                FROM transactions t
                LEFT JOIN categories c ON c.id = t.category_id`;

// GET /api/transactions?month=2026-12&type=despesa&category_id=3&search=mercado
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const where = ['t.user_id = $1'];
    const params = [req.userId];

    if (isValidMonth(req.query.month)) {
      params.push(req.query.month);
      where.push(`to_char(t.date, 'YYYY-MM') = $${params.length}`);
    }
    if (TYPES.includes(req.query.type)) {
      params.push(req.query.type);
      where.push(`t.type = $${params.length}`);
    }
    if (req.query.category_id) {
      params.push(Number(req.query.category_id));
      where.push(`t.category_id = $${params.length}`);
    }
    if (req.query.search) {
      params.push(`%${req.query.search}%`);
      where.push(`t.description ILIKE $${params.length}`);
    }

    const { rows } = await query(
      `${SELECT} WHERE ${where.join(' AND ')} ORDER BY t.date DESC, t.id DESC`,
      params
    );
    res.json(rows);
  })
);

// GET /api/transactions/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { rows } = await query(`${SELECT} WHERE t.id = $1 AND t.user_id = $2`, [req.params.id, req.userId]);
    if (!rows[0]) return res.status(404).json({ error: 'Transação não encontrada.' });
    res.json(rows[0]);
  })
);

// POST /api/transactions
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const data = await validate(req.body, req.userId);
    if (data.error) return res.status(400).json({ error: data.error });
    const { rows } = await query(
      `INSERT INTO transactions (user_id, category_id, description, amount, type, date, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [req.userId, data.categoryId, data.description, data.amount, data.type, data.date, data.notes]
    );
    const created = await query(`${SELECT} WHERE t.id = $1`, [rows[0].id]);
    res.status(201).json(created.rows[0]);
  })
);

// PUT /api/transactions/:id
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const data = await validate(req.body, req.userId);
    if (data.error) return res.status(400).json({ error: data.error });
    const { rowCount } = await query(
      `UPDATE transactions
       SET category_id = $1, description = $2, amount = $3, type = $4, date = $5, notes = $6
       WHERE id = $7 AND user_id = $8`,
      [data.categoryId, data.description, data.amount, data.type, data.date, data.notes, req.params.id, req.userId]
    );
    if (!rowCount) return res.status(404).json({ error: 'Transação não encontrada.' });
    const updated = await query(`${SELECT} WHERE t.id = $1`, [req.params.id]);
    res.json(updated.rows[0]);
  })
);

// DELETE /api/transactions/:id
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const { rowCount } = await query('DELETE FROM transactions WHERE id = $1 AND user_id = $2', [
      req.params.id,
      req.userId,
    ]);
    if (!rowCount) return res.status(404).json({ error: 'Transação não encontrada.' });
    res.status(204).end();
  })
);

export default router;
