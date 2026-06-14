## 1. 架构设计

```mermaid
graph TB
    subgraph "前端应用"
        A["React SPA (Vite)"]
        A1["路由层 React Router"]
        A2["状态管理 Zustand"]
        A3["UI组件 (Tailwind + lucide-react)"]
        A4["图表可视化 Recharts"]
        A5["数据请求层 (fetch API)"]
    end

    subgraph "后端服务"
        B["Express.js Server"]
        B1["认证中间件 (JWT)"]
        B2["权限控制中间件"]
        B3["RESTful API 路由"]
        B4["业务逻辑 Service"]
        B5["数据访问层"]
    end

    subgraph "数据存储"
        C["SQLite 数据库 (better-sqlite3)"]
        C1["内存数据 Mock"]
    end

    subgraph "外部服务"
        D["天气预报模拟接口"]
        E["文件上传服务 (本地存储)"]
    end

    A1 & A2 & A3 & A4 & A5 --> A
    A -->|HTTP/JSON| B1
    B1 --> B2
    B2 --> B3
    B3 --> B4
    B4 --> B5
    B5 --> C
    B5 --> C1
    B4 --> D
    B4 --> E
```

## 2. 技术描述

- **前端**: React@18 + TypeScript + Vite + Tailwind CSS@3 + Zustand + React Router DOM@6 + Recharts + lucide-react
- **初始化工具**: vite-init
- **后端**: Express@4 + TypeScript
- **数据库**: SQLite (better-sqlite3)，初始使用内存模拟数据
- **图表**: Recharts
- **状态管理**: Zustand
- **认证**: JWT Token

## 3. 路由定义

| 前端路由 | 页面组件 | 权限要求 | 说明 |
|----------|----------|----------|------|
| /login | Login.tsx | 公开 | 登录页面 |
| /dashboard | Dashboard.tsx | 全部角色 | 首页大屏 |
| /fields | FieldList.tsx | 农场主/技术员/农户 | 田块列表 |
| /fields/:id | FieldDetail.tsx | 农场主/技术员/农户 | 田块详情 |
| /sensors | SensorList.tsx | 农场主/技术员 | 传感器管理 |
| /irrigation | IrrigationPlan.tsx | 农场主/技术员 | 灌溉计划 |
| /valves | ValveControl.tsx | 农场主/技术员 | 阀门控制 |
| /pumps | PumpManage.tsx | 农场主/技术员 | 水泵管理 |
| /workorders | WorkOrderList.tsx | 农场主/技术员/维修工 | 工单中心 |
| /workorders/:id | WorkOrderDetail.tsx | 农场主/技术员/维修工 | 工单详情 |
| /water-stats | WaterStatistics.tsx | 农场主/技术员 | 用水统计 |
| /reports | ReportExport.tsx | 农场主 | 报告导出 |
| /settings/users | UserManage.tsx | 农场主 | 用户管理 |
| /settings/config | SystemConfig.tsx | 农场主 | 系统配置 |

## 4. API 定义

### 4.1 认证接口

```typescript
// POST /api/auth/login
interface LoginRequest {
  username: string;
  password: string;
}
interface LoginResponse {
  token: string;
  user: {
    id: number;
    username: string;
    role: 'farmer' | 'technician' | 'repairman' | 'owner';
    name: string;
  };
}
```

### 4.2 田块接口

```typescript
// GET /api/fields
interface Field {
  id: number;
  name: string;
  area: number; // 平方米
  cropType: string;
  cropName: string;
  location: { lat: number; lng: number };
  monthlyQuota: number; // 月度用水配额 立方米
  currentUsage: number; // 本月已用水量
  soilMoisture: number; // 当前土壤湿度 %
  status: 'normal' | 'warning' | 'suspended';
  farmerId?: number;
}

// POST /api/fields, PUT /api/fields/:id, DELETE /api/fields/:id
```

### 4.3 传感器接口

```typescript
// GET /api/sensors
interface Sensor {
  id: number;
  code: string;
  fieldId: number;
  type: 'moisture' | 'flow' | 'pressure';
  status: 'online' | 'offline' | 'error';
  lastValue: number;
  lastUpdate: string;
}
```

### 4.4 灌溉计划接口

```typescript
// GET /api/irrigation-plans
interface IrrigationPlan {
  id: number;
  fieldId: number;
  date: string;
  startTime: string;
  endTime: string;
  waterAmount: number;
  status: 'pending' | 'running' | 'completed' | 'cancelled';
  isAuto: boolean;
  reason?: string;
}

// POST /api/irrigation-plans/generate - 自动生成今日计划
// POST /api/irrigation-plans/:id/execute - 执行计划
```

### 4.5 阀门接口

```typescript
// GET /api/valves
interface Valve {
  id: number;
  code: string;
  fieldId: number;
  status: 'open' | 'closed' | 'error';
  currentFlow: number; // L/min
  currentPressure: number; // kPa
}

// POST /api/valves/:id/open
// POST /api/valves/:id/close
```

