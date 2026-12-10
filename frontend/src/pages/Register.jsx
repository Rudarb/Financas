import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { errorMessage } from '../api.js';
import { AuthShell } from './Login.jsx';
import { Alert } from '../components/Feedback.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) return setError('As senhas não conferem.');
    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Criar conta" subtitle="Leva menos de um minuto. Já criamos categorias padrão para você.">
      <form onSubmit={handleSubmit} className="form">
        <Alert>{error}</Alert>
        <label>Nome<input required autoFocus value={form.name} onChange={set('name')} placeholder="Seu nome" /></label>
        <label>E-mail<input type="email" required value={form.email} onChange={set('email')} placeholder="voce@email.com" /></label>
        <div className="row-2">
          <label>Senha<input type="password" required minLength={6} value={form.password} onChange={set('password')} placeholder="mín. 6 caracteres" /></label>
          <label>Confirmar<input type="password" required value={form.confirm} onChange={set('confirm')} placeholder="repita a senha" /></label>
        </div>
        <button className="btn btn-primary btn-block" disabled={loading}>
          {loading ? 'Criando...' : 'Criar conta'}
        </button>
      </form>
      <p className="auth-switch">Já tem conta? <Link to="/login">Entrar</Link></p>
    </AuthShell>
  );
}
