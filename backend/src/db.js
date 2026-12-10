import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

// O PostgreSQL devolve NUMERIC como string; convertemos para número
pg.types.setTypeParser(1700, (value) => parseFloat(value));
// DATE (1082) como string "AAAA-MM-DD", sem conversão de fuso
pg.types.setTypeParser(1082, (value) => value);

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL não definida. Copie .env.example para .env e preencha.');
  process.exit(1);
}

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false,
  max: 10,
});

export const query = (text, params) => pool.query(text, params);
