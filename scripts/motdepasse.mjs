/*
  Choisit le mot de passe de l'espace prive (/admin).
    npm run motdepasse             pour l'ordinateur (.dev.vars, ignore par git)
    npm run motdepasse -- --en-ligne   pour le vrai site (secrets Cloudflare)
  Seule l'empreinte est enregistree. Le changer deconnecte tous les appareils.
*/
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { hashPassword, randomToken } from '../server/core/crypto.ts'

const online = process.argv.includes('--en-ligne')

function ask(question) {
  if (!process.stdin.isTTY) return Promise.resolve(readFileSync(0, 'utf8').replace(/\r?\n$/, ''))
  return new Promise((resolve) => {
    process.stdout.write(question)
    process.stdin.setRawMode(true).resume().setEncoding('utf8')
    let value = ''
    const onData = (chunk) => {
      for (const c of chunk) {
        if (c === '\u0003') process.exit(1)
        if (c === '\r' || c === '\n') {
          process.stdin.setRawMode(false).pause().off('data', onData)
          process.stdout.write('\n')
          return resolve(value)
        }
        value = c === '\u007f' ? value.slice(0, -1) : value + c
      }
    }
    process.stdin.on('data', onData)
  })
}

const password = await ask('Mot de passe (12 caractères au moins, rien ne s’affiche) : ')
if (password.length < 12 || password.length > 200) {
  console.error('Refusé : il faut entre 12 et 200 caractères.')
  process.exit(1)
}
if (process.stdin.isTTY && (await ask('Encore une fois : ')) !== password) {
  console.error('Les deux mots de passe sont différents.')
  process.exit(1)
}
const hash = await hashPassword(password)

if (online) {
  const put = (name, input) => spawnSync('npx', ['wrangler', 'pages', 'secret', 'put', name, '--project-name', 'hermes-eliram'], { input, stdio: ['pipe', 'inherit', 'inherit'] }).status === 0
  const list = spawnSync('npx', ['wrangler', 'pages', 'secret', 'list', '--project-name', 'hermes-eliram'], { encoding: 'utf8' })
  if (list.status !== 0) {
    console.error(list.stderr)
    process.exit(1)
  }
  if (!put('ADMIN_PASSWORD_HASH', hash) || (!list.stdout.includes('APP_SECRET') && !put('APP_SECRET', randomToken()))) process.exit(1)
  console.log('Enregistré. Il s’applique au prochain déploiement.')
} else {
  const old = existsSync('.dev.vars') ? readFileSync('.dev.vars', 'utf8') : ''
  const keep = old.split('\n').filter((l) => l && !l.startsWith('ADMIN_PASSWORD_HASH='))
  if (!keep.some((l) => /^APP_SECRET=./.test(l))) keep.push(`APP_SECRET=${randomToken()}`)
  writeFileSync('.dev.vars', [...keep.filter((l) => l !== 'APP_SECRET='), `ADMIN_PASSWORD_HASH=${hash}`, ''].join('\n'), { mode: 0o600 })
  console.log('Enregistré dans .dev.vars. Relancez « npm run dev:api ».')
}
