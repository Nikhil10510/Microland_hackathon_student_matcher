import { Router } from 'express'
import { prisma, USER_INCLUDE } from '../db.js'
import { auth } from '../middleware/auth.js'
import { makePlan } from '../agent.js'
import { sendInvitePush } from '../push.js'
const router = Router()

router.post('/agent/plan', auth, async (req, res) => {
  const goal = String(req.body?.goal || '').trim()
  if (!goal) return res.status(400).json({ error: 'goal required' })
  const rawPct = Number(req.body?.min_pct || 0)
  const minPct = Number.isFinite(rawPct) ? Math.max(0, Math.min(100, Math.round(rawPct))) : 0

  const users = await prisma.user.findMany({ include: USER_INCLUDE })
  const plan = await makePlan(req.user, users, goal, minPct)
  const action = await prisma.agentAction.create({
    data: {
      userId: req.user.id,
      goal,
      type: 'team_plan',
      payload: plan,
      why: `Shortlisted ${plan.matches.length} matches (> ${minPct}%) via ${plan.mode}`,
      status: 'pending',
    },
  })
  res.json({ ...plan, action_id: action.id })
})

router.post('/agent/approve', auth, async (req, res) => {
  const { drafts = [], action_id } = req.body || {}
  let sent = 0
  for (const d of drafts) {
    if (!d?.to_user_id || !d?.body) continue
    const target = await prisma.user.findUnique({ where: { id: String(d.to_user_id) } })
    if (!target) continue
    await prisma.agentAction.create({
      data: {
        userId: req.user.id,
        goal: 'Send team invite',
        type: 'invite_message',
        payload: {
          to_user_id: target.id,
          from_id: req.user.id,
          from_name: req.user.name,
          body: String(d.body),
        },
        why: 'Approved by user in Team Finder',
        status: 'sent',
      },
    })
    sent += 1

try {
  await sendInvitePush(target.id)
} catch (error) {
  console.warn('Could not process invite push:', error.code || error.name)
}
  }
  if (action_id) {
    await prisma.agentAction.updateMany({
      where: { id: String(action_id), userId: req.user.id },
      data: { status: 'approved' },
    })
  }
  res.json({ sent })
})

router.get('/agent/actions', auth, async (req, res) => {
  const actions = await prisma.agentAction.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
    take: 25,
  })
  res.json(actions)
})

router.get('/messages', auth, async (req, res) => {
  const rows = await prisma.agentAction.findMany({
    where: { type: 'invite_message', status: 'sent' },
    orderBy: { createdAt: 'desc' },
  })
  const inbox = rows
    .filter((r) => r.payload && r.payload.to_user_id === req.user.id)
    .map((r) => ({
      id: r.id,
      from: { id: r.payload.from_id, name: r.payload.from_name },
      to_id: r.payload.to_user_id,
      body: r.payload.body,
      created_at: r.createdAt.toISOString(),
    }))
  res.json(inbox)
})

export default router
