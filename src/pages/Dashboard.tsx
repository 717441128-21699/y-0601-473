import { useEffect, useState, useRef, useMemo } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts';
import {
  Droplets,
  Activity,
  AlertTriangle,
  TrendingUp,
  Calendar,
  Filter,
  ChevronDown,
  RefreshCw,
} from 'lucide-react';
import { useAppStore } from '@/store/app';
import { cn } from '@/lib/utils';
import type { Field, WorkOrderType, PublicUser } from '../../shared/types';

const COLORS = {
  primary: '#22c55e',
  water: '#0ea5e9',
  warn: '#f97316',
  danger: '#ef4444',
  purple: '#a855f7',
  cyan: '#06b6d4',
};

function useCountUp(target: number, duration = 1500) {
  const [value, setValue] = useState(0);
  const startTimeRef = useRef<number | null>(null);
  const frameRef = useRef<number | null>(null);
  const prevTargetRef = useRef(0);

  useEffect(() => {
    if (target === prevTargetRef.current) return;
    const startValue = prevTargetRef.current;
    const diff = target - startValue;
    startTimeRef.current = null;

    const animate = (timestamp: number) => {
      if (startTimeRef.current === null) startTimeRef.current = timestamp;
      const elapsed = timestamp - startTimeRef.current;
      const progress = Math.min(elapsed / duration, 1);
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      setValue(startValue + diff * easeProgress);

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(animate);
      } else {
        prevTargetRef.current = target;
      }
    };

    frameRef.current = requestAnimationFrame(animate);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [target, duration]);

  return value;
}

