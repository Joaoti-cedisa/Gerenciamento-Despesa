import 'dotenv/config'
import express from 'express'
import cors from 'cors'

import pendenciasRouter from './routes/pendencias'
import lancamentosRouter from './routes/lancamentos'
import fornecedoresRouter from './routes/fornecedores'
import cobrancasRouter from './routes/cobrancas'
import orcamentosRouter from './routes/orcamentos'
import dashboardRouter from './routes/dashboard'
import limitesRouter from './routes/limites'
import exportRouter from './routes/export'

const app = express()
const PORT = process.env.PORT || 3001

app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  })
)
app.use(express.json())

app.use('/api/pendencias', pendenciasRouter)
app.use('/api/lancamentos', lancamentosRouter)
app.use('/api/fornecedores', fornecedoresRouter)
app.use('/api/cobrancas', cobrancasRouter)
app.use('/api/orcamentos', orcamentosRouter)
app.use('/api/dashboard', dashboardRouter)
app.use('/api/limites', limitesRouter)
app.use('/api/export', exportRouter)

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.listen(PORT, () => {
  console.log(`🚀 Backend rodando em http://localhost:${PORT}`)
})

export default app
