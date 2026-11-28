import jwt from 'jsonwebtoken'
import { prisma, USER_INCLUDE } from '../db.js'

const JWT_SECRET = process.env.JWT_SECRET_KEY || 'squadup-local-dev-jwt-secret-key-at-least-32-chars'

export function signToken(userId) {
  return jwt.sign({ sub: userId }, JWT_SECRET)
}

export async function auth(req, res, next) {
  const h = req.headers.authorization || ''
  const token = h.startsWith('Bearer ') ? h.slice(7) : ''
  if (!token) return res.status(401).json({ error: 'Missing token' })
  try {
    const payload = jwt.verify(token, JWT_SECRET)
    const user = await prisma.user.findUnique({ where: { id: payload.sub }, include: USER_INCLUDE })
    if (!user) return res.status(401).json({ error: 'Invalid user' })
    req.user = user
    next()
  } catch {
    res.status(401).json({ error: 'Invalid token' })
  }
}
