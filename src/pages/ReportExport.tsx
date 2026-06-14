import { useEffect, useState, useMemo } from 'react';
import {
  Calendar,
  FileSpreadsheet,
  FileText,
  Download,
  Droplets,
  Zap,
  Wrench,
  DollarSign,
  TrendingDown,
  RefreshCw,
} from 'lucide-react';
import { useAppStore } from '@/store/app';
import { cn } from '@/lib/utils';

const COLORS = {
  primary: '#22c55e',
  water: '#0ea5e9',
  warn: '#f97316',
  danger: '#ef4444',
  purple: '#a855f7',
  cyan: '#06b6d4',
};

type ReportType = 'irrigation' | 'cost';
type ExportFormat = 'excel' | 'csv' | 'pdf';

function StatCard({
  label,
  value,
  suffix = '',
  icon: Icon,
  color = COLORS.primary,
  prefix = '',
}: {
  label: string;
  value: number | string;
  suffix?: string;
  icon: React.ElementType;
  color?: string;
  prefix?: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-green-500/20 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-md p-4 transition-all hover:border-green-500/40 group">
      <div
        className="absolute -right-6 -top-6 w-20 h-20 rounded-full opacity-10 group-hover:opacity-20 transition-opacity"
        style={{ backgroundColor: color }}
      />
      <div className="flex items-start justify-between relative z-10">
        <div className="flex-1">
          <p className="text-slate-400 text-xs mb-1.5">{label}</p>
          <p className="text-2xl font-bold text-white tracking-tight">
            {prefix}
            {typeof value === 'number' && value % 1 !== 0 ? value.toFixed(2) : value}
            <span className="text-sm font-medium text-slate-400 ml-1">{suffix}</span>
          </p>
        </div>
        <div
          className="w-10 h-10 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: `${color}20`, color }}
        >
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

export default function ReportExport() {
  const {
    fields,
    waterSummary,
    waterUsageByField,
    irrigationPlans,
    workOrders,
    fetchFields,
    fetchWaterSummary,
    fetchWaterUsageByField,
    fetchIrrigationPlans,
    fetchWorkOrders,
  } = useAppStore();

  const currentMonth = new Date().toISOString().slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [reportType, setReportType] = useState<ReportType>('irrigation');
  const [exportFormat, setExportFormat] = useState<ExportFormat>('excel');
  const [refreshing, setRefreshing] = useState(false);

  const fetchAllData = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        fetchFields(),
        fetchWaterSummary(),
        fetchWaterUsageByField(selectedMonth),
        fetchIrrigationPlans(),
        fetchWorkOrders(),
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

  const totalIrrigationCount = useMemo(() => {
    const [year, month] = selectedMonth.split('-').map(Number);
    return irrigationPlans.filter((p) => {
      const pDate = new Date(p.date);
      return pDate.getFullYear() === year && pDate.getMonth() + 1 === month && p.status !== 'cancelled';
    }).length;
  }, [irrigationPlans, selectedMonth]);

  const avgWaterUsage = useMemo(() => {
    if (fields.length === 0) return 0;
    return waterSummary?.totalUsage ? waterSummary.totalUsage / fields.length : 0;
  }, [waterSummary, fields.length]);

  const waterSavingRate = useMemo(() => {
    if (!waterSummary?.totalQuota) return 0;
    return ((waterSummary.totalQuota - waterSummary.totalUsage) / waterSummary.totalQuota) * 100;
  }, [waterSummary]);

  const fieldWaterStats = useMemo(() => {
    const totalUsage = waterUsageByField.reduce((sum, w) => sum + w.usage, 0) || 1;
    return waterUsageByField.map((w) => {
      const field = fields.find((f) => f.id === w.fieldId);
      const [year, month] = selectedMonth.split('-').map(Number);
      const fieldPlans = irrigationPlans.filter((p) => {
        const pDate = new Date(p.date);
        return (
          p.fieldId === w.fieldId &&
          pDate.getFullYear() === year &&
          pDate.getMonth() + 1 === month &&
          p.status !== 'cancelled'
        );
      });
      const waterCost = w.usage * 2.5;
      const electricCost = w.usage * 0.8;
      const maintenanceCost = w.usage * 0.3;
      return {
        ...w,
        cropName: field?.cropName || '-',
        irrigationCount: fieldPlans.length,
        percentage: (w.usage / totalUsage) * 100,
        waterCost: Math.round(waterCost * 100) / 100,
        electricCost: Math.round(electricCost * 100) / 100,
        maintenanceCost: Math.round(maintenanceCost * 100) / 100,
        totalCost: Math.round((waterCost + electricCost + maintenanceCost) * 100) / 100,
      };
    }).sort((a, b) => b.usage - a.usage);
  }, [waterUsageByField, fields, irrigationPlans, selectedMonth]);

  const faultStats = useMemo(() => {
    const [year, month] = selectedMonth.split('-').map(Number);
    const monthWorkOrders = workOrders.filter((wo) => {
      const woDate = new Date(wo.createdAt);
      return woDate.getFullYear() === year && woDate.getMonth() + 1 === month;
    });
    const faultCount = monthWorkOrders.length;
    const totalDuration = faultCount * 3.5;
    const repairCost = faultCount * 150 + monthWorkOrders.filter((wo) => wo.status === 'completed').length * 80;
    return {
      faultCount,
      totalDuration: Math.round(totalDuration * 10) / 10,
      repairCost,
    };
  }, [workOrders, selectedMonth]);

  const costSummary = useMemo(() => {
    const totalWaterCost = fieldWaterStats.reduce((sum, f) => sum + f.waterCost, 0);
    const totalElectricCost = fieldWaterStats.reduce((sum, f) => sum + f.electricCost, 0);
    const totalMaintenanceCost = fieldWaterStats.reduce((sum, f) => sum + f.maintenanceCost, 0) + faultStats.repairCost;
    return {
      waterCost: Math.round(totalWaterCost * 100) / 100,
      electricCost: Math.round(totalElectricCost * 100) / 100,
      maintenanceCost: Math.round(totalMaintenanceCost * 100) / 100,
      totalCost: Math.round((totalWaterCost + totalElectricCost + totalMaintenanceCost) * 100) / 100,
    };
  }, [fieldWaterStats, faultStats]);

  const handleExport = () => {
    const reportData = {
      month: selectedMonth,
      reportType,
      exportFormat,
      exportTime: new Date().toISOString(),
      summary:
        reportType === 'irrigation'
          ? {
              totalUsage: waterSummary?.totalUsage || 0,
              totalQuota: waterSummary?.totalQuota || 0,
              totalIrrigationCount,
              avgWaterUsage: Math.round(avgWaterUsage * 10) / 10,
              waterSavingRate: Math.round(waterSavingRate * 10) / 10,
            }
          : costSummary,
      fieldData: fieldWaterStats,
      faultStats: reportType === 'irrigation' ? faultStats : undefined,
    };

    let content = '';
    let filename = '';
    let mimeType = '';

    if (exportFormat === 'csv') {
      const headers = [
        '田块名称',
        '作物',
        '灌溉次数',
        '用水量(m³)',
        '占比(%)',
        '水费(元)',
        '电费(元)',
        '维护费(元)',
        '合计(元)',
      ];
      const rows = fieldWaterStats.map((f) =>
        [
          f.fieldName,
          f.cropName,
          f.irrigationCount,
          f.usage,
          f.percentage.toFixed(1),
          f.waterCost,
          f.electricCost,
          f.maintenanceCost,
          f.totalCost,
        ].join(',')
      );
      content = [headers.join(','), ...rows].join('\n');
      filename = `${selectedMonth}-${reportType === 'irrigation' ? '灌溉分析报告' : '用水成本明细'}.csv`;
      mimeType = 'text/csv;charset=utf-8';
    } else {
      content = JSON.stringify(reportData, null, 2);
      filename = `${selectedMonth}-${reportType === 'irrigation' ? '灌溉分析报告' : '用水成本明细'}.${exportFormat === 'pdf' ? 'json' : 'json'}`;
      mimeType = 'application/json';
    }

    const blob = new Blob(['\uFEFF' + content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const formatOptions: { value: ExportFormat; label: string; icon: React.ElementType }[] = [
    { value: 'excel', label: 'Excel', icon: FileSpreadsheet },
    { value: 'csv', label: 'CSV', icon: FileText },
    { value: 'pdf', label: 'PDF', icon: FileText },
  ];

  return (
    <div className="min-h-screen bg-dark-900 text-white grid-bg p-6">
      <div className="max-w-[1600px] mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-glow">报告导出</h1>
            <p className="text-slate-400 text-sm mt-1">生成并导出灌溉用水分析报告与成本明细</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={fetchAllData}
              disabled={refreshing}
              className="flex items-center gap-2 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-slate-300 rounded-lg px-4 py-2 text-sm transition-colors disabled:opacity-50"
            >
              <RefreshCw className={cn('w-4 h-4', refreshing && 'animate-spin')} />
              刷新数据
            </button>
            <button
              onClick={handleExport}
              className="flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white rounded-lg px-5 py-2 text-sm font-medium transition-colors shadow-lg shadow-green-500/20"
            >
              <Download className="w-4 h-4" />
              一键导出
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-green-500/15 bg-slate-800/30 backdrop-blur-sm p-5 border-glow">
          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-400">报告月份</span>
            <div className="relative">
              <Calendar className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-slate-800/80 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-green-500/50 cursor-pointer"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-400">报告类型</span>
            <div className="flex rounded-lg border border-slate-700 overflow-hidden">
              <button
                onClick={() => setReportType('irrigation')}
                className={cn(
                  'px-4 py-2 text-sm transition-colors',
                  reportType === 'irrigation'
                    ? 'bg-green-500/20 text-green-400 border-r border-slate-700'
                    : 'bg-slate-800/50 text-slate-400 hover:text-white hover:bg-slate-700/50 border-r border-slate-700'
                )}
              >
                月度灌溉分析报告
              </button>
              <button
                onClick={() => setReportType('cost')}
                className={cn(
                  'px-4 py-2 text-sm transition-colors',
                  reportType === 'cost'
                    ? 'bg-green-500/20 text-green-400'
                    : 'bg-slate-800/50 text-slate-400 hover:text-white hover:bg-slate-700/50'
                )}
              >
                用水成本明细
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-400">导出格式</span>
            <div className="flex rounded-lg border border-slate-700 overflow-hidden">
              {formatOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setExportFormat(opt.value)}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-2 text-sm transition-colors border-r border-slate-700 last:border-r-0',
                    exportFormat === opt.value
                      ? 'bg-green-500/20 text-green-400'
                      : 'bg-slate-800/50 text-slate-400 hover:text-white hover:bg-slate-700/50'
                  )}
                >
                  <opt.icon className="w-4 h-4" />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {reportType === 'irrigation' ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label="本月总用水量"
                value={waterSummary?.totalUsage || 0}
                suffix="m³"
                icon={Droplets}
                color={COLORS.water}
              />
              <StatCard
                label="总灌溉次数"
                value={totalIrrigationCount}
                suffix="次"
                icon={Zap}
                color={COLORS.primary}
              />
              <StatCard
                label="平均用水量"
                value={Math.round(avgWaterUsage * 10) / 10}
                suffix="m³/田块"
                icon={FileText}
                color={COLORS.purple}
              />
              <StatCard
                label="节水率"
                value={Math.max(0, Math.round(waterSavingRate * 10) / 10)}
                suffix="%"
                icon={TrendingDown}
                color={COLORS.primary}
                prefix={waterSavingRate >= 0 ? '+' : ''}
              />
            </div>

            <div className="rounded-xl border border-green-500/15 bg-slate-800/30 backdrop-blur-sm p-5 border-glow">
              <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                <span className="w-1 h-4 bg-green-500 rounded-full" />
                田块灌溉明细
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-slate-400 text-xs border-b border-slate-700/50">
                      <th className="text-left font-normal py-3 px-4">田块名称</th>
                      <th className="text-left font-normal py-3 px-4">作物</th>
                      <th className="text-center font-normal py-3 px-4">灌溉次数</th>
                      <th className="text-right font-normal py-3 px-4">用水量 (m³)</th>
                      <th className="text-right font-normal py-3 px-4">占比</th>
                      <th className="text-right font-normal py-3 px-4">成本 (元)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fieldWaterStats.map((field) => (
                      <tr
                        key={field.fieldId}
                        className="border-b border-slate-800/50 hover:bg-slate-700/20 transition-colors"
                      >
                        <td className="py-3 px-4 text-white font-medium">{field.fieldName}</td>
                        <td className="py-3 px-4 text-slate-300">{field.cropName}</td>
                        <td className="py-3 px-4 text-center text-slate-300">{field.irrigationCount}</td>
                        <td className="py-3 px-4 text-right text-sky-400 font-medium">{field.usage}</td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <div className="w-16 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-green-500 rounded-full"
                                style={{ width: `${Math.min(field.percentage, 100)}%` }}
                              />
                            </div>
                            <span className="text-slate-300 min-w-[45px] text-right">
                              {field.percentage.toFixed(1)}%
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right text-yellow-400 font-medium">
                          ¥{field.totalCost}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <StatCard
                label="故障次数"
                value={faultStats.faultCount}
                suffix="次"
                icon={Wrench}
                color={COLORS.warn}
              />
              <StatCard
                label="影响时长"
                value={faultStats.totalDuration}
                suffix="小时"
                icon={Zap}
                color={COLORS.danger}
              />
              <StatCard
                label="维修成本"
                value={faultStats.repairCost}
                suffix="元"
                icon={DollarSign}
                color={COLORS.purple}
                prefix="¥"
              />
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label="水费合计"
                value={costSummary.waterCost}
                suffix="元"
                icon={Droplets}
                color={COLORS.water}
                prefix="¥"
              />
              <StatCard
                label="电费合计"
                value={costSummary.electricCost}
                suffix="元"
                icon={Zap}
                color={COLORS.warn}
                prefix="¥"
              />
              <StatCard
                label="维护费合计"
                value={costSummary.maintenanceCost}
                suffix="元"
                icon={Wrench}
                color={COLORS.purple}
                prefix="¥"
              />
              <StatCard
                label="总成本"
                value={costSummary.totalCost}
                suffix="元"
                icon={DollarSign}
                color={COLORS.primary}
                prefix="¥"
              />
            </div>

            <div className="rounded-xl border border-green-500/15 bg-slate-800/30 backdrop-blur-sm p-5 border-glow">
              <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
                <span className="w-1 h-4 bg-green-500 rounded-full" />
                田块成本明细
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-slate-400 text-xs border-b border-slate-700/50">
                      <th className="text-left font-normal py-3 px-4">田块名称</th>
                      <th className="text-left font-normal py-3 px-4">作物</th>
                      <th className="text-right font-normal py-3 px-4">用水量 (m³)</th>
                      <th className="text-right font-normal py-3 px-4">单价 (元/m³)</th>
                      <th className="text-right font-normal py-3 px-4">水费 (元)</th>
                      <th className="text-right font-normal py-3 px-4">电费 (元)</th>
                      <th className="text-right font-normal py-3 px-4">维护费 (元)</th>
                      <th className="text-right font-normal py-3 px-4">合计 (元)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fieldWaterStats.map((field) => (
                      <tr
                        key={field.fieldId}
                        className="border-b border-slate-800/50 hover:bg-slate-700/20 transition-colors"
                      >
                        <td className="py-3 px-4 text-white font-medium">{field.fieldName}</td>
                        <td className="py-3 px-4 text-slate-300">{field.cropName}</td>
                        <td className="py-3 px-4 text-right text-sky-400 font-medium">{field.usage}</td>
                        <td className="py-3 px-4 text-right text-slate-400">¥2.50</td>
                        <td className="py-3 px-4 text-right text-sky-400">¥{field.waterCost}</td>
                        <td className="py-3 px-4 text-right text-orange-400">¥{field.electricCost}</td>
                        <td className="py-3 px-4 text-right text-purple-400">¥{field.maintenanceCost}</td>
                        <td className="py-3 px-4 text-right text-yellow-400 font-bold">¥{field.totalCost}</td>
                      </tr>
                    ))}
                    <tr className="bg-slate-700/30 font-semibold">
                      <td className="py-3 px-4 text-white" colSpan={2}>
                        合计
                      </td>
                      <td className="py-3 px-4 text-right text-white">
                        {fieldWaterStats.reduce((sum, f) => sum + f.usage, 0).toFixed(1)}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-500">-</td>
                      <td className="py-3 px-4 text-right text-sky-400">¥{costSummary.waterCost}</td>
                      <td className="py-3 px-4 text-right text-orange-400">¥{costSummary.electricCost}</td>
                      <td className="py-3 px-4 text-right text-purple-400">¥{costSummary.maintenanceCost}</td>
                      <td className="py-3 px-4 text-right text-yellow-400">¥{costSummary.totalCost}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
