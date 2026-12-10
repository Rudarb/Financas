import { useEffect, useState } from 'react';
import api, { errorMessage } from '../api.js';
import { money } from '../format.js';
import { Alert, Loading } from '../components/Feedback.jsx';

export default function Rates() {
  const [rates, setRates] = useState(null);
  const [error, setError] = useState('');
  const [conv, setConv] = useState({ from: 'USD', amount: 100 });
  const [result, setResult] = useState(null);

  function load() {
    setError('');
    api.get('/rates').then(({ data }) => setRates(data)).catch((e) => setError(errorMessage(e)));
  }
  useEffect(load, []);

  async function convert(e) {
    e.preventDefault();
    try {
      const { data } = await api.get('/rates/convert', { params: conv });
      setResult(data);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Cotações</h1>
          <p className="muted">Dados em tempo real da AwesomeAPI (API externa), consultados pelo nosso backend.</p>
        </div>
        <button className="btn btn-outline" onClick={load}>Atualizar</button>
      </div>
      <Alert>{error}</Alert>
      {!rates && !error && <Loading />}
      {rates && (
        <div className="cards-grid">
          {rates.map((r) => (
            <div className="card rate" key={r.code}>
              <div className="card-head">
                <span className="badge">{r.code}</span>
                <small className={r.pctChange >= 0 ? 'green' : 'red'}>
                  {r.pctChange >= 0 ? '▲' : '▼'} {Math.abs(r.pctChange).toFixed(2)}%
                </small>
              </div>
              <span className="muted">{r.name}</span>
              <strong className="rate-value">{money(r.bid)}</strong>
              <small className="muted">Mín {money(r.low)} · Máx {money(r.high)}</small>
              <small className="muted">Atualizado: {r.updatedAt}</small>
            </div>
          ))}
        </div>
      )}

      <div className="card converter">
        <h3>Conversor para Real (BRL)</h3>
        <form className="converter-form" onSubmit={convert}>
          <input type="number" step="0.01" min="0" value={conv.amount} onChange={(e) => setConv({ ...conv, amount: e.target.value })} />
          <select value={conv.from} onChange={(e) => setConv({ ...conv, from: e.target.value })}>
            {(rates || [{ code: 'USD' }]).map((r) => <option key={r.code} value={r.code}>{r.code}</option>)}
          </select>
          <button className="btn btn-primary">Converter</button>
        </form>
        {result && (
          <p className="converter-result">
            {result.amount} {result.from} = <b>{money(result.result)}</b>
            <small className="muted"> (1 {result.from} = {money(result.rate)})</small>
          </p>
        )}
      </div>
    </div>
  );
}
