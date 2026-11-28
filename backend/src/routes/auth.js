import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { prisma, USER_INCLUDE } from '../db.js'
import { signToken } from '../middleware/auth.js'
import { syncUserSkills } from '../skills.js'
import { formatUser } from '../matching.js'

const router = Router()

router.post('/auth/register', async (req, res) => {
  const { name, email, password, skills, college } = req.body || {}
  if (!name || !email || !password) return res.status(400).json({ error: 'name, email, password required' })
  const normalizedEmail = String(email).trim().toLowerCase()
  const exists = await prisma.user.findUnique({ where: { email: normalizedEmail } })
  if (exists) return res.status(409).json({ error: 'Email already registered' })

  const user = await prisma.user.create({
    data: {
      email: normalizedEmail,
      name: String(name).trim(),
      passwordHash: bcrypt.hashSync(String(password), 10),
      college: college ? String(college).trim() : null,
    },
  })
  if (Array.isArray(skills) && skills.length) await syncUserSkills(user.id, skills)
  const full = await prisma.user.findUnique({ where: { id: user.id }, include: USER_INCLUDE })
  res.status(201).json({ token: signToken(user.id), user: formatUser(full) })
})

router.post('/auth/login', async (req, res) => {
  const { email, password } = req.body || {}
  const user = await prisma.user.findUnique({
    where: { email: String(email || '').trim().toLowerCase() },
    include: USER_INCLUDE,
  })
  if (!user || !bcrypt.compareSync(String(password || ''), user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid credentials' })
  }
  res.json({ token: signToken(user.id), user: formatUser(user) })
})

export default router
