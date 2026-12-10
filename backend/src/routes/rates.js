import { Router } from 'express';
import { asyncHandler } from '../utils.js';

// Integração com API externa: AwesomeAPI (cotações de moedas em tempo real)
// Documentação: https://docs.awesomeapi.com.br/api-de-moedas
const router = Router();

const PAIRS = 'USD-BRL,EUR-BRL,GBP-BRL,BTC-BRL';
const CACHE_MS = 60 * 1000; // guarda por 1 minuto para não estourar o limite da API
let cache = { at: 0, data: null };

async function fetchRates() {
  if (cache.data && Date.now() - cache.at < CACHE_MS) return cache.data;

  const response = await fetch(`https://economia.awesomeapi.com.br/json/last/${PAIRS}`, {
    headers: { 'User-Agent': 'financas-app' },
  });
  if (!response.ok) throw new Error(`AwesomeAPI respondeu ${response.status}`);
  const json = await response.json();

  const data = Object.values(json).map((r) => ({
    code: r.code,
    name: r.name.split('/')[0],
    bid: Number(r.bid),
    ask: Number(r.ask),
    pctChange: Number(r.pctChange),
    high: Number(r.high),
    low: Number(r.low),
    updatedAt: r.create_date,
  }));
  cache = { at: Date.now(), data };
  return data;
}

// GET /api/rates - cotações atuais
router.get(
  '/',
  asyncHandler(async (req, res) => {
    try {
      res.json(await fetchRates());
    } catch (err) {
      // Se a API externa cair, devolvemos o último valor conhecido (se houver)
      if (cache.data) return res.json(cache.data);
      res.status(502).json({ error: 'Não foi possível consultar as cotações agora.', detail: err.message });
    }
  })
);

// GET /api/rates/convert?from=USD&amount=100 - converte um valor para BRL
router.get(
  '/convert',
  asyncHandler(async (req, res) => {
    const from = String(req.query.from || 'USD').toUpperCase();
    const amount = Number(req.query.amount);
    if (!Number.isFinite(amount) || amount < 0) return res.status(400).json({ error: 'Valor inválido.' });
    try {
      const rates = await fetchRates();
      const rate = rates.find((r) => r.code === from);
      if (!rate) return res.status(400).json({ error: `Moeda ${from} não suportada.` });
      res.json({ from, to: 'BRL', amount, rate: rate.bid, result: Math.round(amount * rate.bid * 100) / 100 });
    } catch (err) {
      res.status(502).json({ error: 'Não foi possível consultar as cotações agora.', detail: err.message });
    }
  })
);

export default router;
