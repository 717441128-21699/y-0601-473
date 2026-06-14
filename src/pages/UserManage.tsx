import { useEffect, useState, useMemo } from 'react';
import {
  Search,
  Edit,
  Ban,
  KeyRound,
  ChevronDown,
  UserPlus,
  RefreshCw,
} from 'lucide-react';
import { useAppStore } from '@/store/app';
import { useAuthStore } from '@/store/auth';
import { cn } from '@/lib/utils';
import Modal from '@/components/ui/Modal';
import StatusBadge from '@/components/ui/StatusBadge';
import type { UserRole, PublicUser as User } from '../../shared/types';

const roleLabels: Record<UserRole, string> = {
  owner: '农场主',
  technician: '技术员',
  repairman: '维修工',
  farmer: '农户',
};

const roleColors: Record<UserRole, string> = {
  owner: 'bg-purple-500/15 text-purple-400 border-purple-500/20',
  technician: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/20',
  repairman: 'bg-orange-500/15 text-orange-400 border-orange-500/20',
  farmer: 'bg-green-500/15 text-green-400 border-green-500/20',
};

interface UserFormData {
  id?: number;
  username: string;
  name: string;
  password: string;
  role: UserRole;
  phone: string;
  status: 'active' | 'disabled';
  fieldIds: number[];
}

const emptyForm: UserFormData = {
  username: '',
  name: '',
  password: '',
  role: 'farmer',
  phone: '',
  status: 'active',
  fieldIds: [],
};

