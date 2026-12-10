import { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../api.js';
import { dateBR, money, thisMonth } from '../format.js';
import MonthPicker from '../components/MonthPicker.jsx';
import { Alert, Empty, Loading } from '../components/Feedback.jsx';
import { IconEdit, IconPlus, IconTrash } from '../components/Icons.jsx';
import TransactionForm from './TransactionForm.jsx';

export default function Transactions() {
  const [month, setMonth] = useState(thisMonth());
  const [filters, setFilters] = useState({ type: '', category_id: '', search: '' });
  const [items, setItems] = useState(null);
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null); // null = fechado, {} = novo, obj = editar
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const params = { month, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) };
      const { data } = await api.get('/transactions', { params });
      setItems(data);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [month, filters]);

  useEffect(() => {
    const t = setTimeout(load, 250); // pequeno atraso para a busca por texto
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    api.get('/categories').then(({ data }) => setCategories(data));
  }, []);

  async function handleDelete(t) {
    if (!window.confirm(`Excluir "${t.description}"?`)) return;
    try {
      await api.delete(`/transactions/${t.id}`);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const income = items?.filter((t) => t.type === 'receita').reduce((s, t) => s + t.amount, 0) || 0;
  const expense = items?.filter((t) => t.type === 'despesa').reduce((s, t) => s + t.amount, 0) || 0;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Transações</h1>
          <p className="muted">Cadastre, consulte, edite e exclua suas receitas e despesas.</p>
        </div>
        <div className="head-actions">
          <MonthPicker value={month} onChange={setMonth} />
          <button className="btn btn-primary" onClick={() => setEditing({})}><IconPlus /> Nova</button>
        </div>
      </div>

      <div className="card filters">
        <input placeholder="Buscar por descrição..." value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
        <select value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value, category_id: '' })}>
          <option value="">Todos os tipos</option>
          <option value="receita">Receitas</option>
          <option value="despesa">Despesas</option>
        </select>
        <select value={filters.category_id} onChange={(e) => setFilters({ ...filters, category_id: e.target.value })}>
          <option value="">Todas as categorias</option>
          {categories.filter((c) => !filters.type || c.type === filters.type).map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      <div className="mini-stats">
        <span>Receitas: <b className="green">{money(income)}</b></span>
        <span>Despesas: <b className="red">{money(expense)}</b></span>
        <span>Saldo: <b className={income - expense >= 0 ? 'green' : 'red'}>{money(income - expense)}</b></span>
      </div>

      <Alert>{error}</Alert>
      {!items && !error && <Loading />}

      {items && (items.length === 0 ? (
        <Empty>Nenhuma transação encontrada para este filtro.</Empty>
      ) : (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr><th>Data</th><th>Descrição</th><th>Categoria</th><th className="right">Valor</th><th /></tr>
            </thead>
            <tbody>
              {items.map((t) => (
                <tr key={t.id}>
                  <td>{dateBR(t.date)}</td>
                  <td>
                    <strong>{t.description}</strong>
                    {t.notes && <small className="muted block">{t.notes}</small>}
                  </td>
                  <td>
                    <span className="chip">
                      <span className="dot" style={{ background: t.category_color || '#52525b' }} />
                      {t.category_name || 'Sem categoria'}
                    </span>
                  </td>
                  <td className={`right ${t.type === 'receita' ? 'green' : 'red'}`}>
                    <b>{t.type === 'receita' ? '+' : '-'} {money(t.amount)}</b>
                  </td>
                  <td className="actions">
                    <button className="icon-btn" title="Editar" onClick={() => setEditing(t)}><IconEdit /></button>
                    <button className="icon-btn danger" title="Excluir" onClick={() => handleDelete(t)}><IconTrash /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}

      {editing && (
        <TransactionForm transaction={editing} categories={categories} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); }} />
      )}
    </div>
  );
}
