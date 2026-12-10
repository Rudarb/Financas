import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { errorMessage } from '../api.js';
import { Logo } from '../components/Layout.jsx';
import { Alert } from '../components/Feedback.jsx';

export function AuthShell({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <section className="auth-hero">
        <Logo />
        <h1>Controle seu dinheiro.<br /><span>Sem complicação.</span></h1>
        <p>Registre receitas e despesas, defina orçamentos por categoria, acompanhe metas e veja cotações em tempo real.</p>
        <ul>
          <li>Visão mensal de saldo, receitas e despesas</li>
          <li>Orçamentos com alerta de limite</li>
          <li>Metas de economia com progresso</li>
        </ul>
      </section>
      <section className="auth-form-wrap">
        <div className="auth-card">
          <h2>{title}</h2>
          <p className="muted">{subtitle}</p>
          {children}
        </div>
      </section>
    </div>
  );
}

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Entrar" subtitle="Acesse sua conta para ver suas finanças.">
      <form onSubmit={handleSubmit} className="form">
        <Alert>{error}</Alert>
        <label>
          E-mail
          <input type="email" required autoFocus value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="voce@email.com" />
        </label>
        <label>
          Senha
          <input type="password" required value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••" />
        </label>
        <button className="btn btn-primary btn-block" disabled={loading}>
          {loading ? 'Entrando...' : 'Entrar'}
        </button>
        {loading && <small className="muted center">O primeiro acesso pode demorar até 1 minuto enquanto o servidor inicia.</small>}
      </form>
      <p className="auth-switch">Ainda não tem conta? <Link to="/cadastro">Criar conta</Link></p>
    </AuthShell>
  );
}
