import { Router } from 'express';
import { query } from '../db.js';
import { TYPES, asyncHandler } from '../utils.js';

const router = Router();

const DUPLICATE = 'Já existe uma categoria com esse nome e tipo.';

function validate(body) {
  const name = String(body.name || '').trim();
  const type = body.type;
  const color = /^#[0-9A-Fa-f]{6}$/.test(body.color || '') ? body.color : '#FACC15';
  if (!name) return { error: 'Nome da categoria é obrigatório.' };
  if (!TYPES.includes(type)) return { error: 'Tipo deve ser "receita" ou "despesa".' };
  return { name, type, color };
}

// GET /api/categories?type=despesa
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const params = [req.userId];
    let sql = `SELECT c.*, COUNT(t.id)::int AS transactions_count
               FROM categories c
               LEFT JOIN transactions t ON t.category_id = c.id
               WHERE c.user_id = $1`;
    if (TYPES.includes(req.query.type)) {
      params.push(req.query.type);
      sql += ` AND c.type = $2`;
    }
    sql += ' GROUP BY c.id ORDER BY c.type, c.name';
    const { rows } = await query(sql, params);
    res.json(rows);
  })
);

// POST /api/categories
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const data = validate(req.body);
    if (data.error) return res.status(400).json({ error: data.error });
    try {
      const { rows } = await query(
        'INSERT INTO categories (user_id, name, type, color) VALUES ($1, $2, $3, $4) RETURNING *',
        [req.userId, data.name, data.type, data.color]
      );
      res.status(201).json(rows[0]);
    } catch (err) {
      if (err.code === '23505') return res.status(409).json({ error: DUPLICATE });
      throw err;
    }
  })
);

// PUT /api/categories/:id
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const data = validate(req.body);
    if (data.error) return res.status(400).json({ error: data.error });
    // Não permite trocar o tipo se já houver transações/orçamentos de outro tipo usando a categoria
    const used = await query(
      'SELECT 1 FROM transactions WHERE category_id = $1 AND user_id = $2 AND type <> $3 LIMIT 1',
      [req.params.id, req.userId, data.type]
    );
    if (used.rowCount) {
      return res.status(400).json({ error: 'Não é possível mudar o tipo: há transações do outro tipo nesta categoria.' });
    }
    try {
      const { rows } = await query(
        'UPDATE categories SET name = $1, type = $2, color = $3 WHERE id = $4 AND user_id = $5 RETURNING *',
        [data.name, data.type, data.color, req.params.id, req.userId]
      );
      if (!rows[0]) return res.status(404).json({ error: 'Categoria não encontrada.' });
      res.json(rows[0]);
    } catch (err) {
      if (err.code === '23505') return res.status(409).json({ error: DUPLICATE });
      throw err;
    }
  })
);

// DELETE /api/categories/:id  (transações ficam "sem categoria")
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const { rowCount } = await query('DELETE FROM categories WHERE id = $1 AND user_id = $2', [
      req.params.id,
      req.userId,
    ]);
    if (!rowCount) return res.status(404).json({ error: 'Categoria não encontrada.' });
    res.status(204).end();
  })
);

export default router;
