import { useState, useEffect, useMemo, useCallback, memo } from 'react';
import DataTable from '../../components/tables/DataTable';
import ConfirmDialog from '../../components/modals/ConfirmDialog';
import Modal from '../../components/modals/Modal';
import WhatsAppSuccessModal from '../../components/modals/WhatsAppSuccessModal';
import HostDetailsDrawer from '../../components/drawers/HostDetailsDrawer';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import FilterDropdown from '../../components/common/FilterDropdown';
import SearchInput from '../../components/common/SearchInput';
import ErrorState from '../../components/common/ErrorState';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import hostService from '../../services/hostService';
import userService from '../../services/userService';
import { useDebounce } from '../../hooks/useDebounce';
import { formatINR, formatDate, formatVisualId } from '../../utils/formatters';
import {
  Users as UsersIcon, UserCheck, UserX, Car,
  Eye, Edit2, Ban, Check, Trash2, Calendar, Mail, Phone, Plus
} from 'lucide-react';

const statusOptions = [
  { value: '', label: 'All Status' },
  { value: 'active', label: 'Active' },
  { value: 'blocked', label: 'Suspended' },
  { value: 'pending', label: 'Pending' },
];

const dateOptions = [
  { value: '', label: 'All Time' },
  { value: '7days', label: 'Last 7 Days' },
  { value: '30days', label: 'Last 30 Days' },
];

