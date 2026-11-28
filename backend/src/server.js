import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import authRouter from './routes/auth.js'
import profilesRouter from './routes/profiles.js'
import projectsRouter from './routes/projects.js'
import requestsRouter from './routes/requests.js'
import teamFinderRouter from './routes/teamFinder.js'

const app = express()
const PORT = Number(process.env.PORT || 5000)

app.use(cors())
app.use(express.json())

app.get('/api/health', (_req, res) => res.json({ ok: true, engine: 'node-prisma' }))
app.use('/api', authRouter)
app.use('/api', profilesRouter)
app.use('/api', projectsRouter)
app.use('/api', requestsRouter)
app.use('/api', teamFinderRouter)

app.listen(PORT, '0.0.0.0', () => {
  console.log(`SquadUp Node+Prisma API listening on http://0.0.0.0:${PORT}`)
})
