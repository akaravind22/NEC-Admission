import { spawn, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { once } from 'node:events'
import mysql from 'mysql2/promise'
const bin = process.env.MYSQLD || 'mysqld.exe'
const base = resolve('tmp')
mkdirSync(base, { recursive: true })
const folder = mkdtempSync(resolve(base, 'mysql-test-'))
const init = folder + '/init.sql'
const key = folder + '/public_key.pem'
const password = randomBytes(24).toString('hex')
const args = [
  '--no-defaults',
  '--console',
  '--datadir=' + folder.replaceAll('\\', '/'),
  '--secure-file-priv=NULL',
  '--skip-log-bin',
  '--innodb-buffer-pool-size=48M',
]
const result = spawnSync(bin, [...args, '--initialize-insecure'], {
  encoding: 'utf8',
  windowsHide: true,
})
if (result.error || result.status) throw result.error || Error(result.stderr)
writeFileSync(
  init,
  `ALTER USER 'root'@'localhost' IDENTIFIED BY '${randomBytes(24).toString('hex')}';
CREATE USER 'cgtest'@'127.0.0.1' IDENTIFIED BY '${password}';
GRANT ALL ON \`campusgate\\_student\`.* TO 'cgtest'@'127.0.0.1';
GRANT ALL ON \`campusgate\\_college\`.* TO 'cgtest'@'127.0.0.1';
GRANT SHUTDOWN ON *.* TO 'cgtest'@'127.0.0.1';
`,
)
const server = spawn(
  bin,
  [
    ...args,
    '--init-file=' + init.replaceAll('\\', '/'),
    '--bind-address=127.0.0.1',
    '--port=3318',
    '--mysqlx=0',
  ],
  { windowsHide: true },
)
const exited = once(server, 'exit')
let conn
try {
  await new Promise((done, fail) => {
    const timer = setTimeout(() => fail(Error('Test server startup timed out')), 30000)
    server.stderr.on('data', (chunk) => {
      const line = String(chunk)
      if (line.includes('ERROR')) console.error(line)
      if (line.includes('ready for connections')) {
        clearTimeout(timer)
        done()
      }
    })
    server.once('exit', () => {
      clearTimeout(timer)
      fail(Error('Check port 3318'))
    })
  })
  conn = await mysql.createConnection({
    user: 'cgtest',
    host: '127.0.0.1',
    port: 3318,
    password,
    serverPublicKey: readFileSync(key),
  })
  const env = {
    ...process.env,
    NODE_ENV: 'test',
    DB_HOST: '127.0.0.1',
    DB_PORT: '3318',
    DB_USER: 'cgtest',
    DB_PASSWORD: password,
    DB_KEY_FILE: key,
    DEMO_MAIL: 'true',
    SECURE_COOKIE: 'false',
  }
  const test = spawn(
    process.execPath,
    [
      '--import',
      'tsx',
      '--test',
      process.argv.includes('--browser') ? 'tests/browser.test.ts' : 'tests/workflow.test.ts',
    ],
    { stdio: 'inherit', env, windowsHide: true },
  )
  process.exitCode = (await once(test, 'exit'))[0] ?? 1
} finally {
  if (conn) {
    await conn.query('SHUTDOWN')
    await conn.end()
  } else if (server.exitCode === null) server.kill()
  await exited
  if (dirname(folder) === base && folder.startsWith(resolve(base, 'mysql-test-')))
    rmSync(folder, { recursive: true, maxRetries: 4 })
}