### 4.6 水泵接口

```typescript
// GET /api/pumps
interface Pump {
  id: number;
  code: string;
  status: 'running' | 'stopped' | 'error';
  totalRuntime: number; // 总运行时长 小时
  todayRuntime: number;
  lastMaintenance: string;
}

// POST /api/pumps/:id/repair - 报修
```

### 4.7 工单接口

```typescript
// GET /api/workorders
interface WorkOrder {
  id: number;
  code: string;
  type: 'leak' | 'valve_fault' | 'pump_fault' | 'sensor_fault';
  priority: 'high' | 'medium' | 'low';
  status: 'pending' | 'assigned' | 'accepted' | 'processing' | 'completed' | 'escalated';
  location: string;
  description: string;
  assigneeId?: number;
  creatorId: number;
  createdAt: string;
  acceptedAt?: string;
  completedAt?: string;
  photos: string[];
  timeline: { time: string; action: string; operator: string }[];
}

// POST /api/workorders/:id/assign - 派单
// POST /api/workorders/:id/accept - 接单
// POST /api/workorders/:id/complete - 完成（上传照片）
// POST /api/workorders/:id/escalate - 升级
```

### 4.8 用水统计接口

```typescript
// GET /api/water-stats/summary
interface WaterSummary {
  totalUsage: number;
  totalQuota: number;
  usageRate: number;
  savedWater: number;
  utilizationRate: number;
}

// GET /api/water-stats/by-field?month=YYYY-MM
// GET /api/water-stats/trend?months=6
// GET /api/water-stats/export?type=monthly&month=YYYY-MM
```

### 4.9 用户接口

```typescript
// GET /api/users
interface User {
  id: number;
  username: string;
  name: string;
  role: 'farmer' | 'technician' | 'repairman' | 'owner';
  phone?: string;
  status: 'active' | 'disabled';
  fieldIds?: number[]; // 农户关联的田块
}
```

## 5. 后端架构图

```mermaid
graph LR
    A["HTTP 请求"] --> B["Express App"]
    B --> C["认证中间件 verifyToken"]
    C --> D["权限中间件 checkRole"]
    D --> E["路由层 Routes"]
    E --> F["业务服务层 Services"]
    F --> G["数据访问层 Repositories"]
    G --> H["SQLite 数据库"]
    F --> I["工具层 Utils"]
    I --> J["灌溉算法 / 配额校验 / 工单升级"]
```

## 6. 数据模型

### 6.1 ER图

```mermaid
erDiagram
    USER ||--o{ FIELD : "农户负责"
    USER ||--o{ WORK_ORDER : "处理/创建"
    FIELD ||--o{ SENSOR : "包含"
    FIELD ||--o{ VALVE : "控制"
    FIELD ||--o{ IRRIGATION_PLAN : "被灌溉"
    FIELD ||--o{ WATER_RECORD : "产生"
    PUMP ||--o{ WORK_ORDER : "报修"
    VALVE ||--o{ WORK_ORDER : "报修"
    SENSOR ||--o{ WORK_ORDER : "报修"
    IRRIGATION_PLAN ||--o{ WATER_RECORD : "记录"

    USER {
        int id PK
        string username
        string password_hash
        string name
        string role
        string phone
        string status
    }

    FIELD {
        int id PK
        string name
        float area
        string crop_type
        string crop_name
        float lat
        float lng
        float monthly_quota
        float current_usage
        float soil_moisture
        string status
        int farmer_id FK
    }

    SENSOR {
        int id PK
        string code
        int field_id FK
        string type
        string status
        float last_value
        datetime last_update
    }

    VALVE {
        int id PK
        string code
        int field_id FK
        string status
        float current_flow
        float current_pressure
    }

    PUMP {
        int id PK
        string code
        string status
        float total_runtime
        float today_runtime
        date last_maintenance
    }

    IRRIGATION_PLAN {
        int id PK
        int field_id FK
        date date
        time start_time
        time end_time
        float water_amount
        string status
        boolean is_auto
        string reason
    }

    WORK_ORDER {
        int id PK
        string code
        string type
        string priority
        string status
        string location
        string description
        int assignee_id FK
        int creator_id FK
        datetime created_at
        datetime accepted_at
        datetime completed_at
    }

    WATER_RECORD {
        int id PK
        int field_id FK
        int plan_id FK
        date date
        float amount
        datetime start_time
        datetime end_time
    }
```

### 6.2 Mock 数据说明

系统初始包含以下模拟数据：
- 4个用户：农场主、技术员、维修工、农户各1名
- 8个田块：种植小麦、玉米、水稻、蔬菜等不同作物
- 24个传感器：每个田块3个（湿度、流量、压力）
- 8个阀门：每个田块1个
- 2个水泵
- 若干灌溉计划、工单历史和用水记录
