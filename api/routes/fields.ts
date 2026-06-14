import { Router, type Request, type Response } from 'express'
import { dataStore } from '../mock/data.js'
import { authMiddleware, requireRole } from '../middleware/auth.js'
import type { Field, ApiResponse } from '../../shared/types.js'

const router = Router()

router.get(
  '/',
  authMiddleware,
  async (req: Request, res: Response<ApiResponse<Field[]>>): Promise<void> => {
    try {
      let fields = [...dataStore.fields]

      if (req.user?.role === 'farmer') {
        const user = dataStore.users.find((u) => u.id === req.user!.userId)
        if (user?.fieldIds && user.fieldIds.length > 0) {
          fields = fields.filter((f) => user.fieldIds!.includes(f.id))
        } else {
          fields = fields.filter((f) => f.farmerId === req.user!.userId)
        }
      }

      res.json({
        success: true,
        data: fields,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取田块列表失败',
      })
    }
  },
)

router.get(
  '/:id',
  authMiddleware,
  async (req: Request, res: Response<ApiResponse<Field>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const field = dataStore.fields.find((f) => f.id === id)

      if (!field) {
        res.status(404).json({
          success: false,
          error: '田块不存在',
        })
        return
      }

      if (req.user?.role === 'farmer') {
        const user = dataStore.users.find((u) => u.id === req.user!.userId)
        const canAccess =
          (user?.fieldIds && user.fieldIds.includes(id)) ||
          field.farmerId === req.user!.userId
        if (!canAccess) {
          res.status(403).json({
            success: false,
            error: '无权访问该田块',
          })
          return
        }
      }

      res.json({
        success: true,
        data: field,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取田块详情失败',
      })
    }
  },
)

router.post(
  '/',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (req: Request, res: Response<ApiResponse<Field>>): Promise<void> => {
    try {
      const { name, area, cropType, cropName, location, monthlyQuota, farmerId } = req.body

      if (!name || !area || !cropType || !cropName || !location || !monthlyQuota) {
        res.status(400).json({
          success: false,
          error: '缺少必要字段',
        })
        return
      }

      const newField: Field = {
        id: dataStore.nextIds.field++,
        name,
        area,
        cropType,
        cropName,
        location,
        monthlyQuota,
        currentUsage: 0,
        soilMoisture: 50,
        status: 'normal',
        farmerId,
      }

      dataStore.fields.push(newField)

      res.status(201).json({
        success: true,
        data: newField,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '创建田块失败',
      })
    }
  },
)

router.put(
  '/:id',
  authMiddleware,
  requireRole(['owner', 'technician']),
  async (req: Request, res: Response<ApiResponse<Field>>): Promise<void> => {
    try {
      const id = Number(req.params.id)
      const fieldIndex = dataStore.fields.findIndex((f) => f.id === id)

      if (fieldIndex === -1) {
        res.status(404).json({
          success: false,
          error: '田块不存在',
        })
        return
      }

      const { name, area, cropType, cropName, location, monthlyQuota, currentUsage, soilMoisture, status, farmerId } = req.body

      dataStore.fields[fieldIndex] = {
        ...dataStore.fields[fieldIndex],
        name: name ?? dataStore.fields[fieldIndex].name,
        area: area ?? dataStore.fields[fieldIndex].area,
        cropType: cropType ?? dataStore.fields[fieldIndex].cropType,
        cropName: cropName ?? dataStore.fields[fieldIndex].cropName,
        location: location ?? dataStore.fields[fieldIndex].location,
        monthlyQuota: monthlyQuota ?? dataStore.fields[fieldIndex].monthlyQuota,
        currentUsage: currentUsage ?? dataStore.fields[fieldIndex].currentUsage,
        soilMoisture: soilMoisture ?? dataStore.fields[fieldIndex].soilMoisture,
        status: status ?? dataStore.fields[fieldIndex].status,
        farmerId: farmerId ?? dataStore.fields[fieldIndex].farmerId,
      }

      res.json({
        success: true,
        data: dataStore.fields[fieldIndex],
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '更新田块失败',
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
      const fieldIndex = dataStore.fields.findIndex((f) => f.id === id)

      if (fieldIndex === -1) {
        res.status(404).json({
          success: false,
          error: '田块不存在',
        })
        return
      }

      dataStore.fields.splice(fieldIndex, 1)

      res.json({
        success: true,
        message: '田块已删除',
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '删除田块失败',
      })
    }
  },
)

export default router
