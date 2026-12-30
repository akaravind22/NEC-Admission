import mysql from 'mysql2/promise'
import { config, sql } from '../src/db'
const c = await mysql.createConnection({ ...config, multipleStatements: true })
try {
  await c.query("SET time_zone='+00:00'")
  await c.query(sql('01-schema'))
  const [rows] = await c.query<mysql.RowDataPacket[]>('SELECT COUNT(*) AS total FROM accounts')
  if (!rows[0].total) {
    await c.query(sql('02-sample'))
    console.log('Loaded fictional accounts and admission records.')
  }
  await c.query(sql('03-rank'))
  console.table(
    (
      await c.query(
        'SELECT number,name,marks,cutoff,merit,seat FROM roster ORDER BY merit IS NULL,merit,id LIMIT 10',
      )
    )[0],
  )
} finally {
  await c.end()
}
