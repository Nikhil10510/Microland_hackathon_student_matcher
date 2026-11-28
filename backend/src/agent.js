import { formatUser, rankUsers } from './matching.js'

const SKILL_VOCAB = [
  'React', 'Flask', 'Python', 'Node', 'Django', 'FastAPI', 'Java', 'Kotlin',
  'Flutter', 'Figma', 'UI/UX', 'Pitch', 'Marketing', 'Data Science', 'ML',
  'SQL', 'Firebase', 'TypeScript', 'Fintech', 'DevOps', 'Backend', 'Frontend',
]

const SYSTEM = `You are SquadUp's team-building concierge for student hackathons.
Tools:
- get_my_projects: the user's own projects, their open roles and current members. Call it first when the goal mentions "my project", "my team" or a project by name.
- search_profiles: find candidates by skill.
- get_profile: read one candidate's full profile (bio, college, availability, skill levels) before recommending them.
- submit_plan: hand in the final proposal, exactly once.
Rules:
- For skills_needed and search_profiles, use concise canonical skill names that match student profiles (e.g. "React", "Python", "Flask", "Node", "Pitch", "Figma", "ML", "UI/UX", "Fintech", "Flutter", "Firebase").
- Only recommend users returned by search_profiles. Never recommend someone who is already a member of the project.
- Every match needs a specific one-sentence 'why' based on their skills/availability.
- Draft short, friendly intro messages, suggest a role split, and 3-4 next steps.
- Never claim a message was sent - the user must approve first.`

const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'search_profiles',
      description: 'Find student profiles that have any of the given skills.',
      parameters: {
        type: 'object',
        properties: { skills: { type: 'array', items: { type: 'string' } } },
        required: ['skills'],
      },
    },
  },
    {
    type: 'function',
    function: {
      name: 'get_profile',
      description: "Read one student's full profile: bio, college, availability and skill levels.",
      parameters: {
        type: 'object',
        properties: { user_id: { type: 'string' } },
        required: ['user_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_my_projects',
      description: "List the user's own projects with their open roles and current members.",
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'submit_plan',
      description: 'Submit the final proposal for the user to review.',
      parameters: {
        type: 'object',
        properties: {
          skills_needed: { type: 'array', items: { type: 'string' } },
          matches: {
            type: 'array',
            items: {
              type: 'object',
              properties: { user_id: { type: 'string' }, why: { type: 'string' } },
              required: ['user_id', 'why'],
            },
          },
          role_split: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                role: { type: 'string' },
                who: { type: 'string' },
                tasks: { type: 'string' },
              },
              required: ['role', 'who', 'tasks'],
            },
          },
          drafts: {
            type: 'array',
            items: {
              type: 'object',
              properties: { to_user_id: { type: 'string' }, body: { type: 'string' } },
              required: ['to_user_id', 'body'],
            },
          },
          next_steps: { type: 'array', items: { type: 'string' } },
        },
        required: ['skills_needed', 'matches', 'role_split', 'drafts', 'next_steps'],
      },
    },
  },
]

function extractSkills(goal) {
  const g = goal.toLowerCase()
  return SKILL_VOCAB.filter((s) => g.includes(s.toLowerCase()))
}

function searchCandidates(users, meId, skills, minScore = 0) {
  return rankUsers(users, skills, { excludeIds: new Set([meId]), limit: 8, minScore })
}
  
const FOCUS = {
  react: ['build the main React demo screen', 'handle loading, empty, and error states in React', 'connect the React screens with navigation', 'test the main React user flow'],
  backend: ['build the API endpoint for the main demo flow', 'validate API inputs and handle errors'],
  pitch: ['write the opening problem statement for the pitch', 'turn the demo flow into a short presentation'],
  python: ['implement the core Python workflow', 'write sample inputs and tests for the Python workflow'],
  ml: ['build a baseline model for the demo', 'evaluate the model on example cases'],
  'ui/ux': ['map the main user journey', 'check the prototype for usability issues'],
  figma: ['design the main screen in Figma', 'link the Figma screens into a clickable demo'],
  flutter: ['build the main Flutter screen', 'wire up navigation in Flutter'],
  firebase: ['set up data storage for the demo in Firebase', 'connect the demo to Firebase queries'],
}

