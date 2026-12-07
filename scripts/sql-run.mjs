// Ejecuta un archivo SQL contra la Supabase Management API (project database/query).
// Uso: node scripts/sql-run.mjs <ruta.sql>   (usa SUPABASE_ACCESS_TOKEN del entorno)
import { readFileSync } from 'node:fs';

const ref = 'vxviljkrqbtjyxyluzlu';
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!token) { console.error('Falta SUPABASE_ACCESS_TOKEN'); process.exit(1); }

const file = process.argv[2];
if (!file) { console.error('Falta la ruta del .sql'); process.exit(1); }

const sql = readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: sql }),
});
const text = await res.text();
console.log('HTTP', res.status);
if (res.ok) {
  try { const data = JSON.parse(text);
    if (Array.isArray(data)) console.table(data);
    else console.log(JSON.stringify(data, null, 2));
  } catch { console.log(text); }
} else {
  console.log(text);
  process.exit(2);
}
