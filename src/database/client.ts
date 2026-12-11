import { open } from '@op-engineering/op-sqlite';
import type { Data } from '../types';

type Value = string | number;
export type Statement = [sql: string] | [sql: string, values: Value[]];

const schema: Statement[] = [
  [
    'CREATE TABLE IF NOT EXISTS expenses (id INTEGER PRIMARY KEY, title TEXT NOT NULL, amount INTEGER NOT NULL CHECK(amount > 0), category TEXT NOT NULL, date TEXT NOT NULL)',
  ],
  [
    'CREATE TABLE IF NOT EXISTS people (id INTEGER PRIMARY KEY, name TEXT NOT NULL COLLATE NOCASE UNIQUE)',
  ],
  [
    "CREATE TABLE IF NOT EXISTS loans (id INTEGER PRIMARY KEY, person_id INTEGER NOT NULL REFERENCES people(id), title TEXT NOT NULL, amount INTEGER NOT NULL CHECK(amount > 0), direction TEXT NOT NULL CHECK(direction IN ('lent', 'borrowed')), date TEXT NOT NULL)",
  ],
  [
    'CREATE TABLE IF NOT EXISTS repayments (id INTEGER PRIMARY KEY, loan_id INTEGER NOT NULL REFERENCES loans(id), amount INTEGER NOT NULL CHECK(amount > 0), date TEXT NOT NULL)',
  ],
  [
    'CREATE TABLE IF NOT EXISTS groups (id INTEGER PRIMARY KEY, name TEXT NOT NULL, closed INTEGER NOT NULL DEFAULT 0)',
  ],
  [
    'CREATE TABLE IF NOT EXISTS members (id INTEGER PRIMARY KEY, group_id INTEGER NOT NULL REFERENCES groups(id), name TEXT NOT NULL COLLATE NOCASE, is_self INTEGER NOT NULL DEFAULT 0, UNIQUE(group_id, name))',
  ],
  [
    'CREATE TABLE IF NOT EXISTS group_expenses (id INTEGER PRIMARY KEY, group_id INTEGER NOT NULL REFERENCES groups(id), payer_id INTEGER NOT NULL REFERENCES members(id), title TEXT NOT NULL, amount INTEGER NOT NULL CHECK(amount > 0), category TEXT NOT NULL, date TEXT NOT NULL)',
  ],
  [
    'CREATE TABLE IF NOT EXISTS shares (expense_id INTEGER NOT NULL REFERENCES group_expenses(id) ON DELETE CASCADE, member_id INTEGER NOT NULL REFERENCES members(id), amount INTEGER NOT NULL CHECK(amount >= 0), PRIMARY KEY(expense_id, member_id))',
  ],
  [
    'CREATE TABLE IF NOT EXISTS settlements (id INTEGER PRIMARY KEY, group_id INTEGER NOT NULL REFERENCES groups(id), from_id INTEGER NOT NULL REFERENCES members(id), to_id INTEGER NOT NULL REFERENCES members(id), amount INTEGER NOT NULL CHECK(amount > 0), date TEXT NOT NULL, CHECK(from_id != to_id))',
  ],
];

let connection: ReturnType<typeof initialize> | undefined;

async function initialize() {
  const db = open({ name: 'splitmate.sqlite' });
  try {
    await db.execute('PRAGMA foreign_keys = ON');
    const version = (await db.execute('PRAGMA user_version')).rows[0]
      ?.user_version;
    if (version === 0) {
      await db.executeBatch([...schema, ['PRAGMA user_version = 1']]);
    } else if (version !== 1) {
      throw new Error('Unsupported ledger database version.');
    }
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

async function database() {
  connection ??= initialize();
  try {
    return await connection;
  } catch (error) {
    connection = undefined;
    throw error;
  }
}

export async function readData(): Promise<Data> {
  const db = await database();
  async function rows<K extends keyof Data>(query: string): Promise<Data[K]> {
    return (await db.execute(query)).rows as unknown as Data[K];
  }
  return {
    expenses: await rows<'expenses'>(
      'SELECT * FROM expenses ORDER BY date DESC, id DESC',
    ),
    people: await rows<'people'>('SELECT * FROM people ORDER BY name'),
    loans: await rows<'loans'>(
      'SELECT * FROM loans ORDER BY date DESC, id DESC',
    ),
    repayments: await rows<'repayments'>(
      'SELECT * FROM repayments ORDER BY date DESC, id DESC',
    ),
    groups: await rows<'groups'>(
      'SELECT * FROM groups ORDER BY closed, id DESC',
    ),
    members: await rows<'members'>('SELECT * FROM members ORDER BY id'),
    groupExpenses: await rows<'groupExpenses'>(
      'SELECT * FROM group_expenses ORDER BY date DESC, id DESC',
    ),
    shares: await rows<'shares'>('SELECT * FROM shares ORDER BY member_id'),
    settlements: await rows<'settlements'>(
      'SELECT * FROM settlements ORDER BY date DESC, id DESC',
    ),
  };
}

export async function writeData(statements: Statement[]) {
  const db = await database();
  await db.executeBatch(statements);
}
