import { prisma } from './db.js'

export async function syncUserSkills(userId, skillsInput) {
  const names = []
  const levels = new Map()
  for (const item of skillsInput || []) {
    const rawName = typeof item === 'string' ? item : item?.name
    const clean = String(rawName || '').trim()
    if (!clean) continue
    names.push(clean)
    const lvl = typeof item === 'object' && item?.level ? Number(item.level) : 3
    levels.set(clean.toLowerCase(), Math.max(1, Math.min(5, Math.round(lvl))))
  }
  await prisma.userSkill.deleteMany({ where: { userId } })
  for (const name of [...new Map(names.map((n) => [n.toLowerCase(), n])).values()]) {
    const skill = await prisma.skill.upsert({
      where: { name },
      update: {},
      create: { name },
    })
    await prisma.userSkill.create({
      data: { userId, skillId: skill.id, level: levels.get(name.toLowerCase()) || 3 },
    })
  }
}
