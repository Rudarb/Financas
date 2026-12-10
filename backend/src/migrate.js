import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Cria as tabelas se ainda não existirem. É executado ao iniciar o servidor
// e também pode ser chamado manualmente com "npm run migrate".
export async function migrate() {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
  await pool.query(sql);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  migrate()
    .then(() => {
      console.log('Tabelas criadas/verificadas com sucesso.');
      return pool.end();
    })
    .catch((err) => {
      console.error('Erro na migração:', err.message);
      process.exit(1);
    });
}
