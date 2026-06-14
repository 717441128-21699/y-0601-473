import { Routes, Route, Navigate } from 'react-router-dom'
import Login from '@/pages/Login'
import NotFound from '@/pages/NotFound'
import Dashboard from '@/pages/Dashboard'
import SensorList from '@/pages/SensorList'
import ValveControl from '@/pages/ValveControl'
import PumpManage from '@/pages/PumpManage'
import AppLayout from '@/components/AppLayout'
import ProtectedRoute from '@/components/ProtectedRoute'
import FieldList from '@/pages/FieldList'
import FieldDetail from '@/pages/FieldDetail'
import IrrigationPlan from '@/pages/IrrigationPlan'
import WorkOrderList from '@/pages/WorkOrderList'
import WorkOrderDetail from '@/pages/WorkOrderDetail'
import WaterStatistics from '@/pages/WaterStatistics'
import ReportExport from '@/pages/ReportExport'
import UserManage from '@/pages/UserManage'
import SystemConfig from '@/pages/SystemConfig'
import type { UserRole } from '../shared/types'

interface RouteConfig {
  path: string
  element: React.ReactNode
  allowedRoles?: UserRole[]
}

const protectedRoutes: RouteConfig[] = [
  { path: '/dashboard', element: <Dashboard /> },
  { path: '/fields', element: <FieldList /> },
  { path: '/fields/:id', element: <FieldDetail /> },
  { path: '/sensors', element: <SensorList /> },
  { path: '/irrigation', element: <IrrigationPlan /> },
  { path: '/valves', element: <ValveControl /> },
  { path: '/pumps', element: <PumpManage /> },
  { path: '/workorders', element: <WorkOrderList /> },
  { path: '/workorders/:id', element: <WorkOrderDetail /> },
  { path: '/water-stats', element: <WaterStatistics /> },
  { path: '/reports', element: <ReportExport /> },
  {
    path: '/settings/users',
    element: <UserManage />,
    allowedRoles: ['owner', 'technician'],
  },
  {
    path: '/settings/config',
    element: <SystemConfig />,
    allowedRoles: ['owner'],
  },
]

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        {protectedRoutes.map((route) => (
          <Route
            key={route.path}
            path={route.path}
            element={
              route.allowedRoles ? (
                <ProtectedRoute allowedRoles={route.allowedRoles}>
                  {route.element}
                </ProtectedRoute>
              ) : (
                route.element
              )
            }
          />
        ))}
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
