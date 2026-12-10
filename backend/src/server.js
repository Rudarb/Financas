import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { migrate } from './migrate.js';
import { authRequired } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import categoryRoutes from './routes/categories.js';
import transactionRoutes from './routes/transactions.js';
import budgetRoutes from './routes/budgets.js';
import goalRoutes from './routes/goals.js';
import dashboardRoutes from './routes/dashboard.js';
import rateRoutes from './routes/rates.js';

dotenv.config();

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET não definido. Configure as variáveis de ambiente.');
  process.exit(1);
}

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || '*').split(',').map((o) => o.trim());
app.use(
  cors({
    origin: allowedOrigins.includes('*') ? true : allowedOrigins,
  })
);
app.use(express.json());

// Rota pública de saúde (útil para o Render e para "acordar" o servidor)
app.get('/', (req, res) => res.json({ name: 'API Gestão Financeira', status: 'online' }));
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// Rotas públicas
app.use('/api/auth', authRoutes);
app.use('/api/rates', rateRoutes);

// Rotas protegidas (exigem token JWT)
app.use('/api/categories', authRequired, categoryRoutes);
app.use('/api/transactions', authRequired, transactionRoutes);
app.use('/api/budgets', authRequired, budgetRoutes);
app.use('/api/goals', authRequired, goalRoutes);
app.use('/api/dashboard', authRequired, dashboardRoutes);

app.use((req, res) => res.status(404).json({ error: 'Rota não encontrada.' }));

// Tratamento central de erros
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON inválido.' });
  res.status(500).json({ error: 'Erro interno do servidor.' });
});

const PORT = process.env.PORT || 3333;

migrate()
  .then(() => {
    app.listen(PORT, () => console.log(`API rodando na porta ${PORT}`));
  })
  .catch((err) => {
    console.error('Falha ao conectar/criar tabelas no banco:', err);
    process.exit(1);
  });