export default function UserManage() {
  const { user: currentUser } = useAuthStore();
  const canManage = currentUser?.role === 'owner' || currentUser?.role === 'technician';

  const {
    users,
    fields,
    fetchUsers,
    fetchFields,
    addUser,
    editUser,
  } = useAppStore();

  const [searchKeyword, setSearchKeyword] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [refreshing, setRefreshing] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserFormData | null>(null);
  const [formData, setFormData] = useState<UserFormData>(emptyForm);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const fetchAllData = async () => {
    setRefreshing(true);
    try {
      await Promise.all([fetchUsers(), fetchFields()]);
    } catch {
      // ignore
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (searchKeyword) {
        const kw = searchKeyword.toLowerCase();
        if (
          !u.username.toLowerCase().includes(kw) &&
          !u.name.toLowerCase().includes(kw) &&
          (u.phone && !u.phone.includes(kw))
        ) {
          return false;
        }
      }
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      return true;
    });
  }, [users, searchKeyword, roleFilter, statusFilter]);

  const getFieldNames = (fieldIds?: number[]) => {
    if (!fieldIds || fieldIds.length === 0) return '-';
    return fieldIds
      .map((id) => fields.find((f) => f.id === id)?.name)
      .filter(Boolean)
      .join('、');
  };

  const openAddModal = () => {
    setEditingUser(null);
    setFormData(emptyForm);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (user: User) => {
    setEditingUser({
      id: user.id,
      username: user.username,
      name: user.name,
      password: '',
      role: user.role,
      phone: user.phone || '',
      status: user.status,
      fieldIds: user.fieldIds || [],
    });
    setFormData({
      id: user.id,
      username: user.username,
      name: user.name,
      password: '',
      role: user.role,
      phone: user.phone || '',
      status: user.status,
      fieldIds: user.fieldIds || [],
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.username.trim()) errors.username = '请输入用户名';
    if (!formData.name.trim()) errors.name = '请输入姓名';
    if (!editingUser && !formData.password.trim()) errors.password = '请输入密码';
    if (editingUser && formData.password && formData.password.length < 6) {
      errors.password = '密码至少6位';
    }
    if (!editingUser && formData.password.length < 6 && formData.password) {
      errors.password = '密码至少6位';
    }
    if (!formData.role) errors.role = '请选择角色';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    try {
      if (editingUser) {
        const updateData: Partial<User> & { password?: string } = {
          username: formData.username,
          name: formData.name,
          role: formData.role,
          phone: formData.phone,
          status: formData.status,
          fieldIds: formData.role === 'farmer' ? formData.fieldIds : [],
        };
        if (formData.password) {
          updateData.password = formData.password;
        }
        await editUser(editingUser.id!, updateData);
      } else {
        await addUser({
          username: formData.username,
          name: formData.name,
          password: formData.password,
          role: formData.role,
          phone: formData.phone,
          status: formData.status,
          fieldIds: formData.role === 'farmer' ? formData.fieldIds : [],
        });
      }
      setModalOpen(false);
      await fetchUsers();
    } catch {
      // ignore
    }
  };

  const handleToggleStatus = async (user: User) => {
    try {
      await editUser(user.id, {
        status: user.status === 'active' ? 'disabled' : 'active',
      });
      await fetchUsers();
    } catch {
      // ignore
    }
  };

  const handleResetPassword = async (user: User) => {
    const newPassword = '123456';
    try {
      await editUser(user.id, { password: newPassword });
      alert(`用户 ${user.name} 的密码已重置为: ${newPassword}`);
    } catch {
      // ignore
    }
  };

  const handleFieldToggle = (fieldId: number) => {
    setFormData((prev) => ({
      ...prev,
      fieldIds: prev.fieldIds.includes(fieldId)
        ? prev.fieldIds.filter((id) => id !== fieldId)
        : [...prev.fieldIds, fieldId],
    }));
  };

  if (!canManage) {
    return (
      <div className="min-h-screen bg-dark-900 text-white grid-bg p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🔒</div>
          <h2 className="text-xl font-semibold mb-2">无访问权限</h2>
          <p className="text-slate-400">您没有权限访问用户管理页面</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-900 text-white grid-bg p-6">
      <div className="max-w-[1600px] mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-glow">用户管理</h1>
            <p className="text-slate-400 text-sm mt-1">管理系统用户账号、权限分配与状态控制</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchAllData}
              disabled={refreshing}
              className="flex items-center gap-2 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-slate-300 rounded-lg px-4 py-2 text-sm transition-colors disabled:opacity-50"
            >
              <RefreshCw className={cn('w-4 h-4', refreshing && 'animate-spin')} />
              刷新
            </button>
            <button
              onClick={openAddModal}
              className="flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white rounded-lg px-4 py-2 text-sm font-medium transition-colors shadow-lg shadow-green-500/20"
            >
              <UserPlus className="w-4 h-4" />
              新增用户
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-green-500/15 bg-slate-800/30 backdrop-blur-sm p-4 border-glow">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="搜索用户名、姓名、电话..."
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              className="w-full bg-slate-800/80 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-green-500/50"
            />
          </div>

          <div className="relative">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="appearance-none bg-slate-800/80 border border-slate-700 rounded-lg pl-3 pr-8 py-2 text-sm text-white focus:outline-none focus:border-green-500/50 cursor-pointer"
            >
              <option value="all">全部角色</option>
              {Object.entries(roleLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="appearance-none bg-slate-800/80 border border-slate-700 rounded-lg pl-3 pr-8 py-2 text-sm text-white focus:outline-none focus:border-green-500/50 cursor-pointer"
            >
              <option value="all">全部状态</option>
              <option value="active">正常</option>
              <option value="disabled">禁用</option>
            </select>
            <ChevronDown className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>

        <div className="rounded-xl border border-green-500/15 bg-slate-800/30 backdrop-blur-sm p-5 border-glow">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-slate-400 text-xs border-b border-slate-700/50">
                  <th className="text-left font-normal py-3 px-4">用户名</th>
                  <th className="text-left font-normal py-3 px-4">姓名</th>
                  <th className="text-left font-normal py-3 px-4">角色</th>
                  <th className="text-left font-normal py-3 px-4">电话</th>
                  <th className="text-left font-normal py-3 px-4">状态</th>
                  <th className="text-left font-normal py-3 px-4">负责田块</th>
                  <th className="text-right font-normal py-3 px-4">操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr
                    key={user.id}
                    className="border-b border-slate-800/50 hover:bg-slate-700/20 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-500/30 to-green-600/30 flex items-center justify-center text-green-400 text-sm font-medium">
                          {user.name.charAt(0)}
                        </div>
                        <span className="text-white font-medium">{user.username}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-white">{user.name}</td>
                    <td className="py-3 px-4">
                      <span
                        className={cn(
                          'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
                          roleColors[user.role]
                        )}
                      >
                        {roleLabels[user.role]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-300">{user.phone || '-'}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={user.status === 'active' ? 'online' : 'offline'} />
                    </td>
                    <td className="py-3 px-4 text-slate-300 max-w-[200px] truncate">
                      {user.role === 'farmer' ? getFieldNames(user.fieldIds) : '-'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditModal(user)}
                          className="flex items-center gap-1 text-sky-400 hover:text-sky-300 text-xs px-2 py-1 rounded hover:bg-sky-500/10 transition-colors"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          编辑
                        </button>
                        <button
                          onClick={() => handleToggleStatus(user)}
                          className={cn(
                            'flex items-center gap-1 text-xs px-2 py-1 rounded transition-colors',
                            user.status === 'active'
                              ? 'text-orange-400 hover:text-orange-300 hover:bg-orange-500/10'
                              : 'text-green-400 hover:text-green-300 hover:bg-green-500/10'
                          )}
                        >
                          <Ban className="w-3.5 h-3.5" />
                          {user.status === 'active' ? '禁用' : '启用'}
                        </button>
                        <button
                          onClick={() => handleResetPassword(user)}
                          className="flex items-center gap-1 text-purple-400 hover:text-purple-300 text-xs px-2 py-1 rounded hover:bg-purple-500/10 transition-colors"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          重置密码
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-slate-500">
                      暂无匹配的用户
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editingUser ? '编辑用户' : '新增用户'}
          size="md"
          footer={
            <>
              <button
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-sm text-slate-400 hover:text-white rounded-lg hover:bg-slate-700/50 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleSubmit}
                className="px-4 py-2 text-sm bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors"
              >
                {editingUser ? '保存' : '创建'}
              </button>
            </>
          }
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1.5">用户名</label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className={cn(
                    'w-full bg-slate-800/80 border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500/50',
                    formErrors.username ? 'border-red-500/50' : 'border-slate-700'
                  )}
                  placeholder="请输入用户名"
                />
                {formErrors.username && (
                  <p className="text-xs text-red-400 mt-1">{formErrors.username}</p>
                )}
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1.5">姓名</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className={cn(
                    'w-full bg-slate-800/80 border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500/50',
                    formErrors.name ? 'border-red-500/50' : 'border-slate-700'
                  )}
                  placeholder="请输入姓名"
                />
                {formErrors.name && (
                  <p className="text-xs text-red-400 mt-1">{formErrors.name}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1.5">
                  密码 {editingUser && <span className="text-xs text-slate-500">(留空不修改)</span>}
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className={cn(
                    'w-full bg-slate-800/80 border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500/50',
                    formErrors.password ? 'border-red-500/50' : 'border-slate-700'
                  )}
                  placeholder={editingUser ? '留空不修改' : '至少6位'}
                />
                {formErrors.password && (
                  <p className="text-xs text-red-400 mt-1">{formErrors.password}</p>
                )}
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1.5">电话</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500/50"
                  placeholder="请输入电话号码"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1.5">角色</label>
                <select
                  value={formData.role}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      role: e.target.value as UserRole,
                      fieldIds: e.target.value === 'farmer' ? formData.fieldIds : [],
                    })
                  }
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500/50 cursor-pointer"
                >
                  {Object.entries(roleLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1.5">状态</label>
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value as 'active' | 'disabled' })
                  }
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500/50 cursor-pointer"
                >
                  <option value="active">正常</option>
                  <option value="disabled">禁用</option>
                </select>
              </div>
            </div>

            {formData.role === 'farmer' && (
              <div>
                <label className="block text-sm text-slate-400 mb-2">关联田块</label>
                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto scrollbar-thin p-1">
                  {fields.map((field) => (
                    <label
                      key={field.id}
                      className={cn(
                        'flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-colors',
                        formData.fieldIds.includes(field.id)
                          ? 'bg-green-500/10 border-green-500/30 text-green-400'
                          : 'bg-slate-800/50 border-slate-700 text-slate-300 hover:border-slate-600'
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={formData.fieldIds.includes(field.id)}
                        onChange={() => handleFieldToggle(field.id)}
                        className="rounded border-slate-600 bg-slate-700 text-green-500 focus:ring-green-500"
                      />
                      <span className="text-sm">{field.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Modal>
      </div>
    </div>
  );
}
