import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { dateBR } from '../format.js';
import { Alert } from '../components/Feedback.jsx';

export default function Profile() {
  const { user, saveUser, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: user?.name || '', currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState({ type: '', text: '' });

  async function handleSubmit(e) {
    e.preventDefault();
    setMsg({});
    try {
      const { data } = await api.put('/auth/me', form);
      saveUser(data);
      setForm({ ...form, currentPassword: '', newPassword: '' });
      setMsg({ type: 'success', text: 'Dados atualizados com sucesso.' });
    } catch (err) {
      setMsg({ type: 'error', text: errorMessage(err) });
    }
  }

  async function handleDelete() {
    if (!window.confirm('Excluir sua conta e TODOS os seus dados? Essa ação não pode ser desfeita.')) return;
    try {
      await api.delete('/auth/me');
      logout();
      navigate('/login');
    } catch (err) {
      setMsg({ type: 'error', text: errorMessage(err) });
    }
  }

  return (
    <div className="page narrow">
      <div className="page-head">
        <div>
          <h1>Perfil</h1>
          <p className="muted">{user?.email} · membro desde {dateBR(user?.created_at)}</p>
        </div>
      </div>
      <div className="card">
        <form className="form" onSubmit={handleSubmit}>
          <Alert type={msg.type}>{msg.text}</Alert>
          <label>Nome<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <h3>Alterar senha (opcional)</h3>
          <div className="row-2">
            <label>Senha atual<input type="password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} /></label>
            <label>Nova senha<input type="password" minLength={6} value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} /></label>
          </div>
          <button className="btn btn-primary">Salvar alterações</button>
        </form>
      </div>
      <div className="card danger-zone">
        <h3>Zona de perigo</h3>
        <p className="muted">Excluir a conta remove permanentemente transações, categorias, orçamentos e metas.</p>
        <button className="btn btn-danger" onClick={handleDelete}>Excluir minha conta</button>
      </div>
    </div>
  );
}
