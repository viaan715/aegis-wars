// Stands in for src/db/index.js on Cloudflare: the same SQL, on the storage of the Durable Object in index.js.
import schema from '../src/db/schema.sql';
import { migrate } from '../src/db/migrate.js';

let storage;
const rows = (sql, params) => storage.sql.exec(sql, ...params).toArray();

const db = {
  exec: (sql) => storage.sql.exec(sql),
  prepare: (sql) => ({
    all: (...params) => rows(sql, params),
    get: (...params) => rows(sql, params)[0],
    run(...params) {
      rows(sql, params);
      return rows('SELECT changes() AS changes, last_insert_rowid() AS lastInsertRowid', [])[0];
    },
  }),
  transaction: (fn) => (...args) => storage.transactionSync(() => fn(...args)),
};
export default db;

export function open(durableStorage) {
  storage = durableStorage;
  migrate(db, schema);
}
