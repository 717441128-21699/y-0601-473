import { Router, type Request, type Response } from 'express'
import { dataStore } from '../mock/data.js'
import { authMiddleware, requireRole } from '../middleware/auth.js'
import type { User, PublicUser, ApiResponse, UserRole } from '../../shared/types.js'

const router = Router()

const toPublicUser = (user: User): PublicUser => {
  const { password: _password, ...publicUser } = user
  return publicUser
}

router.get(
  '/',
  authMiddleware,
  requireRole(['owner']),
  async (req: Request, res: Response<ApiResponse<PublicUser[]>>): Promise<void> => {
    try {
      let users = [...dataStore.users]

      const role = req.query.role as UserRole | undefined
      const status = req.query.status as User['status'] | undefined

      if (role) {
        users = users.filter((u) => u.role === role)
      }
      if (status) {
        users = users.filter((u) => u.status === status)
      }

      res.json({
        success: true,
        data: users.map(toPublicUser),
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取用户列表失败',
      })
    }
  },
)

router.get(
  '/repairmen',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (_req: Request, res: Response<ApiResponse<PublicUser[]>>): Promise<void> => {
    try {
      const repairmen = dataStore.users.filter(
        (u) => u.role === 'repairman' && u.status === 'active',
      )

      res.json({
        success: true,
        data: repairmen.map(toPublicUser),
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取维修工列表失败',
      })
    }
  },
)

router.get(
  '/:id',
  authMiddleware,
  async (req: Request, res: Response<ApiResponse<PublicUser>>): Promise<void> => {
    try {
      const id = Number(req.params.id)

      if (req.user?.role !== 'owner' && req.user?.userId !== id) {
        res.status(403).json({
          success: false,
          error: '无权访问该用户信息',
        })
        return
      }

      const user = dataStore.users.find((u) => u.id === id)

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
        error: '获取用户详情失败',
      })
    }
  },
)

router.post(
  '/',
  authMiddleware,
  requireRole(['owner']),
  async (req: Request, res: Response<ApiResponse<PublicUser>>): Promise<void> => {
    try {
      const { username, password, name, role, phone, fieldIds } = req.body

      if (!username || !password || !name || !role) {
        res.status(400).json({
          success: false,
          error: '缺少必要字段',
        })
        return
      }

      const existingUser = dataStore.users.find((u) => u.username === username)
      if (existingUser) {
        res.status(400).json({
          success: false,
          error: '用户名已存在',
        })
        return
      }

      const validRoles: UserRole[] = ['farmer', 'technician', 'repairman', 'owner']
      if (!validRoles.includes(role)) {
        res.status(400).json({
          success: false,
          error: '无效的用户角色',
        })
        return
      }

      if (fieldIds && fieldIds.length > 0) {
        const invalidFieldIds = fieldIds.filter(
          (fid: number) => !dataStore.fields.some((f) => f.id === fid),
        )
        if (invalidFieldIds.length > 0) {
          res.status(400).json({
            success: false,
            error: '包含无效的田块ID',
          })
          return
        }
      }

      const newUser: User = {
        id: dataStore.nextIds.user++,
        username,
        password,
        name,
        role,
        phone,
        status: 'active',
        fieldIds: role === 'farmer' ? fieldIds : undefined,
      }

      dataStore.users.push(newUser)

      res.status(201).json({
        success: true,
        data: toPublicUser(newUser),
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '创建用户失败',
      })
    }
  },
)

router.put(
  '/:id',
  authMiddleware,
  async (req: Request, res: Response<ApiResponse<PublicUser>>): Promise<void> => {
    try {
      const id = Number(req.params.id)

      if (req.user?.role !== 'owner' && req.user?.userId !== id) {
        res.status(403).json({
          success: false,
          error: '无权修改该用户信息',
        })
        return
      }

      const userIndex = dataStore.users.findIndex((u) => u.id === id)

      if (userIndex === -1) {
        res.status(404).json({
          success: false,
          error: '用户不存在',
        })
        return
      }

      const { name, phone, password, fieldIds, status, role } = req.body
      const isOwner = req.user?.role === 'owner'

      if (role && !isOwner) {
        res.status(403).json({
          success: false,
          error: '无权修改用户角色',
        })
        return
      }

      if (status && !isOwner) {
        res.status(403).json({
          success: false,
          error: '无权修改用户状态',
        })
        return
      }

      if (fieldIds && fieldIds.length > 0) {
        const invalidFieldIds = fieldIds.filter(
          (fid: number) => !dataStore.fields.some((f) => f.id === fid),
        )
        if (invalidFieldIds.length > 0) {
          res.status(400).json({
            success: false,
            error: '包含无效的田块ID',
          })
          return
        }
      }

      const originalUser = dataStore.users[userIndex]

      dataStore.users[userIndex] = {
        ...originalUser,
        name: name ?? originalUser.name,
        phone: phone ?? originalUser.phone,
        password: password ?? originalUser.password,
        status: isOwner ? (status ?? originalUser.status) : originalUser.status,
        role: isOwner ? (role ?? originalUser.role) : originalUser.role,
        fieldIds:
          (isOwner || originalUser.role === 'farmer') && role !== undefined
            ? role === 'farmer'
              ? fieldIds ?? originalUser.fieldIds
              : undefined
            : originalUser.role === 'farmer'
              ? fieldIds ?? originalUser.fieldIds
              : originalUser.fieldIds,
      }

      res.json({
        success: true,
        data: toPublicUser(dataStore.users[userIndex]),
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '更新用户失败',
      })
    }
  },
)

router.delete(
  '/:id',
  authMiddleware,
  requireRole(['owner']),
  async (req: Request, res: Response<ApiResponse>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const userIndex = dataStore.users.findIndex((u) => u.id === id)

      if (userIndex === -1) {
        res.status(404).json({
          success: false,
          error: '用户不存在',
        })
        return
      }

      if (req.user?.userId === id) {
        res.status(400).json({
          success: false,
          error: '不能删除自己',
        })
        return
      }

      dataStore.users[userIndex] = {
        ...dataStore.users[userIndex],
        status: 'disabled',
      }

      res.json({
        success: true,
        message: '用户已禁用',
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '删除用户失败',
      })
    }
  },
)

export default router
