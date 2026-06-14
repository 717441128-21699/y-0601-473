import { useState } from 'react';
import {
  Sprout,
  Clock,
  AlertTriangle,
  Cloud,
  Save,
  Edit3,
  Check,
  X,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth';
import { cn } from '@/lib/utils';

interface CropConfig {
  id: number;
  name: string;
  dailyWaterNeed: number;
  minHumidity: number;
  maxHumidity: number;
  editing?: boolean;
}

const initialCrops: CropConfig[] = [
  { id: 1, name: '小麦', dailyWaterNeed: 8, minHumidity: 40, maxHumidity: 65 },
  { id: 2, name: '玉米', dailyWaterNeed: 10, minHumidity: 45, maxHumidity: 70 },
  { id: 3, name: '水稻', dailyWaterNeed: 15, minHumidity: 60, maxHumidity: 85 },
  { id: 4, name: '西红柿', dailyWaterNeed: 12, minHumidity: 50, maxHumidity: 75 },
  { id: 5, name: '大豆', dailyWaterNeed: 7, minHumidity: 35, maxHumidity: 60 },
  { id: 6, name: '黄瓜', dailyWaterNeed: 11, minHumidity: 55, maxHumidity: 80 },
  { id: 7, name: '辣椒', dailyWaterNeed: 9, minHumidity: 45, maxHumidity: 70 },
];

interface IrrigationConfig {
  morningStartTime: string;
  eveningStartTime: string;
  soilMoistureThreshold: number;
  maxIrrigationDuration: number;
}

interface WarningConfig {
  quotaUsageRate: number;
  flowAbnormalDeviation: number;
  workOrderEscalationHours: number;
}

interface WeatherConfig {
  city: string;
  apiKey: string;
}

interface SectionCardProps {
  icon: React.ElementType;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

function SectionCard({ icon: Icon, title, subtitle, children }: SectionCardProps) {
  return (
    <div className="rounded-xl border border-green-500/15 bg-slate-800/30 backdrop-blur-sm p-5 border-glow">
      <div className="flex items-start gap-3 mb-5">
        <div className="w-10 h-10 rounded-lg bg-green-500/15 flex items-center justify-center text-green-400">
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-white">{title}</h3>
          {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

function ConfigInput({
  label,
  type = 'text',
  value,
  onChange,
  suffix,
  min,
  max,
  placeholder,
}: {
  label: string;
  type?: string;
  value: string | number;
  onChange: (value: string | number) => void;
  suffix?: string;
  min?: number;
  max?: number;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-sm text-slate-400 mb-1.5">{label}</label>
      <div className="relative">
        <input
          type={type}
          value={value}
          min={min}
          max={max}
          placeholder={placeholder}
          onChange={(e) =>
            onChange(type === 'number' ? Number(e.target.value) : e.target.value)
          }
          className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500/50 pr-12"
        />
        {suffix && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

export default function SystemConfig() {
  const { user } = useAuthStore();
  const isOwner = user?.role === 'owner';

  const [crops, setCrops] = useState<CropConfig[]>(initialCrops);
  const [editingCropId, setEditingCropId] = useState<number | null>(null);
  const [editBuffer, setEditBuffer] = useState<CropConfig | null>(null);

  const [irrigationConfig, setIrrigationConfig] = useState<IrrigationConfig>({
    morningStartTime: '05:30',
    eveningStartTime: '18:00',
    soilMoistureThreshold: 40,
    maxIrrigationDuration: 180,
  });

  const [warningConfig, setWarningConfig] = useState<WarningConfig>({
    quotaUsageRate: 80,
    flowAbnormalDeviation: 30,
    workOrderEscalationHours: 24,
  });

  const [weatherConfig, setWeatherConfig] = useState<WeatherConfig>({
    city: '郑州市',
    apiKey: '',
  });

  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleEditCrop = (crop: CropConfig) => {
    setEditingCropId(crop.id);
    setEditBuffer({ ...crop });
  };

  const handleCancelEdit = () => {
    setEditingCropId(null);
    setEditBuffer(null);
  };

  const handleSaveCrop = () => {
    if (!editBuffer) return;
    setCrops((prev) =>
      prev.map((c) => (c.id === editBuffer.id ? { ...editBuffer, editing: false } : c))
    );
    setEditingCropId(null);
    setEditBuffer(null);
  };

  const handleUpdateBuffer = (field: keyof CropConfig, value: number | string) => {
    if (!editBuffer) return;
    setEditBuffer({ ...editBuffer, [field]: value });
  };

  const handleSaveAll = () => {
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  if (!isOwner) {
    return (
      <div className="min-h-screen bg-dark-900 text-white grid-bg p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🔒</div>
          <h2 className="text-xl font-semibold mb-2">无访问权限</h2>
          <p className="text-slate-400">仅农场主可访问系统设置页面</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-900 text-white grid-bg p-6">
      <div className="max-w-[1400px] mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-glow">系统设置</h1>
            <p className="text-slate-400 text-sm mt-1">
              配置灌溉参数、预警规则及第三方服务接入
            </p>
          </div>
          <button
            onClick={handleSaveAll}
            className={cn(
              'flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-medium transition-all shadow-lg',
              saveSuccess
                ? 'bg-green-600 text-white shadow-green-500/30'
                : 'bg-green-500 hover:bg-green-600 text-white shadow-green-500/20'
            )}
          >
            {saveSuccess ? (
              <>
                <Check className="w-4 h-4" />
                已保存
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                保存设置
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <SectionCard
            icon={Sprout}
            title="作物需水量配置"
            subtitle="配置不同作物的每日需水量和最优湿度范围"
          >
            <div className="overflow-x-auto rounded-lg border border-slate-700/50">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-slate-400 text-xs bg-slate-800/50">
                    <th className="text-left font-normal py-3 px-4">作物名称</th>
                    <th className="text-center font-normal py-3 px-4">
                      每日需水量
                      <br />
                      <span className="text-slate-500">(L/㎡)</span>
                    </th>
                    <th className="text-center font-normal py-3 px-4">
                      最优湿度范围
                      <br />
                      <span className="text-slate-500">(%)</span>
                    </th>
                    <th className="text-right font-normal py-3 px-4">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {crops.map((crop) => {
                    const isEditing = editingCropId === crop.id;
                    const display = isEditing && editBuffer ? editBuffer : crop;
                    return (
                      <tr
                        key={crop.id}
                        className="border-t border-slate-800/50 hover:bg-slate-700/10 transition-colors"
                      >
                        <td className="py-3 px-4 text-white font-medium">
                          {isEditing ? (
                            <input
                              type="text"
                              value={display.name}
                              onChange={(e) => handleUpdateBuffer('name', e.target.value)}
                              className="w-24 bg-slate-800 border border-slate-600 rounded px-2 py-1 text-sm text-white focus:outline-none focus:border-green-500/50"
                            />
                          ) : (
                            display.name
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {isEditing ? (
                            <input
                              type="number"
                              value={display.dailyWaterNeed}
                              onChange={(e) =>
                                handleUpdateBuffer('dailyWaterNeed', Number(e.target.value))
                              }
                              className="w-20 bg-slate-800 border border-slate-600 rounded px-2 py-1 text-sm text-white text-center focus:outline-none focus:border-green-500/50"
                            />
                          ) : (
                            <span className="text-sky-400 font-medium">
                              {display.dailyWaterNeed} L/㎡
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {isEditing ? (
                            <div className="flex items-center justify-center gap-1">
                              <input
                                type="number"
                                value={display.minHumidity}
                                onChange={(e) =>
                                  handleUpdateBuffer('minHumidity', Number(e.target.value))
                                }
                                className="w-14 bg-slate-800 border border-slate-600 rounded px-2 py-1 text-sm text-white text-center focus:outline-none focus:border-green-500/50"
                              />
                              <span className="text-slate-500">~</span>
                              <input
                                type="number"
                                value={display.maxHumidity}
                                onChange={(e) =>
                                  handleUpdateBuffer('maxHumidity', Number(e.target.value))
                                }
                                className="w-14 bg-slate-800 border border-slate-600 rounded px-2 py-1 text-sm text-white text-center focus:outline-none focus:border-green-500/50"
                              />
                              <span className="text-slate-500">%</span>
                            </div>
                          ) : (
                            <span className="text-green-400 font-medium">
                              {display.minHumidity}% ~ {display.maxHumidity}%
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {isEditing ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={handleSaveCrop}
                                className="flex items-center justify-center w-7 h-7 rounded-lg bg-green-500/15 text-green-400 hover:bg-green-500/25 transition-colors"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                onClick={handleCancelEdit}
                                className="flex items-center justify-center w-7 h-7 rounded-lg bg-slate-700/50 text-slate-400 hover:bg-slate-700 transition-colors"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => handleEditCrop(crop)}
                              className="flex items-center justify-end gap-1 text-sky-400 hover:text-sky-300 text-xs ml-auto"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              编辑
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </SectionCard>

          <SectionCard
            icon={Clock}
            title="灌溉策略规则"
            subtitle="设置自动灌溉的时间窗口与触发条件"
          >
            <div className="grid grid-cols-2 gap-4">
              <ConfigInput
                label="清晨开始时间"
                type="time"
                value={irrigationConfig.morningStartTime}
                onChange={(v) =>
                  setIrrigationConfig({ ...irrigationConfig, morningStartTime: String(v) })
                }
              />
              <ConfigInput
                label="傍晚开始时间"
                type="time"
                value={irrigationConfig.eveningStartTime}
                onChange={(v) =>
                  setIrrigationConfig({ ...irrigationConfig, eveningStartTime: String(v) })
                }
              />
              <ConfigInput
                label="土壤湿度阈值"
                type="number"
                value={irrigationConfig.soilMoistureThreshold}
                onChange={(v) =>
                  setIrrigationConfig({
                    ...irrigationConfig,
                    soilMoistureThreshold: Number(v),
                  })
                }
                suffix="%"
                min={0}
                max={100}
              />
              <ConfigInput
                label="单次最长灌溉时长"
                type="number"
                value={irrigationConfig.maxIrrigationDuration}
                onChange={(v) =>
                  setIrrigationConfig({
                    ...irrigationConfig,
                    maxIrrigationDuration: Number(v),
                  })
                }
                suffix="分钟"
                min={0}
              />
            </div>

            <div className="mt-5 p-4 rounded-lg bg-green-500/5 border border-green-500/10">
              <div className="text-xs text-slate-400 mb-2">当前策略预览</div>
              <div className="text-sm text-slate-300 leading-relaxed">
                当土壤湿度低于
                <span className="text-green-400 font-medium mx-1">
                  {irrigationConfig.soilMoistureThreshold}%
                </span>
                时，系统将在
                <span className="text-sky-400 font-medium mx-1">
                  {irrigationConfig.morningStartTime}
                </span>
                或
                <span className="text-sky-400 font-medium mx-1">
                  {irrigationConfig.eveningStartTime}
                </span>
                时段内自动启动灌溉，单次灌溉不超过
                <span className="text-yellow-400 font-medium mx-1">
                  {irrigationConfig.maxIrrigationDuration}分钟
                </span>
                。
              </div>
            </div>
          </SectionCard>

          <SectionCard
            icon={AlertTriangle}
            title="预警阈值配置"
            subtitle="设置系统自动预警的触发条件"
          >
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm text-slate-400">配额使用率预警</label>
                  <span className="text-sm text-orange-400 font-medium">
                    {warningConfig.quotaUsageRate}%
                  </span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={100}
                  value={warningConfig.quotaUsageRate}
                  onChange={(e) =>
                    setWarningConfig({
                      ...warningConfig,
                      quotaUsageRate: Number(e.target.value),
                    })
                  }
                  className="w-full h-2 bg-slate-700 rounded-full appearance-none cursor-pointer accent-orange-500"
                />
                <div className="flex justify-between text-xs text-slate-500 mt-1">
                  <span>50%</span>
                  <span>100%</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm text-slate-400">流量异常偏差</label>
                  <span className="text-sm text-yellow-400 font-medium">
                    ±{warningConfig.flowAbnormalDeviation}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={warningConfig.flowAbnormalDeviation}
                  onChange={(e) =>
                    setWarningConfig({
                      ...warningConfig,
                      flowAbnormalDeviation: Number(e.target.value),
                    })
                  }
                  className="w-full h-2 bg-slate-700 rounded-full appearance-none cursor-pointer accent-yellow-500"
                />
                <div className="flex justify-between text-xs text-slate-500 mt-1">
                  <span>10%</span>
                  <span>100%</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm text-slate-400">工单升级超时</label>
                  <span className="text-sm text-red-400 font-medium">
                    {warningConfig.workOrderEscalationHours} 小时
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={72}
                  value={warningConfig.workOrderEscalationHours}
                  onChange={(e) =>
                    setWarningConfig({
                      ...warningConfig,
                      workOrderEscalationHours: Number(e.target.value),
                    })
                  }
                  className="w-full h-2 bg-slate-700 rounded-full appearance-none cursor-pointer accent-red-500"
                />
                <div className="flex justify-between text-xs text-slate-500 mt-1">
                  <span>1小时</span>
                  <span>72小时</span>
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            icon={Cloud}
            title="天气预报接入"
            subtitle="配置第三方天气服务，优化灌溉计划"
          >
            <div className="space-y-4">
              <ConfigInput
                label="城市名称"
                type="text"
                value={weatherConfig.city}
                onChange={(v) => setWeatherConfig({ ...weatherConfig, city: String(v) })}
                placeholder="请输入城市名称"
              />
              <ConfigInput
                label="API Key"
                type="text"
                value={weatherConfig.apiKey}
                onChange={(v) => setWeatherConfig({ ...weatherConfig, apiKey: String(v) })}
                placeholder="请输入天气服务API Key"
              />
              <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700/50">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-cyan-500/15 flex items-center justify-center text-cyan-400 flex-shrink-0">
                    <Cloud className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm text-white font-medium mb-1">天气预报接入说明</div>
                    <div className="text-xs text-slate-400 leading-relaxed">
                      系统将根据天气预报数据（降雨、温度、湿度等）自动调整灌溉计划，
                      在雨天减少或取消灌溉，高温天气增加灌溉量，实现更加精准的智能灌溉。
                      请填写正确的城市名称和有效的 API Key 以启用此功能。
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/5 border border-green-500/10">
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                <span className="text-xs text-slate-400">
                  当前状态：
                  <span className={weatherConfig.apiKey ? 'text-green-400 ml-1' : 'text-yellow-400 ml-1'}>
                    {weatherConfig.apiKey ? '已配置' : '未配置（使用模拟数据）'}
                  </span>
                </span>
              </div>
            </div>
          </SectionCard>
        </div>

        <div className="flex justify-end pt-2">
          <button
            onClick={handleSaveAll}
            className={cn(
              'flex items-center gap-2 rounded-lg px-6 py-2.5 text-sm font-medium transition-all shadow-lg',
              saveSuccess
                ? 'bg-green-600 text-white shadow-green-500/30'
                : 'bg-green-500 hover:bg-green-600 text-white shadow-green-500/20'
            )}
          >
            {saveSuccess ? (
              <>
                <Check className="w-4 h-4" />
                所有设置已保存
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                保存所有设置
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
