import { createHmac, pbkdf2Sync, randomBytes, timingSafeEqual } from 'node:crypto'

const b64url = value => Buffer.from(value).toString('base64url')

export function hashPassword(password) {
  const salt = randomBytes(16)
  const derived = pbkdf2Sync(password, salt, 210000, 32, 'sha256')
  return `PBKDF2-SHA256$210000$${salt.toString('base64')}$${derived.toString('base64')}`
}

export function verifyPassword(password, encoded) {
  const [scheme, iterationText, saltText, hashText] = String(encoded).split('$')
  const iterations = Number(iterationText)
  if (scheme !== 'PBKDF2-SHA256' || !Number.isInteger(iterations) || iterations < 100000 || !saltText || !hashText) return false
  try {
    const expected = Buffer.from(hashText, 'base64')
    const actual = pbkdf2Sync(password, Buffer.from(saltText, 'base64'), iterations, expected.length, 'sha256')
    return expected.length === actual.length && timingSafeEqual(expected, actual)
  } catch { return false }
}

export function createToken(user) {
  const secret = process.env.JWT_SECRET || process.env.JWT__SECRET
  if (!secret || secret.length < 32) throw new Error('Configura JWT_SECRET con al menos 32 caracteres en Vercel.')
  const now = Math.floor(Date.now() / 1000)
  const issuer = process.env.JWT_ISSUER || 'SteamVerde.Api'
  const audience = process.env.JWT_AUDIENCE || 'SteamVerde.Client'
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = b64url(JSON.stringify({ iss: issuer, aud: audience, sub: String(user.Id), name: `${user.Nombre} ${user.Apellidos}`, email: user.Email, role: user.Rol, iat: now, exp: now + 28800 }))
  const unsigned = `${header}.${payload}`
  const signature = createHmac('sha256', secret).update(unsigned).digest('base64url')
  return `${unsigned}.${signature}`
}

export function readToken(req) {
  const raw = req.headers.authorization || ''
  if (!raw.toLowerCase().startsWith('bearer ')) return null
  const parts = raw.slice(7).trim().split('.')
  if (parts.length !== 3) return null
  try {
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString())
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString())
    const secret = process.env.JWT_SECRET || process.env.JWT__SECRET
    if (!secret || header.alg !== 'HS256' || payload.iss !== (process.env.JWT_ISSUER || 'SteamVerde.Api') || payload.aud !== (process.env.JWT_AUDIENCE || 'SteamVerde.Client') || payload.exp <= Date.now() / 1000) return null
    const expected = createHmac('sha256', secret).update(`${parts[0]}.${parts[1]}`).digest()
    const received = Buffer.from(parts[2], 'base64url')
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null
    return { id: Number(payload.sub), email: payload.email, role: payload.role, name: payload.name }
  } catch { return null }
}
