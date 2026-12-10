import { useEffect, useState } from 'react';
import api, { errorMessage } from '../api.js';
import Modal from '../components/Modal.jsx';
import { Alert, Loading } from '../components/Feedback.jsx';
import { IconEdit, IconPlus, IconTrash } from '../components/Icons.jsx';

const COLORS = ['#FACC15', '#F59E0B', '#FB923C', '#EF4444', '#EC4899', '#A855F7', '#3B82F6', '#06B6D4', '#22C55E', '#84CC16', '#9CA3AF'];

function CategoryForm({ category, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: category?.name || '',
    type: category?.type || 'despesa',
    color: category?.color || '#FACC15',
  });
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (category?.id) await api.put(`/categories/${category.id}`, form);
      else await api.post('/categories', form);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <Modal title={category?.id ? 'Editar categoria' : 'Nova categoria'} onClose={onClose}>
      <form className="form" onSubmit={handleSubmit}>
        <Alert>{error}</Alert>
        <label>Nome<input required autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label>
          Tipo
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="despesa">Despesa</option>
            <option value="receita">Receita</option>
          </select>
        </label>
        <div>
          <span className="label">Cor</span>
          <div className="colors">
            {COLORS.map((c) => (
              <button type="button" key={c} className={`color ${form.color === c ? 'selected' : ''}`}
                style={{ background: c }} onClick={() => setForm({ ...form, color: c })} aria-label={c} />
            ))}
          </div>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary">Salvar</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Categories() {
  const [items, setItems] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const load = () => api.get('/categories').then(({ data }) => setItems(data)).catch((e) => setError(errorMessage(e)));
  useEffect(() => { load(); }, []);

  async function handleDelete(c) {
    const msg = c.transactions_count
      ? `"${c.name}" tem ${c.transactions_count} transação(ões). Elas ficarão sem categoria. Excluir mesmo assim?`
      : `Excluir a categoria "${c.name}"?`;
    if (!window.confirm(msg)) return;
    try {
      await api.delete(`/categories/${c.id}`);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const group = (type) => items?.filter((c) => c.type === type) || [];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Categorias</h1>
          <p className="muted">Organize suas receitas e despesas.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing({})}><IconPlus /> Nova categoria</button>
      </div>
      <Alert>{error}</Alert>
      {!items && !error && <Loading />}
      {items && (
        <div className="grid-2">
          {[['despesa', 'Despesas'], ['receita', 'Receitas']].map(([type, title]) => (
            <div className="card" key={type}>
              <h3>{title}</h3>
              <ul className="cat-list">
                {group(type).map((c) => (
                  <li key={c.id}>
                    <span className="dot lg" style={{ background: c.color }} />
                    <div>
                      <strong>{c.name}</strong>
                      <small className="muted">{c.transactions_count} transação(ões)</small>
                    </div>
                    <button className="icon-btn" onClick={() => setEditing(c)} title="Editar"><IconEdit /></button>
                    <button className="icon-btn danger" onClick={() => handleDelete(c)} title="Excluir"><IconTrash /></button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      {editing && (
        <CategoryForm category={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />
      )}
    </div>
  );
}
