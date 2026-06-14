import { Router, type Request, type Response } from 'express'
import { dataStore } from '../mock/data.js'
import { signToken, authMiddleware } from '../middleware/auth.js'
import type {
  LoginRequest,
  LoginResponse,
  PublicUser,
  ApiResponse,
  JwtPayload,
} from '../../shared/types.js'

const router = Router()

const toPublicUser = (user: (typeof dataStore.users)[number]): PublicUser => {
  const { password: _password, ...publicUser } = user
  return publicUser
}

router.post('/login', async (req: Request, res: Response<ApiResponse<LoginResponse>>): Promise<void> => {
  try {
    const { username, password } = req.body as LoginRequest

    if (!username || !password) {
      res.status(400).json({
        success: false,
        error: '用户名和密码不能为空',
      })
      return
    }

    const user = dataStore.users.find(
      (u) => u.username === username && u.password === password,
    )

    if (!user) {
      res.status(401).json({
        success: false,
        error: '用户名或密码错误',
      })
      return
    }

    if (user.status !== 'active') {
      res.status(403).json({
        success: false,
        error: '账户已被禁用',
      })
      return
    }

    const payload: JwtPayload = {
      userId: user.id,
      username: user.username,
      role: user.role,
    }

    const token = signToken(payload)

    res.json({
      success: true,
      data: {
        token,
        user: toPublicUser(user),
      },
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '登录失败',
    })
  }
})

router.post(
  '/logout',
  authMiddleware,
  async (_req: Request, res: Response<ApiResponse>): Promise<void> => {
    res.json({
      success: true,
      message: '登出成功',
    })
  },
)

router.get(
  '/me',
  authMiddleware,
  async (req: Request, res: Response<ApiResponse<PublicUser>>): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: '未登录',
        })
        return
      }

      const user = dataStore.users.find((u) => u.id === req.user!.userId)

      if (!user) {
        res.status(404).json({
          success: false,
          error: '用户不存在',
        })
        return
      }

      res.json({
        success: true,
        data: toPublicUser(user),
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取用户信息失败',
      })
    }
  },
)

export default router
