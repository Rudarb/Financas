import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool, query } from '../db.js';
import { authRequired } from '../middleware/auth.js';
import { asyncHandler } from '../utils.js';

const router = Router();

// Categorias criadas automaticamente para todo novo usuário
const DEFAULT_CATEGORIES = [
  ['Salário', 'receita', '#22C55E'],
  ['Freelance', 'receita', '#10B981'],
  ['Investimentos', 'receita', '#84CC16'],
  ['Alimentação', 'despesa', '#FACC15'],
  ['Moradia', 'despesa', '#F59E0B'],
  ['Transporte', 'despesa', '#FB923C'],
  ['Saúde', 'despesa', '#EF4444'],
  ['Lazer', 'despesa', '#A855F7'],
  ['Educação', 'despesa', '#3B82F6'],
  ['Outros', 'despesa', '#9CA3AF'],
];

function signToken(userId) {
  return jwt.sign({ sub: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

// POST /api/auth/register - cadastro de usuário
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Nome, e-mail e senha são obrigatórios.' });
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ error: 'E-mail inválido.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'A senha deve ter pelo menos 6 caracteres.' });
    }

    const exists = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (exists.rowCount > 0) {
      return res.status(409).json({ error: 'Este e-mail já está cadastrado.' });
    }

    const hash = await bcrypt.hash(password, 10);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query(
        'INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id, name, email, created_at',
        [name, email, hash]
      );
      const user = rows[0];
      for (const [catName, type, color] of DEFAULT_CATEGORIES) {
        await client.query('INSERT INTO categories (user_id, name, type, color) VALUES ($1, $2, $3, $4)', [
          user.id,
          catName,
          type,
          color,
        ]);
      }
      await client.query('COMMIT');
      res.status(201).json({ user, token: signToken(user.id) });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  })
);

// POST /api/auth/login - autenticação
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    const { rows } = await query('SELECT * FROM users WHERE email = $1', [email]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
    }

    const { password: _, ...safeUser } = user;
    res.json({ user: safeUser, token: signToken(user.id) });
  })
);

// GET /api/auth/me - dados do usuário logado
router.get(
  '/me',
  authRequired,
  asyncHandler(async (req, res) => {
    const { rows } = await query('SELECT id, name, email, created_at FROM users WHERE id = $1', [req.userId]);
    if (!rows[0]) return res.status(404).json({ error: 'Usuário não encontrado.' });
    res.json(rows[0]);
  })
);

// PUT /api/auth/me - atualizar nome e/ou senha
router.put(
  '/me',
  authRequired,
  asyncHandler(async (req, res) => {
    const name = String(req.body.name || '').trim();
    const { currentPassword, newPassword } = req.body;

    if (!name) return res.status(400).json({ error: 'Nome é obrigatório.' });

    if (newPassword) {
      if (String(newPassword).length < 6) {
        return res.status(400).json({ error: 'A nova senha deve ter pelo menos 6 caracteres.' });
      }
      const { rows } = await query('SELECT password FROM users WHERE id = $1', [req.userId]);
      if (!rows[0] || !(await bcrypt.compare(String(currentPassword || ''), rows[0].password))) {
        return res.status(400).json({ error: 'Senha atual incorreta.' });
      }
      const hash = await bcrypt.hash(String(newPassword), 10);
      await query('UPDATE users SET password = $1 WHERE id = $2', [hash, req.userId]);
    }

    const { rows } = await query(
      'UPDATE users SET name = $1 WHERE id = $2 RETURNING id, name, email, created_at',
      [name, req.userId]
    );
    res.json(rows[0]);
  })
);

// DELETE /api/auth/me - excluir a conta e todos os dados
router.delete(
  '/me',
  authRequired,
  asyncHandler(async (req, res) => {
    await query('DELETE FROM users WHERE id = $1', [req.userId]);
    res.status(204).end();
  })
);

export default router;
