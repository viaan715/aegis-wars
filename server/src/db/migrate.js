/** Creates the tables, and adds the columns that a database from an older version lacks. */
export function migrate(db, schema) {
  db.exec(schema);
  const add = (table, column, type) => {
    const columns = db.prepare(`PRAGMA table_info(${table})`).all();
    if (!columns.some((c) => c.name === column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
  };
  add('users', 'email_verified', 'INTEGER NOT NULL DEFAULT 0');
  add('users', 'session_version', 'INTEGER NOT NULL DEFAULT 0');
  add('users', 'calorie_goal', 'INTEGER');
  add('users', 'kitchen_id', 'INTEGER REFERENCES users(id) ON DELETE SET NULL');
  add('pantry_items', 'location', "TEXT NOT NULL DEFAULT 'pantry'");
  add('shopping_trips', 'remind_at', 'TEXT');
  add('shopping_trips', 'remind_tries', 'INTEGER NOT NULL DEFAULT 0');
}
