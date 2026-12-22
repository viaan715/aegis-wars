// Stands in for #db (server/src/db/index.js): the same SQL, on an in-memory SQLite. backend.js saves it.
import initSqlJs from 'sql.js/dist/sql-asm.js';
import schema from '../../server/src/db/schema.sql?raw';

const TABLES = [
  'users', 'favorites', 'pantry_items', 'meal_plans', 'meal_plan_items', 'grocery_list_items',
  'custom_recipes', 'recipe_ratings', 'receipts', 'receipt_items', 'shopping_extras', 'shopping_trips',
];
// These grow every week, so each plan or receipt gets a document of its own (documents have a size limit).
const SPLIT_BY = { meal_plan_items: 'meal_plan_id', grocery_list_items: 'meal_plan_id', receipt_items: 'receipt_id' };

let SQL;
let sqlite;

function rows(sql, params) {
  const statement = sqlite.prepare(sql);
  try {
    statement.bind(params);
    const found = [];
    while (statement.step()) found.push(statement.getAsObject());
    return found;
  } finally {
    statement.free();
  }
}

const db = {
  prepare: (sql) => ({
    all: (...params) => rows(sql, params),
    get: (...params) => rows(sql, params)[0],
    run(...params) {
      sqlite.run(sql, params);
      return {
        changes: sqlite.getRowsModified(),
        lastInsertRowid: rows('SELECT last_insert_rowid() AS id', [])[0].id,
      };
    },
  }),
  transaction: (fn) => (...args) => {
    sqlite.run('SAVEPOINT t');
    try {
      const result = fn(...args);
      sqlite.run('RELEASE t');
      return result;
    } catch (err) {
      sqlite.run('ROLLBACK TO t');
      sqlite.run('RELEASE t');
      throw err;
    }
  },
};
export default db;

export async function init() {
  SQL = await initSqlJs();
}

/** Replaces everything in memory with the saved documents: a Map of document id to rows. */
export function load(saved) {
  sqlite?.close();
  sqlite = new SQL.Database();
  sqlite.run(schema);
  for (const [id, savedRows] of saved) {
    const table = id.split(':')[0];
    if (!TABLES.includes(table)) continue;
    const columns = rows(`PRAGMA table_info(${table})`, []).map((c) => c.name);
    for (const row of savedRows) {
      const known = columns.filter((c) => c in row);
      sqlite.run(
        `INSERT OR REPLACE INTO ${table} (${known.join(', ')}) VALUES (${known.map(() => '?').join(', ')})`,
        known.map((c) => row[c])
      );
    }
  }
  sqlite.run("INSERT OR IGNORE INTO users (id, email, name, created_at) VALUES (1, '', '', '')");
  sqlite.run('PRAGMA foreign_keys = ON');
}

/** Everything in memory, as a Map of document id to rows. */
export function dump() {
  const documents = new Map();
  for (const table of TABLES) {
    for (const row of rows(`SELECT * FROM ${table} ORDER BY rowid`, [])) {
      const id = SPLIT_BY[table] ? `${table}:${row[SPLIT_BY[table]]}` : table;
      if (!documents.has(id)) documents.set(id, []);
      documents.get(id).push(row);
    }
  }
  return documents;
}
