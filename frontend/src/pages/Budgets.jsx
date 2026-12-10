import { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../api.js';
import { money, thisMonth } from '../format.js';
import Modal from '../components/Modal.jsx';
import MonthPicker from '../components/MonthPicker.jsx';
import { Alert, Empty, Loading } from '../components/Feedback.jsx';
import { IconEdit, IconPlus, IconTrash } from '../components/Icons.jsx';

function BudgetForm({ budget, month, categories, onClose, onSaved }) {
  const [form, setForm] = useState({
    category_id: budget?.category_id || '',
    amount: budget?.amount ?? '',
    month: budget?.month || month,
  });
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (budget?.id) await api.put(`/budgets/${budget.id}`, form);
      else await api.post('/budgets', form);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <Modal title={budget?.id ? 'Editar orçamento' : 'Novo orçamento'} onClose={onClose}>
      <form className="form" onSubmit={handleSubmit}>
        <Alert>{error}</Alert>
        <label>
          Categoria de despesa
          <select required value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
            <option value="">Selecione...</option>
            {categories.filter((c) => c.type === 'despesa').map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <div className="row-2">
          <label>Limite (R$)<input type="number" step="0.01" min="0.01" required value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })} /></label>
          <label>Mês<input type="month" required value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} /></label>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary">Salvar</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Budgets() {
  const [month, setMonth] = useState(thisMonth());
  const [items, setItems] = useState(null);
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    return api.get('/budgets', { params: { month } }).then(({ data }) => setItems(data)).catch((e) => setError(errorMessage(e)));
  }, [month]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { api.get('/categories').then(({ data }) => setCategories(data)); }, []);

  async function handleDelete(b) {
    if (!window.confirm(`Excluir o orçamento de ${b.category_name}?`)) return;
    try {
      await api.delete(`/budgets/${b.id}`);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const totalLimit = items?.reduce((s, b) => s + b.amount, 0) || 0;
  const totalSpent = items?.reduce((s, b) => s + b.spent, 0) || 0;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Orçamentos</h1>
          <p className="muted">Defina um limite mensal de gastos por categoria (regra 50/30/20, envelopes etc.).</p>
        </div>
        <div className="head-actions">
          <MonthPicker value={month} onChange={setMonth} />
          <button className="btn btn-primary" onClick={() => setEditing({})}><IconPlus /> Novo</button>
        </div>
      </div>

      <Alert>{error}</Alert>
      {!items && !error && <Loading />}

      {items && items.length > 0 && (
        <div className="mini-stats">
          <span>Orçado: <b>{money(totalLimit)}</b></span>
          <span>Gasto: <b className={totalSpent > totalLimit ? 'red' : 'yellow'}>{money(totalSpent)}</b></span>
          <span>Disponível: <b className={totalLimit - totalSpent >= 0 ? 'green' : 'red'}>{money(totalLimit - totalSpent)}</b></span>
        </div>
      )}

      {items && (items.length === 0 ? (
        <Empty>Nenhum orçamento para este mês. Crie um para acompanhar seus limites de gasto.</Empty>
      ) : (
        <div className="cards-grid">
          {items.map((b) => {
            const pct = Math.round((b.spent / b.amount) * 100);
            const status = pct >= 100 ? 'over' : pct >= 80 ? 'warn' : 'ok';
            return (
              <div className="card budget" key={b.id}>
                <div className="card-head">
                  <span className="chip"><span className="dot" style={{ background: b.category_color }} />{b.category_name}</span>
                  <div>
                    <button className="icon-btn" onClick={() => setEditing(b)} title="Editar"><IconEdit /></button>
                    <button className="icon-btn danger" onClick={() => handleDelete(b)} title="Excluir"><IconTrash /></button>
                  </div>
                </div>
                <div className="budget-values">
                  <strong>{money(b.spent)}</strong>
                  <span className="muted">de {money(b.amount)}</span>
                </div>
                <div className="progress"><div className={`bar ${status}`} style={{ width: `${Math.min(pct, 100)}%` }} /></div>
                <small className={status === 'over' ? 'red' : status === 'warn' ? 'yellow' : 'muted'}>
                  {status === 'over'
                    ? `Limite estourado em ${money(b.spent - b.amount)}`
                    : `${pct}% usado · restam ${money(b.amount - b.spent)}`}
                </small>
              </div>
            );
          })}
        </div>
      ))}

      {editing && (
        <BudgetForm budget={editing} month={month} categories={categories}
          onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />
      )}
    </div>
  );
}
