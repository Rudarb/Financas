import { useEffect, useState } from 'react';
import api, { errorMessage } from '../api.js';
import { dateBR, money } from '../format.js';
import Modal from '../components/Modal.jsx';
import { Alert, Empty, Loading } from '../components/Feedback.jsx';
import { IconEdit, IconPlus, IconTrash } from '../components/Icons.jsx';

function GoalForm({ goal, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: goal?.name || '',
    target_amount: goal?.target_amount ?? '',
    current_amount: goal?.current_amount ?? 0,
    deadline: goal?.deadline || '',
  });
  const [error, setError] = useState('');
  const set = (f) => (e) => setForm({ ...form, [f]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (goal?.id) await api.put(`/goals/${goal.id}`, form);
      else await api.post('/goals', form);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <Modal title={goal?.id ? 'Editar meta' : 'Nova meta'} onClose={onClose}>
      <form className="form" onSubmit={handleSubmit}>
        <Alert>{error}</Alert>
        <label>Nome<input required autoFocus value={form.name} onChange={set('name')} placeholder="Ex.: Reserva de emergência" /></label>
        <div className="row-2">
          <label>Valor alvo (R$)<input type="number" step="0.01" min="0.01" required value={form.target_amount} onChange={set('target_amount')} /></label>
          <label>Já guardado (R$)<input type="number" step="0.01" min="0" value={form.current_amount} onChange={set('current_amount')} /></label>
        </div>
        <label>Prazo<input type="date" value={form.deadline} onChange={set('deadline')} /></label>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary">Salvar</button>
        </div>
      </form>
    </Modal>
  );
}

function monthsUntil(deadline) {
  if (!deadline) return null;
  const now = new Date();
  const d = new Date(`${deadline}T00:00:00`);
  return Math.max(1, (d.getFullYear() - now.getFullYear()) * 12 + d.getMonth() - now.getMonth());
}

export default function Goals() {
  const [items, setItems] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const load = () => api.get('/goals').then(({ data }) => setItems(data)).catch((e) => setError(errorMessage(e)));
  useEffect(() => { load(); }, []);

  async function handleDelete(g) {
    if (!window.confirm(`Excluir a meta "${g.name}"?`)) return;
    try {
      await api.delete(`/goals/${g.id}`);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function deposit(g) {
    const value = window.prompt(`Quanto você guardou para "${g.name}"? (R$)`);
    const amount = Number(String(value || '').replace(',', '.'));
    if (!amount || amount <= 0) return;
    try {
      await api.put(`/goals/${g.id}`, { ...g, current_amount: g.current_amount + amount });
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Metas</h1>
          <p className="muted">Acompanhe seus objetivos de economia.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing({})}><IconPlus /> Nova meta</button>
      </div>
      <Alert>{error}</Alert>
      {!items && !error && <Loading />}
      {items && (items.length === 0 ? (
        <Empty>Nenhuma meta ainda. Que tal começar por uma reserva de emergência?</Empty>
      ) : (
        <div className="cards-grid">
          {items.map((g) => {
            const pct = Math.min(100, Math.round((g.current_amount / g.target_amount) * 100));
            const missing = Math.max(0, g.target_amount - g.current_amount);
            const months = monthsUntil(g.deadline);
            return (
              <div className="card goal" key={g.id}>
                <div className="card-head">
                  <h3>{g.name}</h3>
                  <div>
                    <button className="icon-btn" onClick={() => setEditing(g)} title="Editar"><IconEdit /></button>
                    <button className="icon-btn danger" onClick={() => handleDelete(g)} title="Excluir"><IconTrash /></button>
                  </div>
                </div>
                <div className="goal-ring" style={{ '--p': pct }}><span>{pct}%</span></div>
                <div className="budget-values center">
                  <strong>{money(g.current_amount)}</strong>
                  <span className="muted">de {money(g.target_amount)}</span>
                </div>
                {pct >= 100 ? (
                  <small className="green center">Meta atingida! 🎉</small>
                ) : (
                  <small className="muted center">
                    Faltam {money(missing)}
                    {months && <> · {money(missing / months)}/mês até {dateBR(g.deadline)}</>}
                  </small>
                )}
                {pct < 100 && <button className="btn btn-outline btn-block" onClick={() => deposit(g)}>+ Guardar valor</button>}
              </div>
            );
          })}
        </div>
      ))}
      {editing && <GoalForm goal={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
    </div>
  );
}
