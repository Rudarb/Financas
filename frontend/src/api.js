import axios from 'axios';

// Cliente HTTP: todas as requisições assíncronas ao backend passam por aqui
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3333/api',
  timeout: 60000, // o plano gratuito do Render pode levar ~50s para "acordar"
});

// Anexa o token JWT em toda requisição
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Se o token expirar, volta para o login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !err.config.url.includes('/auth/login')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export function errorMessage(err) {
  if (err.code === 'ECONNABORTED') return 'O servidor demorou para responder. Tente novamente.';
  if (!err.response) return 'Não foi possível conectar ao servidor.';
  return err.response.data?.error || 'Ocorreu um erro inesperado.';
}

export default api;