function projectTopic(goal) {
  const subject = goal.trim().match(/\bfor\s+(.+?)(?:\s*\(need\b|[.!?]?$)/i)?.[1]
  return subject ? subject.replace(/\bhack$/i, 'hackathon') : ''
}

function proposeWork(matches, skills, goal, sender) {
  const used = new Map()
  const roles = []
  const drafts = []
  const topic = projectTopic(goal)
  for (const { user } of matches) {
    const level = new Map(user.skill_levels.map(s => [s.name.toLowerCase(), s.level]))
    const count = skill => used.get(skill) || 0
    const applicable = skills.filter(s => level.has(s.toLowerCase()))
    applicable.sort((a, b) => count(a) - count(b) || level.get(b.toLowerCase()) - level.get(a.toLowerCase()))
    const skill = applicable[0]
    if (!skill) continue
    const index = count(skill)
    used.set(skill, index + 1)
    const tasks = FOCUS[skill.toLowerCase()] || []
    const alternatives = [
      `prototype the demo's ${skill} component`, `test the ${skill} component with sample inputs`,
      `check how the ${skill} work fits into the end-to-end demo`, `prepare a walkthrough of the ${skill} work`,
    ]
    const task = tasks[index] || alternatives[index]
    roles.push({ role: skill + ' contributor', who: user.name, tasks: task[0].toUpperCase() + task.slice(1) + '.' })
    const intro = topic ? `I'm teaming up for ${topic}.` : `My project goal is “${goal.trim()}”.`
    const availability = user.availability ? ` You listed “${user.availability}” as your availability. Would that still work?` : ''
    const body = `Hi ${user.name.split(' ')[0]}, I'm ${sender}. ${intro} I saw ${skill} on your profile. Would you like to ${task}?${availability}`
    drafts.push({ to_user_id: user.id, body })
  }
  return { role_split: roles, drafts }
}

export function fallbackPlan(me, users, goal, minPct = 0) {
  const minScore = Math.max(0, Math.min(1, minPct / 100))
  const foundSkills = extractSkills(goal)
  const skills = foundSkills.length ? foundSkills : ['React', 'Python']
  const matches = searchCandidates(users, me.id, skills, minScore).slice(0, 4)
  return {
    skills_needed: skills,
    min_pct: minPct,
    matches,
    ...proposeWork(matches, skills, goal, me.name),
    next_steps: matches.length
      ? [
          'Approve the intro messages above',
          'Agree on a project idea and a shared repo',
          'Split frontend / backend / pitch and set a check-in time',
        ]
      : [`Lower the match threshold below ${minPct}% or broaden your skills.`],
    mode: 'rule-based',
  }
}

function hydrate(plan, me, users, mode, minPct, exclude = new Set([me.id])) {
  const minScore = Math.max(0, Math.min(1, minPct / 100))
  const others = users.filter((u) => !exclude.has(u.id))
  const byId = new Map(others.map((u) => [u.id, u]))
  const needed = plan.skills_needed || []
  const scoredList = rankUsers(others, needed, { limit: Math.max(1, others.length), minScore })
  const scored = new Map(scoredList.map((r) => [r.user.id, r]))

  const seen = new Set()
  const matches = []
  for (const m of plan.matches || []) {
    const uid = String(m.user_id || '')
    const u = byId.get(uid)
    if (u && scored.has(uid) && !seen.has(uid)) {
      seen.add(uid)
      matches.push({ user: formatUser(u), score: scored.get(uid).score, why: m.why || '' })
    }
  }
  matches.sort((a, b) => b.score - a.score)

  const ids = new Set(matches.map((m) => m.user.id))
  const names = new Set(matches.map((m) => m.user.name))
  const drafts = (plan.drafts || [])
    .filter((d) => ids.has(String(d.to_user_id || '')) && d.body)
    .map((d) => ({ to_user_id: String(d.to_user_id), body: d.body }))

  return {
    skills_needed: needed,
    min_pct: minPct,
    matches,
    role_split: matches.length ? (plan.role_split || []).filter((r) => names.has(r.who)) : [],
    drafts,
    next_steps: matches.length
      ? plan.next_steps || []
      : [`Lower the match threshold below ${minPct}% or broaden your skills.`],
    mode,
  }
}

async function runGroq(me, users, goal, apiKey, minPct, ctx = {}) {
  const model = process.env.GROQ_MODEL || 'openai/gpt-oss-120b'
  const minScore = Math.max(0, Math.min(1, minPct / 100))
  const byId = new Map(users.map((u) => [u.id, u]))
  const exclude = new Set([me.id])
  const messages = [
    { role: 'system', content: SYSTEM },
    { role: 'user', content: `My name: ${me.name}\nGoal: ${goal}\nMinimum match threshold: > ${minPct}%` },
  ]

  for (let i = 0; i < 6; i++) {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        tools: TOOLS,
        tool_choice: 'auto',
        temperature: 0.2,
        max_tokens: 2000,
      }),
      signal: AbortSignal.timeout(25000),
    })
    if (!res.ok) throw new Error(`Groq HTTP ${res.status}`)
    const data = await res.json()
    const msg = data.choices?.[0]?.message
    if (!msg) break
    messages.push(msg)

    const calls = msg.tool_calls || []
    if (!calls.length) break
    for (const tc of calls) {
      const fn = tc.function?.name
            const args = JSON.parse(tc.function?.arguments || '{}')
      console.log(`[agent] tool: ${fn}`, JSON.stringify(args))
      if (fn === 'submit_plan') {
        return hydrate(args, me, users, 'groq', minPct, exclude)
      }
      let result
      if (fn === 'search_profiles') {
        result = rankUsers(users, args.skills || [], { excludeIds: exclude, limit: 8, minScore })
          .map(({ user: { email, ...user }, score, why }) => ({ user, score, why }))
      } else if (fn === 'get_profile') {
        const u = byId.get(String(args.user_id || ''))
        result = u ? publicProfile(u) : { error: 'No user with that id' }
      } else if (fn === 'get_my_projects') {
        const projects = ctx.loadMyProjects ? await ctx.loadMyProjects() : []
        for (const p of projects) for (const m of p.members || []) exclude.add(m.userId)
        result = projects.map((p) => projectSummary(p, me.id))
      } else {
        result = { error: `Unknown tool: ${fn}` }
      }
      messages.push({ role: 'tool', tool_call_id: tc.id, content: JSON.stringify(result) })
    }
  }
  return null
}

export async function makePlan(me, users, goal, minPct = 0, ctx = {}) {
  const groqKey = (process.env.GROQ_API_KEY || '').trim()
  if (groqKey) {
    try {
      const plan = await runGroq(me, users, goal, groqKey, minPct, ctx)
      if (plan) return plan
    } catch (e) {
      console.error('Groq agent error, using fallback:', e.message)
    }
  }
  return fallbackPlan(me, users, goal, minPct)
}
