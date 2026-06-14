import { useEffect, useState, useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
} from 'recharts';
import {
  Droplets,
  Target,
  TrendingUp,
  Leaf,
  Gauge,
  AlertTriangle,
  Calendar,
  ChevronDown,
  RefreshCw,
  Play,
} from 'lucide-react';
import { useAppStore } from '@/store/app';
import { useAuthStore } from '@/store/auth';
import { cn } from '@/lib/utils';
import StatusBadge from '@/components/ui/StatusBadge';
import type { Field } from '../../shared/types';

const COLORS = {
  primary: '#22c55e',
  water: '#0ea5e9',
  warn: '#f97316',
  danger: '#ef4444',
  purple: '#a855f7',
  cyan: '#06b6d4',
};

const PIE_COLORS = ['#22c55e', '#0ea5e9', '#f97316', '#a855f7', '#06b6d4', '#eab308', '#ec4899'];

function StatCard({
  label,
  value,
  suffix = '',
  icon: Icon,
  color = COLORS.primary,
  prefix = '',
}: {
  label: string;
  value: number;
  suffix?: string;
  icon: React.ElementType;
  color?: string;
  prefix?: string;
}) {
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
            {prefix}
            {isDecimal ? value.toFixed(1) : Math.round(value)}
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

export default function WaterStatistics() {
  const { user } = useAuthStore();
  const isOwner = user?.role === 'owner';

  const {
    fields,
    waterSummary,
    waterUsageByField,
    waterTrend,
    fetchFields,
    fetchWaterSummary,
    fetchWaterUsageByField,
    fetchWaterTrend,
    editField,
  } = useAppStore();

  const currentMonth = new Date().toISOString().slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [selectedField, setSelectedField] = useState<string>('all');
  const [selectedCrop, setSelectedCrop] = useState<string>('all');
  const [refreshing, setRefreshing] = useState(false);

  const cropTypes = useMemo(() => {
    const types = new Set(fields.map((f) => f.cropType));
    return Array.from(types);
  }, [fields]);

  const fetchAllData = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        fetchFields(),
        fetchWaterSummary(),
        fetchWaterUsageByField(selectedMonth),
        fetchWaterTrend(6),
      ]);
    } catch {
      // ignore
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [selectedMonth]);

  const filteredFields = useMemo(() => {
    return fields.filter((f) => {
      if (selectedField !== 'all' && String(f.id) !== selectedField) return false;
      if (selectedCrop !== 'all' && f.cropType !== selectedCrop) return false;
      return true;
    });
  }, [fields, selectedField, selectedCrop]);

  const filteredWaterUsage = useMemo(() => {
    return waterUsageByField.filter((w) => {
      if (selectedField !== 'all' && String(w.fieldId) !== selectedField) return false;
      const field = fields.find((f) => f.id === w.fieldId);
      if (selectedCrop !== 'all' && field?.cropType !== selectedCrop) return false;
      return true;
    }).sort((a, b) => b.usage - a.usage);
  }, [waterUsageByField, fields, selectedField, selectedCrop]);

  const barChartData = useMemo(() => {
    return filteredWaterUsage.map((item) => ({
      name: item.fieldName,
      usage: item.usage,
      quota: item.quota,
      overQuota: item.usage > item.quota,
    }));
  }, [filteredWaterUsage]);

  const pieChartData = useMemo(() => {
    const cropUsage: Record<string, number> = {};
    filteredWaterUsage.forEach((item) => {
      const field = fields.find((f) => f.id === item.fieldId);
      if (field) {
        cropUsage[field.cropName] = (cropUsage[field.cropName] || 0) + item.usage;
      }
    });
    return Object.entries(cropUsage).map(([name, value]) => ({
      name,
      value: Math.round(value * 10) / 10,
    }));
  }, [filteredWaterUsage, fields]);

  const lineChartData = useMemo(() => {
    return waterTrend.map((item) => ({
      month: item.month.split('-').slice(1).join('月') + '月',
      用水量: item.usage,
      配额: item.quota,
    }));
  }, [waterTrend]);

  const warningFields = useMemo(() => {
    return filteredFields
      .filter((f) => f.currentUsage / f.monthlyQuota >= 0.8)
      .sort((a, b) => b.currentUsage / b.monthlyQuota - a.currentUsage / a.monthlyQuota);
  }, [filteredFields]);

  const overQuotaCount = useMemo(() => {
    return filteredFields.filter((f) => f.currentUsage > f.monthlyQuota).length;
  }, [filteredFields]);

  const handleResumeField = async (field: Field) => {
    try {
      await editField(field.id, { status: 'normal' });
      await fetchFields();
    } catch {
      // ignore
    }
  };

  const totalUsage = filteredWaterUsage.reduce((sum, w) => sum + w.usage, 0);
  const totalQuota = filteredWaterUsage.reduce((sum, w) => sum + w.quota, 0);

  return (
    <div className="min-h-screen bg-dark-900 text-white grid-bg p-6">
      <div className="max-w-[1800px] mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-glow">用水统计分析</h1>
            <p className="text-slate-400 text-sm mt-1">全面监控农田用水情况，优化水资源配置</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Calendar className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-slate-800/80 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-green-500/50 cursor-pointer"
              />
            </div>
            <div className="relative">
              <select
                value={selectedField}
                onChange={(e) => setSelectedField(e.target.value)}
                className="appearance-none bg-slate-800/80 border border-slate-700 rounded-lg pl-3 pr-8 py-2 text-sm text-white focus:outline-none focus:border-green-500/50 cursor-pointer"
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <StatCard
            label="总用水量"
            value={totalUsage || waterSummary?.totalUsage || 0}
            suffix="m³"
            icon={Droplets}
            color={COLORS.water}
          />
          <StatCard
            label="总配额"
            value={totalQuota || waterSummary?.totalQuota || 0}
            suffix="m³"
            icon={Target}
            color={COLORS.primary}
          />
          <StatCard
            label="使用率"
            value={waterSummary?.usageRate || (totalQuota > 0 ? (totalUsage / totalQuota) * 100 : 0)}
            suffix="%"
            icon={Gauge}
            color={COLORS.purple}
          />
          <StatCard
            label="节水量"
            value={waterSummary?.savedWater || 0}
            suffix="m³"
            icon={Leaf}
            color={COLORS.primary}
          />
          <StatCard
            label="利用率"
            value={waterSummary?.utilizationRate || 0}
            suffix="%"
            icon={TrendingUp}
            color={COLORS.cyan}
          />
          <StatCard
            label="超配额田块"
            value={overQuotaCount}
            suffix="个"
            icon={AlertTriangle}
            color={COLORS.danger}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-green-500/15 bg-slate-800/30 backdrop-blur-sm p-5 min-h-[380px] border-glow">
            <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
              <span className="w-1 h-4 bg-green-500 rounded-full" />
              田块用水排行
            </h3>
            <div className="h-[calc(100%-3rem)]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={barChartData}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={{ stroke: '#475569' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={80}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      border: '1px solid rgba(34,197,94,0.2)',
                      borderRadius: '8px',
                      color: 'white',
                    }}
                    formatter={(value: number, name: string) => [
                      `${value} m³`,
                      name === 'usage' ? '用水量' : '配额',
                    ]}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: 11 }}
                    formatter={(value) => <span className="text-slate-400">{value === 'usage' ? '用水量' : '配额'}</span>}
                  />
                  <Bar dataKey="quota" fill="#334155" radius={[0, 4, 4, 0]} barSize={16} />
                  <Bar dataKey="usage" radius={[0, 4, 4, 0]} barSize={16}>
                    {barChartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.overQuota ? COLORS.danger : COLORS.water}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-green-500/15 bg-slate-800/30 backdrop-blur-sm p-5 min-h-[380px] border-glow">
            <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
              <span className="w-1 h-4 bg-green-500 rounded-full" />
              作物类型用水统计
            </h3>
            <div className="h-[calc(100%-3rem)]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={{ stroke: '#475569', strokeWidth: 1 }}
                  >
                    {pieChartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      border: '1px solid rgba(34,197,94,0.2)',
                      borderRadius: '8px',
                      color: 'white',
                    }}
                    formatter={(value: number) => [`${value} m³`, '用水量']}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-green-500/15 bg-slate-800/30 backdrop-blur-sm p-5 min-h-[320px] border-glow">
          <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
            <span className="w-1 h-4 bg-green-500 rounded-full" />
            月度用水趋势
          </h3>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineChartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                <defs>
                  <linearGradient id="usageGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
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
                  tickFormatter={(v) => `${v}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid rgba(34,197,94,0.2)',
                    borderRadius: '8px',
                    color: 'white',
                  }}
                  formatter={(value: number, name: string) => [`${value} m³`, name]}
                />
                <Legend
                  wrapperStyle={{ fontSize: 11 }}
                  formatter={(value) => <span className="text-slate-400">{value}</span>}
                />
                <Line
                  type="monotone"
                  dataKey="配额"
                  stroke={COLORS.primary}
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={{ fill: COLORS.primary, r: 3, strokeWidth: 2, stroke: '#0f172a' }}
                />
                <Line
                  type="monotone"
                  dataKey="用水量"
                  stroke={COLORS.water}
                  strokeWidth={2.5}
                  dot={{ fill: COLORS.water, r: 4, strokeWidth: 2, stroke: '#0f172a' }}
                  activeDot={{ r: 6, stroke: COLORS.water, strokeWidth: 2, fill: '#0f172a' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-green-500/15 bg-slate-800/30 backdrop-blur-sm p-5 border-glow">
          <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
            <span className="w-1 h-4 bg-yellow-500 rounded-full" />
            预警列表
            <span className="text-xs text-slate-400 font-normal">
              （配额使用率 ≥ 80% 的田块）
            </span>
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-slate-400 text-xs border-b border-slate-700/50">
                  <th className="text-left font-normal py-3 px-4">田块</th>
                  <th className="text-left font-normal py-3 px-4">作物</th>
                  <th className="text-left font-normal py-3 px-4">已用/配额</th>
                  <th className="text-left font-normal py-3 px-4">使用率</th>
                  <th className="text-left font-normal py-3 px-4">状态</th>
                  {isOwner && <th className="text-right font-normal py-3 px-4">操作</th>}
                </tr>
              </thead>
              <tbody>
                {warningFields.map((field) => {
                  const rate = (field.currentUsage / field.monthlyQuota) * 100;
                  return (
                    <tr
                      key={field.id}
                      className="border-b border-slate-800/50 hover:bg-slate-700/20 transition-colors"
                    >
                      <td className="py-3 px-4 text-white font-medium">{field.name}</td>
                      <td className="py-3 px-4 text-slate-300">{field.cropName}</td>
                      <td className="py-3 px-4 text-slate-300">
                        {field.currentUsage} / {field.monthlyQuota} m³
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 max-w-[100px] h-2 bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${Math.min(rate, 100)}%`,
                                backgroundColor:
                                  rate >= 100 ? COLORS.danger : rate >= 90 ? COLORS.warn : COLORS.primary,
                              }}
                            />
                          </div>
                          <span
                            className={cn(
                              'font-medium min-w-[48px]',
                              rate >= 100
                                ? 'text-red-400'
                                : rate >= 90
                                ? 'text-orange-400'
                                : 'text-yellow-400'
                            )}
                          >
                            {rate.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={field.status} />
                      </td>
                      {isOwner && (
                        <td className="py-3 px-4 text-right">
                          {field.status === 'suspended' ? (
                            <button
                              onClick={() => handleResumeField(field)}
                              className="inline-flex items-center gap-1.5 bg-green-500/10 hover:bg-green-500/20 border border-green-500/30 text-green-400 rounded-lg px-3 py-1.5 text-xs transition-colors"
                            >
                              <Play className="w-3 h-3" />
                              恢复权限
                            </button>
                          ) : (
                            <span className="text-slate-500 text-xs">-</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
                {warningFields.length === 0 && (
                  <tr>
                    <td
                      colSpan={isOwner ? 6 : 5}
                      className="text-center py-8 text-slate-500"
                    >
                      暂无预警田块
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
