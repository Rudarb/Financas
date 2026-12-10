import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import {
  IconCoin, IconHome, IconList, IconLogout, IconMenu, IconPie, IconTag, IconTarget, IconUser, IconX,
} from './Icons.jsx';

const links = [
  { to: '/', label: 'Visão geral', icon: IconHome, end: true },
  { to: '/transacoes', label: 'Transações', icon: IconList },
  { to: '/categorias', label: 'Categorias', icon: IconTag },
  { to: '/orcamentos', label: 'Orçamentos', icon: IconPie },
  { to: '/metas', label: 'Metas', icon: IconTarget },
  { to: '/cotacoes', label: 'Cotações', icon: IconCoin },
  { to: '/perfil', label: 'Perfil', icon: IconUser },
];

export function Logo() {
  return (
    <div className="logo">
      <span className="logo-mark">$</span>
      <span>Finanças<b>+</b></span>
    </div>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="app">
      <header className="topbar">
        <button className="icon-btn" onClick={() => setOpen(true)} aria-label="Abrir menu"><IconMenu /></button>
        <Logo />
      </header>

      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-head">
          <Logo />
          <button className="icon-btn only-mobile" onClick={() => setOpen(false)} aria-label="Fechar menu"><IconX /></button>
        </div>
        <nav>
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className="nav-link">
              <Icon /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-user">
          <div className="avatar">{user?.name?.[0]?.toUpperCase()}</div>
          <div className="user-info">
            <strong>{user?.name}</strong>
            <small>{user?.email}</small>
          </div>
          <button className="icon-btn" onClick={handleLogout} title="Sair"><IconLogout /></button>
        </div>
      </aside>
      {open && <div className="backdrop" onClick={() => setOpen(false)} />}

      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
