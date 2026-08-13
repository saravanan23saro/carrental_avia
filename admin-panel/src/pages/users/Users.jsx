import { useState, useEffect, useMemo, useCallback, memo } from 'react';
import DataTable from '../../components/tables/DataTable';
import ConfirmDialog from '../../components/modals/ConfirmDialog';
import Modal from '../../components/modals/Modal';
import WhatsAppSuccessModal from '../../components/modals/WhatsAppSuccessModal';
import UserDetailsDrawer from '../../components/drawers/UserDetailsDrawer';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import FilterDropdown from '../../components/common/FilterDropdown';
import SearchInput from '../../components/common/SearchInput';
import ErrorState from '../../components/common/ErrorState';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import userService from '../../services/userService';
import { useDebounce } from '../../hooks/useDebounce';
import { formatINR, formatDate, formatVisualId } from '../../utils/formatters';
import {
  Users as UsersIcon, UserCheck, UserX, UserPlus,
  Eye, Ban, Check, Edit2, Trash2, Plus
} from 'lucide-react';

const statusOptions = [
  { value: '', label: 'All Status' },
  { value: 'active', label: 'Active' },
  { value: 'blocked', label: 'Blocked' },
  { value: 'pending', label: 'Pending' },
];

const dateOptions = [
  { value: '', label: 'All Time' },
  { value: '7days', label: 'Last 7 Days' },
  { value: '30days', label: 'Last 30 Days' },
];

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Drawer and Dialog States
  const [showDrawer, setShowDrawer] = useState(false);
  const [selectedDrawerUserId, setSelectedDrawerUserId] = useState(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [actionType, setActionType] = useState('');
  const [showFormModal, setShowFormModal] = useState(false);
  const [formMode, setFormMode] = useState('add'); // 'add' | 'edit'
  const [toastMessage, setToastMessage] = useState('');
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [whatsAppData, setWhatsAppData] = useState({ name: '', phone: '', accountType: 'user', action: 'block', reason: '' });

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    city: '',
    status: 'active'
  });

  // Filter States
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  const [dateFilter, setDateFilter] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const fetchUsers = useCallback(async (signal) => {
    try {
      setLoading(true);
      const response = await userService.getAllUsers({ signal, forceRefresh: true });
      setUsers(response.data || response || []);
      setError('');
    } catch {
      setError('Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchUsers(controller.signal);
    return () => controller.abort();
  }, [fetchUsers]);

  // Drawer handlers
  const handleViewUser = useCallback((user) => {
    setSelectedDrawerUserId(user.id);
    setShowDrawer(true);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setShowDrawer(false);
    setSelectedDrawerUserId(null);
  }, []);

  // Modal handlers
  const handleOpenAddModal = useCallback(() => {
    setFormMode('add');
    setFormData({
      name: '',
      phone: '',
      email: '',
      city: '',
      status: 'active'
    });
    setShowFormModal(true);
  }, []);

  const handleOpenEditModal = useCallback((user) => {
    setFormMode('edit');
    setSelectedUser(user);
    setFormData({
      name: user.name || '',
      phone: user.phone || '',
      email: user.email || '',
      city: user.city || '',
      status: user.status || 'active'
    });
    setShowFormModal(true);
  }, []);

  const handleFormSubmit = useCallback(async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.phone) return;

    if (formMode === 'add') {
      const res = await userService.createUser(formData);
      if (res.data) {
        const newUser = {
          ...res.data,
          accountType: 'customer',
          status: res.data.status || 'active',
          bookingCount: res.data.bookingCount || 0,
          totalSpent: res.data.totalSpent || 0,
          created_at: res.data.created_at || res.data.registrationDate,
        };
        setUsers(prev => [newUser, ...prev]);
        showToast('User created successfully');
      }
    } else if (formMode === 'edit' && selectedUser) {
      await userService.updateUser(selectedUser.id, formData);
      setUsers(prev => prev.map(u => u.id === selectedUser.id ? { ...u, ...formData } : u));
      showToast('User updated successfully');
    }
    setShowFormModal(false);
    setSelectedUser(null);
  }, [formData, formMode, selectedUser]);

  const [actionLoading, setActionLoading] = useState(false);

  const handleDeleteUser = useCallback((user) => {
    setSelectedUser(user);
    setActionType('delete');
    setShowConfirmDialog(true);
  }, []);

  const handleBlockUser = useCallback((user) => {
    setSelectedUser(user);
    setActionType('block');
    setShowConfirmDialog(true);
  }, []);

  const handleUnblockUser = useCallback((user) => {
    setSelectedUser(user);
    setActionType('unblock');
    setShowConfirmDialog(true);
  }, []);

  const handleToggleBlockFromDrawer = useCallback((user) => {
    if (!user) return;
    if (user.status === 'active') {
      handleBlockUser(user);
    } else {
      handleUnblockUser(user);
    }
  }, [handleBlockUser, handleUnblockUser]);

  const handleConfirmAction = useCallback(async (reason = '') => {
    if (!selectedUser) return;
    const targetId = selectedUser.id;
    const targetName = selectedUser.name || 'User';
    const targetPhone = selectedUser.phone || selectedUser.phone_number || '';
    const targetAction = actionType;

    setActionLoading(true);

    try {
      if (targetAction === 'delete') {
        const res = await userService.deleteUser(targetId, reason);
        setUsers(prev => prev.filter(u => u.id !== targetId));
        showToast(res.message || 'User deleted successfully');
        if (selectedDrawerUserId === targetId) {
          handleCloseDrawer();
        }
        setWhatsAppData({
          name: targetName,
          phone: targetPhone,
          accountType: 'user',
          action: 'delete',
          reason
        });
        setShowWhatsAppModal(true);
      } else if (targetAction === 'block') {
        const res = await userService.blockUser(targetId, reason);
        setUsers(prev => prev.map(u => u.id === targetId ? { ...u, status: 'blocked' } : u));
        showToast(res.message || 'User blocked successfully');
        setWhatsAppData({
          name: targetName,
          phone: targetPhone,
          accountType: 'user',
          action: 'block',
          reason
        });
        setShowWhatsAppModal(true);
      } else if (targetAction === 'unblock') {
        const res = await userService.unblockUser(targetId);
        setUsers(prev => prev.map(u => u.id === targetId ? { ...u, status: 'active' } : u));
        showToast(res.message || 'User account activated');
        setWhatsAppData({
          name: targetName,
          phone: targetPhone,
          accountType: 'user',
          action: 'unblock',
          reason: ''
        });
        setShowWhatsAppModal(true);
      }
      setShowConfirmDialog(false);
      setSelectedUser(null);
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message || 'Action failed';
      showToast(errMsg);
    } finally {
      setActionLoading(false);
    }
  }, [selectedUser, actionType, selectedDrawerUserId, handleCloseDrawer]);

  const clearAllFilters = useCallback(() => {
    setSearchTerm('');
    setStatusFilter('');
    setDateFilter('');
  }, []);

  const filteredUsers = useMemo(() => {
    const q = debouncedSearch.toLowerCase();
    return users.filter(user => {
      const matchesStatus = !statusFilter || user.status === statusFilter;
      if (!matchesStatus) return false;
      if (q) {
        const name = (user.name || '').toLowerCase();
        const email = (user.email || '').toLowerCase();
        const phone = (user.phone || '');
        const city = (user.city || '').toLowerCase();
        if (!name.includes(q) && !email.includes(q) && !phone.includes(q) && !city.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [users, statusFilter, debouncedSearch]);

  const stats = useMemo(() => {
    let total = users.length;
    let active = 0;
    let blocked = 0;
    let pending = 0;

    for (let i = 0; i < total; i++) {
      const st = users[i].status;
      if (st === 'active') active++;
      else if (st === 'blocked') blocked++;
      else if (st === 'pending') pending++;
    }

    return { total, active, blocked, pending };
  }, [users]);

  const columns = useMemo(() => [
    {
      header: 'Account',
      render: (user) => (
        <div className="flex items-center space-x-3 cursor-pointer" onClick={() => handleViewUser(user)}>
          <div className="h-10 w-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-sm shrink-0 ring-1 ring-blue-200">
            {user.name?.charAt(0) || 'U'}
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900 hover:text-blue-600 transition-colors">{user.name}</p>
            <p className="text-xs text-slate-500 font-mono">ID: {formatVisualId(user, user.accountType === 'host' ? 'car-owner' : 'renter')} {user.city ? `· ${user.city}` : ''}</p>
          </div>
        </div>
      )
    },
    {
      header: 'Type',
      render: (user) => (
        <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${user.accountType === 'host' ? 'bg-violet-50 text-violet-700 ring-1 ring-violet-200' : 'bg-sky-50 text-sky-700 ring-1 ring-sky-200'}`}>
          {user.accountType === 'host' ? 'Car Owner' : 'Renter'}
        </span>
      )
    },
    { header: 'Email', accessor: 'email', render: (u) => u.email || '—' },
    { header: 'Phone', accessor: 'phone', render: (u) => u.phone || '—' },
    { header: 'Registered On', render: (u) => formatDate(u.created_at || u.registrationDate) },
    {
      header: 'Bookings',
      render: (user) => (
        <span className="font-semibold text-slate-900">
          {user.bookingCount || user.bookingsCount || 0}
        </span>
      )
    },
    {
      header: 'Total Spent',
      render: (user) => (
        <span className="font-semibold text-slate-900">
          {formatINR(user.totalSpent || 0)}
        </span>
      )
    },
    {
      header: 'Status',
      render: (user) => <StatusBadge status={user.status} />
    },
    {
      header: 'Actions',
      render: (user) => (
        <div className="flex items-center space-x-1.5" onClick={(e) => e.stopPropagation()}>
          <Button variant="ghost" size="sm" onClick={() => handleViewUser(user)} title="View User Details">
            <Eye className="h-4 w-4 text-slate-600 hover:text-blue-600" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => handleOpenEditModal(user)} title="Edit User">
            <Edit2 className="h-4 w-4 text-slate-600 hover:text-amber-600" />
          </Button>
          {user.status === 'active' ? (
            <Button variant="ghost" size="sm" onClick={() => handleBlockUser(user)} title="Block User">
              <Ban className="h-4 w-4 text-rose-500 hover:text-rose-700" />
            </Button>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => handleUnblockUser(user)} title="Unblock User">
              <Check className="h-4 w-4 text-emerald-500 hover:text-emerald-700" />
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => handleDeleteUser(user)} title="Delete User">
            <Trash2 className="h-4 w-4 text-slate-400 hover:text-rose-600" />
          </Button>
        </div>
      )
    }
  ], [handleViewUser, handleOpenEditModal, handleBlockUser, handleUnblockUser, handleDeleteUser]);

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center space-x-2 border border-slate-800 text-sm animate-fade-in">
          <Check className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display text-slate-900 tracking-tight">Users Management</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Manage all registered customers, drivers, and platform users with detailed trip profiles.
          </p>
        </div>
        <Button variant="primary" onClick={handleOpenAddModal} className="shrink-0 shadow-sm">
          <Plus className="h-4 w-4 mr-2" />
          Add New User
        </Button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Users"
          value={stats.total}
          icon={UsersIcon}
          change="+12%"
          trend="up"
          color="blue"
        />
        <StatCard
          title="Active Accounts"
          value={stats.active}
          icon={UserCheck}
          change="+8%"
          trend="up"
          color="emerald"
        />
        <StatCard
          title="Blocked Users"
          value={stats.blocked}
          icon={UserX}
          change="0%"
          trend="neutral"
          color="rose"
        />
        <StatCard
          title="Pending Verification"
          value={stats.pending}
          icon={UserPlus}
          change="-3%"
          trend="down"
          color="amber"
        />
      </div>

      {/* Table & Filters Card */}
      <div className="bg-white rounded-2xl ring-1 ring-slate-200 shadow-xs overflow-hidden">
        {/* Filters Header */}
        <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50/50">
          <div className="flex-1 max-w-md">
            <SearchInput
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Search by name, phone, email, or city..."
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <FilterDropdown
              label="Status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={statusOptions}
            />
            <FilterDropdown
              label="Date"
              value={dateFilter}
              onChange={setDateFilter}
              options={dateOptions}
            />
            {(searchTerm || statusFilter || dateFilter) && (
              <Button variant="ghost" size="sm" onClick={clearAllFilters} className="text-slate-500 hover:text-slate-900">
                Clear Filters
              </Button>
            )}
          </div>
        </div>

        {/* Content Area */}
        {loading ? (
          <div className="p-6">
            <LoadingSkeleton type="table" />
          </div>
        ) : error ? (
          <div className="p-6">
            <ErrorState message={error} onRetry={() => fetchUsers()} />
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-12 text-center">
            <EmptyState
              title="No users found"
              description={searchTerm || statusFilter ? "No users matching the selected search and filter criteria." : "No registered users in the database yet."}
              action={
                (searchTerm || statusFilter) ? (
                  <Button variant="secondary" size="sm" onClick={clearAllFilters}>
                    Clear Filters
                  </Button>
                ) : (
                  <Button variant="primary" size="sm" onClick={handleOpenAddModal}>
                    <Plus className="h-4 w-4 mr-1.5" />
                    Create First User
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={filteredUsers}
            pagination={true}
            pageSize={10}
            onRowClick={handleViewUser}
          />
        )}
      </div>

      {/* Right-Side User Details Drawer */}
      <UserDetailsDrawer
        isOpen={showDrawer}
        onClose={handleCloseDrawer}
        userId={selectedDrawerUserId}
        onEditUser={(u) => {
          handleCloseDrawer();
          handleOpenEditModal(u);
        }}
        onToggleBlockUser={handleToggleBlockFromDrawer}
      />

      {/* Add / Edit User Modal */}
      <Modal
        isOpen={showFormModal}
        onClose={() => { setShowFormModal(false); setSelectedUser(null); }}
        title={formMode === 'add' ? 'Add New User' : 'Edit User Profile'}
        size="lg"
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div className="space-y-4">
            <Input
              label="Full Name"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="e.g. Aarav Sharma"
              required
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Phone Number"
                value={formData.phone}
                onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                placeholder="+91 98765 43210"
                required
              />
              <Input
                label="Email Address"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                placeholder="user@carrental.in"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="City"
                value={formData.city}
                onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
                placeholder="e.g. Mumbai"
              />
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">
                  Account Status
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
                >
                  <option value="active">Active</option>
                  <option value="pending">Pending</option>
                  <option value="blocked">Blocked</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <Button variant="secondary" type="button" onClick={() => setShowFormModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              {formMode === 'add' ? 'Create User' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirm Dialog for Block, Unblock, Delete */}
      <ConfirmDialog
        isOpen={showConfirmDialog}
        onClose={() => { if (!actionLoading) { setShowConfirmDialog(false); setSelectedUser(null); } }}
        onConfirm={handleConfirmAction}
        title={actionType === 'delete' ? 'Delete User' : (actionType === 'block' ? 'Block User' : 'Activate User')}
        message={actionType === 'delete' ? 'This action cannot be easily reversed.' : (actionType === 'block' ? 'Are you sure you want to block this user?' : `Activate account for ${selectedUser?.name || 'this user'}?`)}
        actionName={actionType === 'delete' ? 'Delete User' : (actionType === 'block' ? 'Block User' : 'Activate User')}
        entityLabel="User"
        entityName={selectedUser?.name}
        entityPhone={selectedUser?.phone || selectedUser?.phone_number}
        showReasonField={actionType === 'block' || actionType === 'delete'}
        requireReason={actionType === 'block' || actionType === 'delete'}
        reasonPlaceholder={actionType === 'block' ? 'Enter the reason for blocking this user...' : 'Enter the reason for deleting this user...'}
        reasonLabel={actionType === 'block' ? 'Reason for blocking' : 'Reason for deletion'}
        isLoading={actionLoading}
        loadingText={actionType === 'block' ? 'Blocking...' : (actionType === 'delete' ? 'Deleting...' : 'Activating...')}
        variant={actionType === 'block' || actionType === 'delete' ? 'danger' : 'primary'}
      />

      {/* WhatsApp Success Notification & Direct Redirect Modal */}
      <WhatsAppSuccessModal
        isOpen={showWhatsAppModal}
        onClose={() => setShowWhatsAppModal(false)}
        data={whatsAppData}
      />
    </div>
  );
};

export default memo(Users);