function StatCard({
  label,
  value,
  suffix = '',
  icon: Icon,
  color = COLORS.primary,
}: {
  label: string;
  value: number;
  suffix?: string;
  icon: React.ElementType;
  color?: string;
}) {
  const displayValue = useCountUp(value);
  const isDecimal = value % 1 !== 0;

  return (
    <div className="relative overflow-hidden rounded-xl border border-green-500/20 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-md p-5 transition-all hover:border-green-500/40 hover:shadow-[0_0_25px_rgba(34,197,94,0.1)] group">
      <div
        className="absolute -right-6 -top-6 w-24 h-24 rounded-full opacity-10 group-hover:opacity-20 transition-opacity"
        style={{ backgroundColor: color }}
      />
      <div className="flex items-start justify-between relative z-10">
        <div className="flex-1">
          <p className="text-slate-400 text-sm mb-2">{label}</p>
          <p className="text-3xl font-bold text-white tracking-tight text-glow">
            {isDecimal ? displayValue.toFixed(1) : Math.round(displayValue)}
            <span className="text-base font-medium text-slate-400 ml-1">{suffix}</span>
          </p>
        </div>
        <div
          className="w-11 h-11 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: `${color}20`, color }}
        >
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

function getMoistureColor(moisture: number): string {
  if (moisture < 30) return '#5c3d2e';
  if (moisture < 45) return '#8b6914';
  if (moisture < 60) return '#65a30d';
  if (moisture < 75) return '#10b981';
  return '#06b6d4';
}

function getMoistureLabel(moisture: number): string {
  if (moisture < 30) return '干燥';
  if (moisture < 45) return '偏干';
  if (moisture < 60) return '适中';
  if (moisture < 75) return '湿润';
  return '饱和';
}

function SoilMoistureHeatmap({ fields }: { fields: Field[] }) {
  const [hoveredField, setHoveredField] = useState<Field | null>(null);
  const displayFields = fields.slice(0, 8);

  const legendItems = [
    { color: '#5c3d2e', label: '干燥 (<30%)' },
    { color: '#8b6914', label: '偏干 (30-45%)' },
    { color: '#65a30d', label: '适中 (45-60%)' },
    { color: '#10b981', label: '湿润 (60-75%)' },
    { color: '#06b6d4', label: '饱和 (>75%)' },
  ];

  return (
    <div className="h-full flex flex-col">
      <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
        <span className="w-1 h-4 bg-green-500 rounded-full" />
        土壤湿度热力图
      </h3>
      <div className="flex-1 grid grid-cols-4 grid-rows-2 gap-3 mb-4">
        {displayFields.map((field) => (
          <div
            key={field.id}
            className="relative rounded-lg p-3 cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg flex flex-col justify-between overflow-hidden"
            style={{
              backgroundColor: getMoistureColor(field.soilMoisture),
              boxShadow: `0 0 15px ${getMoistureColor(field.soilMoisture)}40`,
            }}
            onMouseEnter={() => setHoveredField(field)}
            onMouseLeave={() => setHoveredField(null)}
          >
            <div className="text-white font-medium text-sm truncate drop-shadow-md">
              {field.name}
            </div>
            <div>
              <div className="text-white text-2xl font-bold drop-shadow-md">
                {field.soilMoisture}%
              </div>
              <div className="text-white/80 text-xs">{getMoistureLabel(field.soilMoisture)}</div>
            </div>

            {hoveredField?.id === field.id && (
              <div className="absolute inset-0 bg-slate-900/95 backdrop-blur-sm p-3 rounded-lg flex flex-col justify-center animate-fade-in z-10">
                <div className="text-white font-semibold text-sm mb-2">{field.name}</div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">作物</span>
                    <span className="text-white">{field.cropName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">面积</span>
                    <span className="text-white">{field.area} m²</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">配额使用</span>
                    <span className="text-green-400">
                      {field.currentUsage}/{field.monthlyQuota} m³
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">使用率</span>
                    <span className={field.currentUsage / field.monthlyQuota > 0.9 ? 'text-orange-400' : 'text-white'}>
                      {Math.round((field.currentUsage / field.monthlyQuota) * 100)}%
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {legendItems.map((item) => (
          <div key={item.label} className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded-sm"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-xs text-slate-400">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function IrrigationProgress({
  fields,
  irrigationPlans,
}: {
  fields: Field[];
  irrigationPlans: ReturnType<typeof useAppStore.getState>['irrigationPlans'];
}) {
  const today = new Date().toISOString().split('T')[0];
  const todayPlans = irrigationPlans.filter((p) => p.date === today);

  const fieldMap = useMemo(() => {
    const map: Record<number, Field> = {};
    fields.forEach((f) => (map[f.id] = f));
    return map;
  }, [fields]);

  const pending = todayPlans.filter((p) => p.status === 'pending');
  const running = todayPlans.filter((p) => p.status === 'running');
  const completed = todayPlans.filter((p) => p.status === 'completed');
  const total = todayPlans.length || 1;
  const completedCount = completed.length;
  const progressPercent = Math.round((completedCount / total) * 100);

  const pieData = [
    { name: '已完成', value: completed.length, color: COLORS.primary },
    { name: '进行中', value: running.length, color: COLORS.water },
    { name: '待执行', value: pending.length, color: COLORS.warn },
  ];

  const allTasks = [
    ...running.map((p) => ({ ...p, category: 'running' as const })),
    ...pending.map((p) => ({ ...p, category: 'pending' as const })),
    ...completed.map((p) => ({ ...p, category: 'completed' as const })),
  ].slice(0, 5);

  const categoryConfig = {
    running: { label: '进行中', color: COLORS.water, bg: 'bg-sky-500/10' },
    pending: { label: '待执行', color: COLORS.warn, bg: 'bg-orange-500/10' },
    completed: { label: '已完成', color: COLORS.primary, bg: 'bg-green-500/10' },
  };

  return (
    <div className="h-full flex flex-col">
      <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
        <span className="w-1 h-4 bg-green-500 rounded-full" />
        当日灌溉进度
      </h3>
      <div className="flex gap-4 flex-1 min-h-0">
        <div className="w-[45%] flex flex-col items-center justify-center">
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={75}
                dataKey="value"
                startAngle={90}
                endAngle={-270}
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid rgba(34,197,94,0.2)',
                  borderRadius: '8px',
                  color: 'white',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="text-center -mt-24 mb-12">
            <div className="text-3xl font-bold text-white text-glow">{progressPercent}%</div>
            <div className="text-xs text-slate-400">完成进度</div>
          </div>
        </div>
        <div className="flex-1 flex flex-col gap-2 overflow-y-auto scrollbar-thin pr-1">
          {allTasks.length === 0 && (
            <div className="text-slate-500 text-sm text-center py-8">暂无灌溉任务</div>
          )}
          {allTasks.map((plan) => {
            const field = fieldMap[plan.fieldId];
            const config = categoryConfig[plan.category];
            const percent =
              plan.category === 'completed' ? 100 : plan.category === 'running' ? Math.floor(Math.random() * 50) + 30 : 0;
            return (
              <div
                key={plan.id}
                className="rounded-lg bg-slate-800/50 border border-slate-700/50 p-3"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-white font-medium">
                      {field?.name || `田块#${plan.fieldId}`}
                    </span>
                    <span
                      className={cn('text-xs px-2 py-0.5 rounded', config.bg)}
                      style={{ color: config.color }}
                    >
                      {config.label}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">
                    {plan.startTime}-{plan.endTime}
                  </span>
                </div>
                <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${percent}%`, backgroundColor: config.color }}
                  />
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-xs text-slate-500">{plan.waterAmount} m³</span>
                  <span className="text-xs font-medium" style={{ color: config.color }}>
                    {percent}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function FaultRanking({
  workOrders,
  users,
}: {
  workOrders: ReturnType<typeof useAppStore.getState>['workOrders'];
  users: PublicUser[];
}) {
  const typeLabels: Record<WorkOrderType, string> = {
    leak: '管道泄漏',
    valve_fault: '阀门故障',
    pump_fault: '水泵故障',
    sensor_fault: '传感器故障',
  };

  const typeColors: Record<WorkOrderType, string> = {
    leak: COLORS.danger,
    valve_fault: COLORS.warn,
    pump_fault: COLORS.purple,
    sensor_fault: COLORS.cyan,
  };

  const typeCounts: Record<WorkOrderType, number> = {
    leak: 0,
    valve_fault: 0,
    pump_fault: 0,
    sensor_fault: 0,
  };

  workOrders.forEach((wo) => {
    typeCounts[wo.type] = (typeCounts[wo.type] || 0) + 1;
  });

  const barData = Object.entries(typeCounts).map(([type, count]) => ({
    name: typeLabels[type as WorkOrderType],
    count,
    fill: typeColors[type as WorkOrderType],
  }));

  const repairmen = users.filter((u) => u.role === 'repairman');
  const repairStats = repairmen.map((r) => {
    const assigned = workOrders.filter((wo) => wo.assigneeId === r.id);
    const completed = assigned.filter((wo) => wo.status === 'completed');
    const rate = assigned.length > 0 ? Math.round((completed.length / assigned.length) * 100) : 0;
    return { name: r.name, total: assigned.length, completed: completed.length, rate };
  }).sort((a, b) => b.rate - a.rate);

  return (
    <div className="h-full flex flex-col">
      <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
        <span className="w-1 h-4 bg-green-500 rounded-full" />
        故障报修排行
      </h3>
      <div className="flex-1 flex gap-4 min-h-0">
        <div className="w-[55%]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={{ stroke: '#475569' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid rgba(34,197,94,0.2)',
                  borderRadius: '8px',
                  color: 'white',
                }}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]} barSize={30}>
                {barData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="flex-1 flex flex-col">
          <div className="text-sm text-slate-400 mb-2">维修工完成率</div>
          <div className="flex-1 overflow-y-auto scrollbar-thin">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-slate-500 text-xs border-b border-slate-700/50">
                  <th className="text-left font-normal pb-2">排名</th>
                  <th className="text-left font-normal pb-2">姓名</th>
                  <th className="text-center font-normal pb-2">完成/总数</th>
                  <th className="text-right font-normal pb-2">完成率</th>
                </tr>
              </thead>
              <tbody>
                {repairStats.map((stat, idx) => (
                  <tr key={stat.name} className="border-b border-slate-800/50">
                    <td className="py-2">
                      <span
                        className={cn(
                          'w-5 h-5 rounded-full inline-flex items-center justify-center text-xs font-bold',
                          idx === 0
                            ? 'bg-yellow-500/20 text-yellow-400'
                            : idx === 1
                            ? 'bg-slate-400/20 text-slate-300'
                            : idx === 2
                            ? 'bg-orange-600/20 text-orange-400'
                            : 'bg-slate-700/50 text-slate-500'
                        )}
                      >
                        {idx + 1}
                      </span>
                    </td>
                    <td className="py-2 text-white">{stat.name}</td>
                    <td className="py-2 text-center text-slate-300">
                      {stat.completed}/{stat.total}
                    </td>
                    <td className="py-2 text-right">
                      <span
                        className={cn(
                          'font-medium',
                          stat.rate >= 80 ? 'text-green-400' : stat.rate >= 60 ? 'text-yellow-400' : 'text-orange-400'
                        )}
                      >
                        {stat.rate}%
                      </span>
                    </td>
                  </tr>
                ))}
                {repairStats.length === 0 && (
                  <tr>
                    <td colSpan={4} className="text-center py-4 text-slate-500">
                      暂无数据
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function WaterUtilization({
  waterTrend,
  waterSummary,
}: {
  waterTrend: ReturnType<typeof useAppStore.getState>['waterTrend'];
  waterSummary: ReturnType<typeof useAppStore.getState>['waterSummary'];
}) {
  const lineData = waterTrend.map((item) => ({
    month: item.month.split('-').slice(1).join('月') + '月',
    利用率: Math.round((item.usage / item.quota) * 1000) / 10,
    使用率: Math.round((item.usage / item.quota) * 1000) / 10,
  }));

  const stats = [
    { label: '总用水量', value: waterSummary?.totalUsage ?? 0, unit: 'm³', color: COLORS.water },
    { label: '节水量', value: waterSummary?.savedWater ?? 0, unit: 'm³', color: COLORS.primary },
    { label: '同比', value: 5.2, unit: '%', color: COLORS.primary, prefix: '↓' },
    { label: '环比', value: 2.1, unit: '%', color: COLORS.warn, prefix: '↑' },
  ];

  return (
    <div className="h-full flex flex-col">
      <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
        <span className="w-1 h-4 bg-green-500 rounded-full" />
        水资源利用率
      </h3>
      <div className="flex-1 flex flex-col gap-3 min-h-0">
        <div className="flex-1 min-h-[160px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={lineData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
              <defs>
                <linearGradient id="utilGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={{ stroke: '#475569' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid rgba(34,197,94,0.2)',
                  borderRadius: '8px',
                  color: 'white',
                }}
                formatter={(value: number) => [`${value}%`, '利用率']}
              />
              <Legend
                wrapperStyle={{ fontSize: 11 }}
                formatter={(value) => <span className="text-slate-400">{value}</span>}
              />
              <Line
                type="monotone"
                dataKey="利用率"
                stroke={COLORS.primary}
                strokeWidth={2.5}
                dot={{ fill: COLORS.primary, r: 3, strokeWidth: 2, stroke: '#0f172a' }}
                activeDot={{ r: 5, stroke: COLORS.primary, strokeWidth: 2, fill: '#0f172a' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-lg border border-slate-700/50 bg-slate-800/30 p-2.5"
            >
              <div className="text-xs text-slate-400 mb-1">{stat.label}</div>
              <div className="text-lg font-bold" style={{ color: stat.color }}>
                {stat.prefix || ''}
                {stat.value}
                <span className="text-xs font-normal text-slate-500 ml-0.5">{stat.unit}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const {
    fields,
    workOrders,
    irrigationPlans,
    waterSummary,
    waterTrend,
    users,
    fetchFields,
    fetchWorkOrders,
    fetchIrrigationPlans,
    fetchWaterSummary,
    fetchWaterTrend,
    fetchUsers,
  } = useAppStore();

  const [selectedField, setSelectedField] = useState<string>('all');
  const [selectedCrop, setSelectedCrop] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const cropTypes = useMemo(() => {
    const types = new Set(fields.map((f) => f.cropType));
    return Array.from(types);
  }, [fields]);

  const fetchAllData = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        fetchFields(),
        fetchWorkOrders(),
        fetchIrrigationPlans(),
        fetchWaterSummary(),
        fetchWaterTrend(6),
        fetchUsers(),
      ]);
      setLastRefresh(new Date());
    } catch {
      // ignore
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAllData();
    const interval = setInterval(fetchAllData, 10000);
    return () => clearInterval(interval);
  }, []);

  const today = new Date().toISOString().split('T')[0];
  const todayIrrigationFields = irrigationPlans
    .filter((p) => p.date === today)
    .map((p) => p.fieldId);
  const irrigatedFieldCount = new Set(todayIrrigationFields).size;
  const runningTasks = irrigationPlans.filter(
    (p) => p.date === today && p.status === 'running'
  ).length;
  const highPriorityPending = workOrders.filter(
    (wo) => wo.priority === 'high' && wo.status !== 'completed'
  ).length;
  const utilizationRate = waterSummary?.utilizationRate ?? 0;

  const filteredFields = useMemo(() => {
    return fields.filter((f) => {
      if (selectedField !== 'all' && String(f.id) !== selectedField) return false;
      if (selectedCrop !== 'all' && f.cropType !== selectedCrop) return false;
      return true;
    });
  }, [fields, selectedField, selectedCrop]);

  return (
    <div className="min-h-screen bg-dark-900 text-white grid-bg p-6">
      <div className="max-w-[1800px] mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-glow">智慧农业灌溉监控中心</h1>
            <p className="text-slate-400 text-sm mt-1">
              最后更新：{lastRefresh.toLocaleTimeString('zh-CN')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <select
                value={selectedField}
                onChange={(e) => setSelectedField(e.target.value)}
                className="appearance-none bg-slate-800/80 border border-slate-700 rounded-lg pl-9 pr-8 py-2 text-sm text-white focus:outline-none focus:border-green-500/50 cursor-pointer"
              >
                <option value="all">全部田块</option>
                {fields.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
            <div className="relative">
              <select
                value={selectedCrop}
                onChange={(e) => setSelectedCrop(e.target.value)}
                className="appearance-none bg-slate-800/80 border border-slate-700 rounded-lg pl-3 pr-8 py-2 text-sm text-white focus:outline-none focus:border-green-500/50 cursor-pointer"
              >
                <option value="all">全部作物</option>
                {cropTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
            <div className="relative">
              <Calendar className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-slate-800/80 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-green-500/50 cursor-pointer"
              />
            </div>
            <button
              onClick={fetchAllData}
              disabled={refreshing}
              className="flex items-center gap-2 bg-green-500/10 hover:bg-green-500/20 border border-green-500/30 text-green-400 rounded-lg px-4 py-2 text-sm transition-colors disabled:opacity-50"
            >
              <RefreshCw className={cn('w-4 h-4', refreshing && 'animate-spin')} />
              刷新
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="今日灌溉田块数/总田块数"
            value={irrigatedFieldCount}
            suffix={`/${fields.length}`}
            icon={Droplets}
            color={COLORS.water}
          />
          <StatCard
            label="进行中灌溉任务"
            value={runningTasks}
            suffix="个"
            icon={Activity}
            color={COLORS.primary}
          />
          <StatCard
            label="待处理高优先级工单"
            value={highPriorityPending}
            suffix="个"
            icon={AlertTriangle}
            color={COLORS.warn}
          />
          <StatCard
            label="本月水资源利用率"
            value={utilizationRate}
            suffix="%"
            icon={TrendingUp}
            color={COLORS.primary}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-green-500/15 bg-slate-800/30 backdrop-blur-sm p-5 min-h-[380px] border-glow">
            <SoilMoistureHeatmap fields={filteredFields} />
          </div>
          <div className="rounded-xl border border-green-500/15 bg-slate-800/30 backdrop-blur-sm p-5 min-h-[380px] border-glow">
            <IrrigationProgress fields={fields} irrigationPlans={irrigationPlans} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-green-500/15 bg-slate-800/30 backdrop-blur-sm p-5 min-h-[380px] border-glow">
            <FaultRanking workOrders={workOrders} users={users} />
          </div>
          <div className="rounded-xl border border-green-500/15 bg-slate-800/30 backdrop-blur-sm p-5 min-h-[380px] border-glow">
            <WaterUtilization waterTrend={waterTrend} waterSummary={waterSummary} />
          </div>
        </div>
      </div>
    </div>
  );
}
