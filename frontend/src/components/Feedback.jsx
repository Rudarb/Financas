export function Loading({ text = 'Carregando...' }) {
  return (
    <div className="loading">
      <div className="spinner" />
      <span>{text}</span>
    </div>
  );
}

export function Empty({ children }) {
  return <div className="empty">{children}</div>;
}

export function Alert({ children, type = 'error' }) {
  if (!children) return null;
  return <div className={`alert alert-${type}`}>{children}</div>;
}
