import { generateKeyPairSync, randomBytes } from 'node:crypto'
const kind = process.argv[2]
const ec = () => generateKeyPairSync('ec', { namedCurve: 'P-256' })
if (kind === 'hex') process.stdout.write(randomBytes(32).toString('hex'))
else if (kind === 'b64') process.stdout.write(randomBytes(32).toString('base64'))
else if (kind === 'atproto') {
  const j = ec().privateKey.export({ format: 'jwk' })
  process.stdout.write(JSON.stringify({ ...j, kid: 'k' + Date.now().toString(36), alg: 'ES256', use: 'sig' }))
} else if (kind === 'vapid') {
  const { privateKey, publicKey } = ec()
  const pub = publicKey.export({ format: 'jwk' })
  const raw = Buffer.concat([Buffer.from([4]), Buffer.from(pub.x, 'base64url'), Buffer.from(pub.y, 'base64url')])
  process.stdout.write(JSON.stringify({ private: privateKey.export({ format: 'jwk' }), public: raw.toString('base64url') }))
} else { console.error('uso: node scripts/keys.mjs hex|b64|atproto|vapid'); process.exit(1) }
