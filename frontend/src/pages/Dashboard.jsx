import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import api, { errorMessage } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { dateBR, money, monthShort, thisMonth } from '../format.js';
import MonthPicker from '../components/MonthPicker.jsx';
import { Alert, Empty, Loading } from '../components/Feedback.jsx';
import { IconDown, IconPlus, IconUp, IconWallet } from '../components/Icons.jsx';
import TransactionForm from './TransactionForm.jsx';

const tooltipStyle = {
  contentStyle: { background: '#18181b', border: '1px solid #3f3f46', borderRadius: 10, color: '#fafafa' },
  itemStyle: { color: '#fafafa' },
  labelStyle: { color: '#a1a1aa' },
};

export default function Dashboard() {
  const { user } = useAuth();
  const [month, setMonth] = useState(thisMonth());
  const [data, setData] = useState(null);
  const [rates, setRates] = useState([]);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const [dash, cats] = await Promise.all([api.get('/dashboard', { params: { month } }), api.get('/categories')]);
      setData(dash.data);
      setCategories(cats.data);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [month]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    api.get('/rates').then(({ data }) => setRates(data)).catch(() => setRates([]));
  }, []);

  const history = data?.history.map((h) => ({ ...h, label: monthShort(h.month) })) || [];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Olá, {user?.name?.split(' ')[0]} 👋</h1>
          <p className="muted">Aqui está o resumo das suas finanças.</p>
        </div>
        <div className="head-actions">
          <MonthPicker value={month} onChange={setMonth} />
          <button className="btn btn-primary" onClick={() => setShowForm(true)}><IconPlus /> Nova transação</button>
        </div>
      </div>

      <Alert>{error}</Alert>
      {!data && !error && <Loading />}

      {data && (
        <>
          <div className="stats">
            <div className="stat stat-highlight">
              <div className="stat-icon"><IconWallet /></div>
              <span>Saldo acumulado</span>
              <strong>{money(data.balance)}</strong>
              <small>até o fim de {monthShort(month)}</small>
            </div>
            <div className="stat">
              <div className="stat-icon green"><IconUp /></div>
              <span>Receitas do mês</span>
              <strong className="green">{money(data.income)}</strong>
            </div>
            <div className="stat">
              <div className="stat-icon red"><IconDown /></div>
              <span>Despesas do mês</span>
              <strong className="red">{money(data.expense)}</strong>
            </div>
            <div className="stat">
              <span>Resultado do mês</span>
              <strong className={data.result >= 0 ? 'green' : 'red'}>{money(data.result)}</strong>
              <small>Taxa de poupança: {data.savingsRate}%</small>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <h3>Receitas x Despesas (6 meses)</h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={history}>
                  <CartesianGrid stroke="#27272a" vertical={false} />
                  <XAxis dataKey="label" stroke="#71717a" tickLine={false} axisLine={false} />
                  <YAxis stroke="#71717a" tickLine={false} axisLine={false} width={70}
                    tickFormatter={(v) => v.toLocaleString('pt-BR', { notation: 'compact' })} />
                  <Tooltip {...tooltipStyle} formatter={(v) => money(v)} cursor={{ fill: '#27272a' }} />
                  <Legend />
                  <Bar dataKey="income" name="Receitas" fill="#FACC15" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expense" name="Despesas" fill="#52525b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="card">
              <h3>Despesas por categoria</h3>
              {data.byCategory.length === 0 ? (
                <Empty>Nenhuma despesa neste mês.</Empty>
              ) : (
                <div className="pie-wrap">
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={data.byCategory} dataKey="total" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2} stroke="none">
                        {data.byCategory.map((c) => <Cell key={c.name} fill={c.color} />)}
                      </Pie>
                      <Tooltip {...tooltipStyle} formatter={(v) => money(v)} />
                    </PieChart>
                  </ResponsiveContainer>
                  <ul className="legend">
                    {data.byCategory.map((c) => (
                      <li key={c.name}>
                        <span className="dot" style={{ background: c.color }} />
                        {c.name}
                        <b>{money(c.total)}</b>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-head">
                <h3>Últimas transações</h3>
                <Link to="/transacoes" className="link">Ver todas</Link>
              </div>
              {data.recent.length === 0 ? (
                <Empty>Você ainda não registrou transações. Comece clicando em “Nova transação”.</Empty>
              ) : (
                <ul className="tx-list">
                  {data.recent.map((t) => (
                    <li key={t.id}>
                      <span className="dot" style={{ background: t.category_color || '#52525b' }} />
                      <div>
                        <strong>{t.description}</strong>
                        <small>{t.category_name || 'Sem categoria'} · {dateBR(t.date)}</small>
                      </div>
                      <b className={t.type === 'receita' ? 'green' : 'red'}>
                        {t.type === 'receita' ? '+' : '-'} {money(t.amount)}
                      </b>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="card">
              <div className="card-head">
                <h3>Cotações agora</h3>
                <Link to="/cotacoes" className="link">Converter</Link>
              </div>
              {rates.length === 0 ? (
                <Empty>Cotações indisponíveis no momento.</Empty>
              ) : (
                <ul className="rate-list">
                  {rates.map((r) => (
                    <li key={r.code}>
                      <span className="badge">{r.code}</span>
                      <span className="muted">{r.name}</span>
                      <b>{money(r.bid)}</b>
                      <small className={r.pctChange >= 0 ? 'green' : 'red'}>
                        {r.pctChange >= 0 ? '▲' : '▼'} {Math.abs(r.pctChange).toFixed(2)}%
                      </small>
                    </li>
                  ))}
                </ul>
              )}
              <small className="muted">Fonte: AwesomeAPI</small>
            </div>
          </div>
        </>
      )}

      {showForm && (
        <TransactionForm categories={categories} onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); load(); }} />
      )}
    </div>
  );
}
