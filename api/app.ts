import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import authRoutes from './routes/auth.js'
import fieldsRoutes from './routes/fields.js'
import sensorsRoutes from './routes/sensors.js'
import irrigationRoutes from './routes/irrigation.js'
import valvesRoutes from './routes/valves.js'
import pumpsRoutes from './routes/pumps.js'
import workordersRoutes from './routes/workorders.js'
import waterRoutes from './routes/water.js'
import usersRoutes from './routes/users.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

app.use('/api/auth', authRoutes)
app.use('/api/fields', fieldsRoutes)
app.use('/api/sensors', sensorsRoutes)
app.use('/api/irrigation', irrigationRoutes)
app.use('/api/valves', valvesRoutes)
app.use('/api/pumps', pumpsRoutes)
app.use('/api/workorders', workordersRoutes)
app.use('/api/water-stats', waterRoutes)
app.use('/api/users', usersRoutes)

app.use(
  '/api/health',
  (req: Request, res: Response, next: NextFunction): void => {
    res.status(200).json({
      success: true,
      message: 'ok',
    })
  },
)

app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Server error:', error)
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})

app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

export default app
