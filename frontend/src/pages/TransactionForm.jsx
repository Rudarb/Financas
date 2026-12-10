import { useState } from 'react';
import api, { errorMessage } from '../api.js';
import { today } from '../format.js';
import Modal from '../components/Modal.jsx';
import { Alert } from '../components/Feedback.jsx';

// Formulário reutilizado para criar e editar transações
export default function TransactionForm({ transaction, categories, onClose, onSaved }) {
  const editing = !!transaction?.id;
  const [form, setForm] = useState({
    type: transaction?.type || 'despesa',
    description: transaction?.description || '',
    amount: transaction?.amount ?? '',
    date: transaction?.date || today(),
    category_id: transaction?.category_id || '',
    notes: transaction?.notes || '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const options = categories.filter((c) => c.type === form.type);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = { ...form, category_id: form.category_id || null };
      if (editing) await api.put(`/transactions/${transaction.id}`, payload);
      else await api.post('/transactions', payload);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={editing ? 'Editar transação' : 'Nova transação'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="form">
        <Alert>{error}</Alert>
        <div className="segmented">
          {['despesa', 'receita'].map((t) => (
            <button type="button" key={t}
              className={form.type === t ? `active ${t}` : ''}
              onClick={() => setForm({ ...form, type: t, category_id: '' })}>
              {t === 'despesa' ? 'Despesa' : 'Receita'}
            </button>
          ))}
        </div>
        <label>Descrição<input required value={form.description} onChange={set('description')} placeholder="Ex.: Supermercado" /></label>
        <div className="row-2">
          <label>Valor (R$)<input type="number" step="0.01" min="0.01" required value={form.amount} onChange={set('amount')} placeholder="0,00" /></label>
          <label>Data<input type="date" required value={form.date} onChange={set('date')} /></label>
        </div>
        <label>
          Categoria
          <select value={form.category_id} onChange={set('category_id')}>
            <option value="">Sem categoria</option>
            {options.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label>Observações<textarea rows={2} value={form.notes} onChange={set('notes')} placeholder="Opcional" /></label>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</button>
        </div>
      </form>
    </Modal>
  );
}
