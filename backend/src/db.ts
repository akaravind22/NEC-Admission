import 'dotenv/config'
import mysql, { type PoolConnection } from 'mysql2/promise'
import { readFileSync, existsSync } from 'node:fs'
const env = process.env
const host = env.DB_HOST || '127.0.0.1'
const port = Number(env.DB_PORT || 3306)
const key = env.DB_KEY_FILE || (port === 3317 ? '../.local/mysql/public_key.pem' : '')
export const config = {
  host,
  port,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  decimalNumbers: true,
  timezone: 'Z',
  charset: 'utf8mb4',
  ...(key && existsSync(key)
    ? { serverPublicKey: readFileSync(key) }
    : { allowPublicKeyRetrieval: host === '127.0.0.1' }),
}
export const pool = mysql.createPool({ ...config, database: 'campusgate_college', connectionLimit: 12 })
pool.on('connection', (c) => c.query("SET time_zone='+00:00'"))
export const sql = (name: string) => readFileSync('database/' + name + '.sql', 'utf8')
export type Conn = PoolConnection
export async function query(statement: string, values: unknown[] = [], c?: Conn): Promise<any[]> {
  return (await (c || pool).execute(statement, values as any))[0] as any[]
}
export async function one(statement: string, values: unknown[] = [], c?: Conn) {
  return (await query(statement, values, c))[0]
}
export async function insert(statement: string, values: unknown[], c: Conn) {
  return ((await query(statement, values, c)) as any).insertId as number
}
export async function tx<T>(fn: (c: Conn) => Promise<T>) {
  const c = await pool.getConnection()
  try {
    await c.beginTransaction()
    const result = await fn(c)
    await c.commit()
    return result
  } catch (e) {
    await c.rollback()
    throw e
  } finally {
    c.release()
  }
}
export const lock = (c: Conn) => one('SELECT id FROM workflow_lock WHERE id=1 FOR UPDATE', [], c)
export const log = (c: Conn, account: number | null, student: number | null, message: string) =>
  query('INSERT INTO activity(account,student,message) VALUES(?,?,?)', [account, student, message], c)
export const notify = (c: Conn, student: number, message: string) =>
  query('INSERT INTO notifications(student,message) VALUES(?,?)', [student, message], c)
