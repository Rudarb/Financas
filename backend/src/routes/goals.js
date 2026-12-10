import { Router } from 'express';
import { query } from '../db.js';
import { asyncHandler, isValidDate, toAmount } from '../utils.js';

const router = Router();

function validate(body) {
  const name = String(body.name || '').trim();
  const target = toAmount(body.target_amount);
  const current = body.current_amount === '' || body.current_amount == null ? 0 : Number(body.current_amount);
  const deadline = body.deadline || null;
  if (!name) return { error: 'Nome da meta é obrigatório.' };
  if (!target) return { error: 'Valor alvo deve ser maior que zero.' };
  if (!Number.isFinite(current) || current < 0) return { error: 'Valor guardado inválido.' };
  if (deadline && !isValidDate(deadline)) return { error: 'Prazo inválido.' };
  return { name, target, current: Math.round(current * 100) / 100, deadline };
}

// GET /api/goals
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { rows } = await query('SELECT * FROM goals WHERE user_id = $1 ORDER BY deadline NULLS LAST, id', [
      req.userId,
    ]);
    res.json(rows);
  })
);

// POST /api/goals
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const d = validate(req.body);
    if (d.error) return res.status(400).json({ error: d.error });
    const { rows } = await query(
      'INSERT INTO goals (user_id, name, target_amount, current_amount, deadline) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [req.userId, d.name, d.target, d.current, d.deadline]
    );
    res.status(201).json(rows[0]);
  })
);

// PUT /api/goals/:id
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const d = validate(req.body);
    if (d.error) return res.status(400).json({ error: d.error });
    const { rows } = await query(
      `UPDATE goals SET name = $1, target_amount = $2, current_amount = $3, deadline = $4
       WHERE id = $5 AND user_id = $6 RETURNING *`,
      [d.name, d.target, d.current, d.deadline, req.params.id, req.userId]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Meta não encontrada.' });
    res.json(rows[0]);
  })
);

// DELETE /api/goals/:id
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const { rowCount } = await query('DELETE FROM goals WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
    if (!rowCount) return res.status(404).json({ error: 'Meta não encontrada.' });
    res.status(204).end();
  })
);

export default router;