const Hosts = () => {
  const [hosts, setHosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Drawer and Dialog States
  const [showDrawer, setShowDrawer] = useState(false);
  const [selectedDrawerHostId, setSelectedDrawerHostId] = useState(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [selectedHost, setSelectedHost] = useState(null);
  const [actionType, setActionType] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [whatsAppData, setWhatsAppData] = useState({ name: '', phone: '', accountType: 'host', action: 'block', reason: '' });

  // Add Host Form State
  const [addFormData, setAddFormData] = useState({
    name: '',
    phone: '',
    email: '',
    city: '',
    status: 'active'
  });

  // Edit Form State
  const [editFormData, setEditFormData] = useState({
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

  const fetchHosts = useCallback(async (signal) => {
    try {
      setLoading(true);
      const response = await hostService.getAllHosts({ signal, forceRefresh: true });
      setHosts(response.data || []);
      setError('');
    } catch {
      setError('Failed to load hosts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchHosts(controller.signal);
    return () => controller.abort();
  }, [fetchHosts]);

  // Drawer Handlers
  const handleViewHost = useCallback((host) => {
    setSelectedDrawerHostId(host.id);
    setShowDrawer(true);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setShowDrawer(false);
    setSelectedDrawerHostId(null);
  }, []);

  // Modal Handlers
  const handleOpenAddModal = useCallback(() => {
    setAddFormData({
      name: '',
      phone: '',
      email: '',
      city: '',
      status: 'active'
    });
    setShowAddModal(true);
  }, []);

  const handleAddSubmit = useCallback(async (e) => {
    e.preventDefault();
    if (!addFormData.name || !addFormData.phone) return;

    try {
      const res = await hostService.createHost(addFormData);
      if (res.data) {
        const newHost = {
          ...res.data,
          accountType: 'host',
          listedCars: 0,
          bookingCount: 0,
          totalSpent: 0,
          created_at: res.data.created_at || new Date().toISOString()
        };
        setHosts(prev => [newHost, ...prev]);
        showToast('Host registered successfully');
      }
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message || 'Failed to create host';
      showToast(errMsg);
    }
    setShowAddModal(false);
  }, [addFormData]);

  const handleOpenEditModal = useCallback((host) => {
    setSelectedHost(host);
    setEditFormData({
      name: host.name || '',
      phone: host.phone || '',
      city: host.city || '',
      status: host.status || 'active'
    });
    setShowEditModal(true);
  }, []);

  const handleEditSubmit = useCallback(async (e) => {
    e.preventDefault();
    if (!selectedHost || !editFormData.name) return;

    try {
      await userService.updateUser(selectedHost.id, editFormData);
      showToast('Host details updated successfully');
      fetchHosts();
    } catch (err) {
      showToast(err.message || 'Failed to update host');
    }
    setShowEditModal(false);
    setSelectedHost(null);
  }, [selectedHost, editFormData, fetchHosts]);

  const [actionLoading, setActionLoading] = useState(false);

  const handleAction = useCallback(async (reason = '') => {
    if (!selectedHost) return;
    const targetId = selectedHost.id;
    const targetName = selectedHost.name || 'Host';
    const targetPhone = selectedHost.phone || selectedHost.phone_number || '';
    const targetAction = actionType;
    setActionLoading(true);

    try {
      if (targetAction === 'block') {
        const res = await userService.blockUser(targetId, reason);
        showToast(res.message || 'Host account blocked successfully');
        setWhatsAppData({
          name: targetName,
          phone: targetPhone,
          accountType: 'host',
          action: 'block',
          reason
        });
        setShowWhatsAppModal(true);
      } else if (targetAction === 'delete') {
        const res = await userService.deleteUser(targetId, reason);
        showToast(res.message || 'Host account deleted successfully');
        if (selectedDrawerHostId === targetId) {
          handleCloseDrawer();
        }
        setWhatsAppData({
          name: targetName,
          phone: targetPhone,
          accountType: 'host',
          action: 'delete',
          reason
        });
        setShowWhatsAppModal(true);
      } else if (targetAction === 'activate') {
        const res = await userService.unblockUser(targetId);
        showToast(res.message || 'Host account activated successfully');
        setWhatsAppData({
          name: targetName,
          phone: targetPhone,
          accountType: 'host',
          action: 'activate',
          reason: ''
        });
        setShowWhatsAppModal(true);
      }
      setShowConfirmDialog(false);
      setSelectedHost(null);
      fetchHosts();
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message || 'Operation failed';
      showToast(errMsg);
    } finally {
      setActionLoading(false);
    }
  }, [selectedHost, actionType, selectedDrawerHostId, handleCloseDrawer, fetchHosts]);

  const handleToggleBlockFromDrawer = useCallback((host) => {
    if (!host) return;
    setSelectedHost(host);
    setActionType(host.status === 'active' ? 'block' : 'activate');
    setShowConfirmDialog(true);
  }, []);

  const clearAllFilters = useCallback(() => {
    setSearchTerm('');
    setStatusFilter('');
    setDateFilter('');
  }, []);

  const filteredHosts = useMemo(() => {
    const q = debouncedSearch.toLowerCase();
    return hosts.filter(host => {
      const matchesStatus = !statusFilter || host.status === statusFilter;
      if (!matchesStatus) return false;
      if (q) {
        const name = (host.name || '').toLowerCase();
        const phone = (host.phone || '');
        const email = (host.email || '').toLowerCase();
        const city = (host.city || '').toLowerCase();
        if (!name.includes(q) && !phone.includes(q) && !email.includes(q) && !city.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [hosts, statusFilter, debouncedSearch]);

  const stats = useMemo(() => {
    let total = hosts.length;
    let active = 0;
    let blocked = 0;
    let totalCars = 0;

    for (let i = 0; i < total; i++) {
      const st = hosts[i].status;
      if (st === 'active') active++;
      else if (st === 'blocked') blocked++;
      totalCars += Number(hosts[i].listedCars || 0);
    }

    return { total, active, blocked, totalCars };
  }, [hosts]);

  const columns = useMemo(() => [
    {
      header: 'Car Owner / Host',
      render: (host) => (
        <div className="flex items-center space-x-3 cursor-pointer" onClick={() => handleViewHost(host)}>
          <div className="h-10 w-10 rounded-full bg-violet-50 text-violet-700 flex items-center justify-center font-bold text-sm shrink-0 ring-1 ring-violet-200">
            {host.name?.charAt(0) || 'H'}
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900 hover:text-violet-600 transition-colors">{host.name}</p>
            <p className="text-xs text-slate-500 font-mono">ID: {formatVisualId(host, 'car-owner')} {host.city ? `· ${host.city}` : ''}</p>
          </div>
        </div>
      )
    },
    { header: 'Phone', accessor: 'phone', render: (h) => h.phone || '—' },
    { header: 'Location', accessor: 'city', render: (h) => h.city || 'India' },
    { header: 'Hosting Since', render: (h) => formatDate(h.created_at || h.registrationDate) },
    {
      header: 'Fleet Size',
      render: (host) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 ring-1 ring-violet-200">
          <Car className="h-3 w-3 mr-1" />
          {host.listedCars || 0} Cars
        </span>
      )
    },
    {
      header: 'Total Earnings',
      render: (host) => (
        <span className="font-bold text-emerald-700">
          {formatINR(host.totalSpent || (host.bookingCount ? host.bookingCount * 4500 : 0))}
        </span>
      )
    },
    {
      header: 'Status',
      render: (host) => <StatusBadge status={host.status} />
    },
    {
      header: 'Actions',
      render: (host) => (
        <div className="flex items-center space-x-1.5" onClick={(e) => e.stopPropagation()}>
          <Button variant="ghost" size="sm" onClick={() => handleViewHost(host)} title="View Host Performance">
            <Eye className="h-4 w-4 text-slate-600 hover:text-violet-600" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => handleOpenEditModal(host)} title="Edit Host">
            <Edit2 className="h-4 w-4 text-slate-600 hover:text-amber-600" />
          </Button>
          {host.status === 'active' ? (
            <Button variant="ghost" size="sm" onClick={() => { setSelectedHost(host); setActionType('block'); setShowConfirmDialog(true); }} title="Suspend Host">
              <Ban className="h-4 w-4 text-rose-500 hover:text-rose-700" />
            </Button>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => { setSelectedHost(host); setActionType('activate'); setShowConfirmDialog(true); }} title="Activate Host">
              <Check className="h-4 w-4 text-emerald-500 hover:text-emerald-700" />
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => { setSelectedHost(host); setActionType('delete'); setShowConfirmDialog(true); }} title="Delete Host">
            <Trash2 className="h-4 w-4 text-slate-400 hover:text-rose-600" />
          </Button>
        </div>
      )
    }
  ], [handleViewHost, handleOpenEditModal]);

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
          <h1 className="text-2xl font-bold font-display text-slate-900 tracking-tight">Hosts & Car Owners</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Manage verified vehicle hosts, track fleet performance, rental volume, and revenue settlements.
          </p>
        </div>
        <Button variant="primary" onClick={handleOpenAddModal} className="shrink-0 shadow-sm">
          <Plus className="h-4 w-4 mr-2" />
          Add Host
        </Button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Hosts"
          value={stats.total}
          icon={UsersIcon}
          change="+15%"
          trend="up"
          color="blue"
        />
        <StatCard
          title="Active Hosts"
          value={stats.active}
          icon={UserCheck}
          change="+10%"
          trend="up"
          color="emerald"
        />
        <StatCard
          title="Total Listed Fleet"
          value={`${stats.totalCars} Cars`}
          icon={Car}
          change="+6%"
          trend="up"
          color="violet"
        />
        <StatCard
          title="Suspended Accounts"
          value={stats.blocked}
          icon={UserX}
          change="0%"
          trend="neutral"
          color="rose"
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
              placeholder="Search host by name, phone, or location..."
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
            <ErrorState message={error} onRetry={() => fetchHosts()} />
          </div>
        ) : filteredHosts.length === 0 ? (
          <div className="p-12 text-center">
            <EmptyState
              title="No hosts found"
              description={searchTerm || statusFilter ? "No hosts match the selected filter criteria." : "No registered car owners in the database yet."}
              action={
                (searchTerm || statusFilter) && (
                  <Button variant="secondary" size="sm" onClick={clearAllFilters}>
                    Clear Filters
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={filteredHosts}
            pagination={true}
            pageSize={10}
            onRowClick={handleViewHost}
          />
        )}
      </div>

      {/* Right-Side Host Details Drawer */}
      <HostDetailsDrawer
        isOpen={showDrawer}
        onClose={handleCloseDrawer}
        hostId={selectedDrawerHostId}
        onEditHost={(h) => {
          handleCloseDrawer();
          handleOpenEditModal(h);
        }}
        onToggleBlockHost={handleToggleBlockFromDrawer}
      />

      {/* Add Host Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add New Car Owner / Host"
        size="lg"
      >
        <form onSubmit={handleAddSubmit} className="space-y-4">
          <Input
            label="Full Name"
            value={addFormData.name}
            onChange={(e) => setAddFormData(prev => ({ ...prev, name: e.target.value }))}
            placeholder="e.g. Rajesh Kumar"
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Phone Number"
              value={addFormData.phone}
              onChange={(e) => setAddFormData(prev => ({ ...prev, phone: e.target.value }))}
              placeholder="+91 98765 43210"
              required
            />
            <Input
              label="Email Address"
              type="email"
              value={addFormData.email}
              onChange={(e) => setAddFormData(prev => ({ ...prev, email: e.target.value }))}
              placeholder="host@carrental.in"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="City / Region"
              value={addFormData.city}
              onChange={(e) => setAddFormData(prev => ({ ...prev, city: e.target.value }))}
              placeholder="e.g. Mumbai, Maharashtra"
            />
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">
                Initial Account Status
              </label>
              <select
                value={addFormData.status}
                onChange={(e) => setAddFormData(prev => ({ ...prev, status: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 focus:outline-none bg-white"
              >
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="blocked">Blocked</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <Button variant="secondary" type="button" onClick={() => setShowAddModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Register Host
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Host Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => { setShowEditModal(false); setSelectedHost(null); }}
        title="Edit Host Details"
        size="lg"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <Input
            label="Full Name"
            value={editFormData.name}
            onChange={(e) => setEditFormData(prev => ({ ...prev, name: e.target.value }))}
            placeholder="e.g. Rajesh Kumar"
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Phone Number"
              value={editFormData.phone}
              onChange={(e) => setEditFormData(prev => ({ ...prev, phone: e.target.value }))}
              placeholder="+91 98765 43210"
              required
            />
            <Input
              label="City"
              value={editFormData.city}
              onChange={(e) => setEditFormData(prev => ({ ...prev, city: e.target.value }))}
              placeholder="e.g. Mumbai"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">
              Account Status
            </label>
            <select
              value={editFormData.status}
              onChange={(e) => setEditFormData(prev => ({ ...prev, status: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 focus:outline-none bg-white"
            >
              <option value="active">Active</option>
              <option value="blocked">Blocked</option>
            </select>
          </div>
          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <Button variant="secondary" type="button" onClick={() => setShowEditModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirmation Suspension / Delete / Activate Dialog */}
      <ConfirmDialog
        isOpen={showConfirmDialog}
        onClose={() => { if (!actionLoading) { setShowConfirmDialog(false); setSelectedHost(null); } }}
        onConfirm={handleAction}
        title={actionType === 'delete' ? 'Delete Host' : (actionType === 'block' ? 'Block Host' : 'Activate Host')}
        message={actionType === 'delete' ? 'This action cannot be easily reversed.' : (actionType === 'block' ? 'Are you sure you want to block this host?' : `Activate the host account for ${selectedHost?.name || 'this host'}?`)}
        actionName={actionType === 'delete' ? 'Delete Host' : (actionType === 'block' ? 'Block Host' : 'Activate Host')}
        entityLabel="Host"
        entityName={selectedHost?.name}
        entityPhone={selectedHost?.phone || selectedHost?.phone_number}
        showReasonField={actionType === 'delete' || actionType === 'block'}
        requireReason={actionType === 'delete' || actionType === 'block'}
        reasonPlaceholder={actionType === 'block' ? 'Enter the reason for blocking this host...' : 'Enter the reason for deleting this host...'}
        reasonLabel={actionType === 'block' ? 'Reason for blocking' : 'Reason for deletion'}
        isLoading={actionLoading}
        loadingText={actionType === 'block' ? 'Blocking...' : (actionType === 'delete' ? 'Deleting...' : 'Activating...')}
        variant={actionType === 'delete' || actionType === 'block' ? 'danger' : 'primary'}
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

export default memo(Hosts);
