import { spawn, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
const bin = process.env.MYSQLD || 'mysqld.exe'
const base = resolve('../.local').replaceAll('\\', '/')
const data = base + '/mysql'
const init = base + '/first-run.sql'
const opts = ['--no-defaults', '--datadir=' + data, '--console', '--secure-file-priv=NULL']
if (!existsSync(data)) {
  if (existsSync('.env'))
    throw Error(
      'An .env already exists. Use db:setup with that server, or move .env before initializing this instance.',
    )
  mkdirSync(base, { recursive: true })
  const password = randomBytes(24).toString('hex')
  const result = spawnSync(bin, [...opts, '--initialize-insecure'], {
    stdio: 'inherit',
    windowsHide: true,
  })
  if (result.error || result.status) throw result.error || Error('MySQL initialization failed')
  writeFileSync(
    init,
    `ALTER USER 'root'@'localhost' IDENTIFIED BY '${randomBytes(30).toString('hex')}';
CREATE USER 'campusgate'@'127.0.0.1' IDENTIFIED BY '${password}';
GRANT ALL ON \`campusgate\\_student\`.* TO 'campusgate'@'127.0.0.1';
GRANT ALL ON \`campusgate\\_college\`.* TO 'campusgate'@'127.0.0.1';
`,
  )
  writeFileSync(
    '.env',
    `DB_HOST=127.0.0.1\nDB_PORT=3317\nDB_USER=campusgate\nDB_PASSWORD=${password}\nPORT=4000\nDEMO_MAIL=true\nSECURE_COOKIE=false\n`,
    { flag: 'wx' },
  )
}
const child = spawn(
  bin,
  [
    ...opts,
    '--port=3317',
    '--bind-address=127.0.0.1',
    '--mysqlx=0',
    '--innodb-buffer-pool-size=64M',
    ...(existsSync(init) ? ['--init-file=' + init] : []),
  ],
  { stdio: ['inherit', 'inherit', 'pipe'], windowsHide: true },
)
child.stderr.on('data', async (chunk) => {
  process.stderr.write(chunk)
  if (chunk.toString().includes('ready for connections') && existsSync(init)) {
    const { renameSync } = await import('node:fs')
    renameSync(init, base + '/bootstrap.private')
  }
})
child.on('exit', (code) => (process.exitCode = code || 0))
process.on('SIGINT', () => {})
