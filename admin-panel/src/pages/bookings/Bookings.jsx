import { useState, useEffect, useMemo, useCallback, memo } from 'react';
import DataTable from '../../components/tables/DataTable';
import ConfirmDialog from '../../components/modals/ConfirmDialog';
import Modal from '../../components/modals/Modal';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import FilterDropdown from '../../components/common/FilterDropdown';
import SearchInput from '../../components/common/SearchInput';
import ErrorState from '../../components/common/ErrorState';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import bookingService from '../../services/bookingService';
import { useDebounce } from '../../hooks/useDebounce';
import { formatINR, formatDate, formatVisualId } from '../../utils/formatters';
import { Calendar, CheckCircle, XCircle, Clock, Eye, MapPin, Car, User, X } from 'lucide-react';

const statusOptions = [
  { value: '', label: 'All Status' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const paymentOptions = [
  { value: '', label: 'All Payment Status' },
  { value: 'paid', label: 'Paid' },
  { value: 'pending', label: 'Pending' },
  { value: 'refunded', label: 'Refunded' },
];

const Bookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [actionType, setActionType] = useState('');
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  useEffect(() => {
    const controller = new AbortController();
    let isMounted = true;

    const fetchBookings = async () => {
      try {
        const response = await bookingService.getAllBookings({  });
        if (isMounted) {
          setBookings(response.data || response || []);
          setError('');
        }
      } catch {
        if (isMounted) setError('Failed to load bookings');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchBookings();
    return () => {
      isMounted = false;
      controller.abort();
    };
  }, []);

  const handleConfirm = useCallback((booking) => {
    setSelectedBooking(booking);
    setActionType('confirm');
    setShowConfirmDialog(true);
  }, []);

  const handleCancel = useCallback((booking) => {
    setSelectedBooking(booking);
    setActionType('cancel');
    setShowConfirmDialog(true);
  }, []);

  const handleViewBooking = useCallback((booking) => {
    setSelectedBooking(booking);
    setShowDetailModal(true);
  }, []);

  const handleConfirmAction = useCallback(async (reason) => {
    if (!selectedBooking) return;
    const targetId = selectedBooking.id;
    const targetType = actionType;

    setShowConfirmDialog(false);

    if (targetType === 'confirm') {
      setBookings(prev => prev.map(b => b.id === targetId ? { ...b, booking_status: 'confirmed', status: 'confirmed' } : b));
      await bookingService.confirmBooking(targetId);
      showToast('Booking reservation confirmed');
    } else if (targetType === 'cancel') {
      setBookings(prev => prev.map(b => b.id === targetId ? { ...b, booking_status: 'cancelled', status: 'cancelled', cancelReason: reason } : b));
      await bookingService.cancelBooking(targetId, reason);
      showToast('Booking cancelled');
    }

    setSelectedBooking(null);
  }, [selectedBooking, actionType]);

  const filteredBookings = useMemo(() => {
    const q = debouncedSearch.toLowerCase();
    return bookings.filter(booking => {
      const bStatus = booking.booking_status || booking.status;
      const pStatus = booking.payment_status || booking.paymentStatus;

      if (statusFilter && bStatus !== statusFilter) return false;
      if (paymentFilter && pStatus !== paymentFilter) return false;

      if (q) {
        const id = (booking.booking_code || booking.id || '').toLowerCase();
        const customer = (booking.customer_name || booking.user || '').toLowerCase();
        const car = (booking.car_name || booking.car || '').toLowerCase();
        const owner = (booking.owner_name || booking.owner || '').toLowerCase();
        if (!id.includes(q) && !customer.includes(q) && !car.includes(q) && !owner.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [bookings, statusFilter, paymentFilter, debouncedSearch]);

  const stats = useMemo(() => {
    let total = bookings.length;
    let pending = 0;
    let confirmed = 0;
    let active = 0;
    let completed = 0;
    let cancelled = 0;

    for (let i = 0; i < total; i++) {
      const st = bookings[i].booking_status || bookings[i].status;
      if (st === 'pending') pending++;
      else if (st === 'confirmed') confirmed++;
      else if (st === 'active') active++;
      else if (st === 'completed') completed++;
      else if (st === 'cancelled') cancelled++;
    }

    return { total, pending, confirmed, active, completed, cancelled };
  }, [bookings]);

  const columns = useMemo(() => [
    { 
      header: 'Booking Code', 
      render: (booking) => (
        <span className="font-mono font-semibold text-xs text-slate-900">
          {formatVisualId(booking.booking_code || booking.id, 'booking')}
        </span>
      )
    },
    { 
      header: 'Customer', 
      render: (booking) => (
        <div className="flex items-center space-x-2">
          <User className="h-4 w-4 text-slate-400 shrink-0" />
          <span className="text-sm font-medium text-slate-900">{booking.customer_name || booking.user}</span>
        </div>
      )
    },
    { 
      header: 'Vehicle', 
      render: (booking) => (
        <div className="flex items-center space-x-2">
          <Car className="h-4 w-4 text-slate-400 shrink-0" />
          <div>
            <p className="text-sm font-medium text-slate-900">{booking.car_name || booking.car}</p>
            <p className="text-[11px] font-mono text-slate-400">{booking.reg_number || '—'}</p>
          </div>
        </div>
      )
    },
    { header: 'Host', render: (b) => b.owner_name || b.owner || 'Verified Host' },
    { 
      header: 'Pickup & Drop', 
      render: (booking) => (
        <div className="flex items-center space-x-1 max-w-[150px] truncate text-xs text-slate-600">
          <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <span className="truncate">{booking.pickup_location || booking.pickupLocation}</span>
        </div>
      )
    },
    { header: 'Period', render: (b) => `${formatDate(b.start_date || b.startDate)} → ${formatDate(b.end_date || b.endDate)}` },
    { 
      header: 'Amount', 
      render: (booking) => (
        <span className="text-sm font-bold text-slate-900">
          {formatINR(booking.total_amount || booking.amount)}
        </span>
      )
    },
    { 
      header: 'Payment', 
      render: (booking) => <StatusBadge status={booking.payment_status || booking.paymentStatus} />
    },
    { 
      header: 'Status', 
      render: (booking) => <StatusBadge status={booking.booking_status || booking.status} />
    },
    {
      header: 'Actions',
      render: (booking) => {
        const st = booking.booking_status || booking.status;
        return (
          <div className="flex items-center space-x-1.5">
            <Button variant="ghost" size="sm" onClick={() => handleViewBooking(booking)} title="View Booking">
              <Eye className="h-4 w-4 text-slate-600" />
            </Button>
            {st === 'pending' && (
              <>
                <Button variant="ghost" size="sm" onClick={() => handleConfirm(booking)} title="Confirm Booking">
                  <CheckCircle className="h-4 w-4 text-emerald-600" />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => handleCancel(booking)} title="Cancel Booking">
                  <XCircle className="h-4 w-4 text-rose-500" />
                </Button>
              </>
            )}
          </div>
        );
      }
    }
  ], [handleViewBooking, handleConfirm, handleCancel]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <div className="h-8 bg-slate-100 rounded-lg w-40"></div>
          <div className="h-4 bg-slate-100 rounded w-64 mt-2"></div>
        </div>
        <LoadingSkeleton type="statgrid" />
        <LoadingSkeleton type="table" />
      </div>
    );
  }

  if (error && bookings.length === 0) {
    return (
      <ErrorState
        title="Failed to load bookings"
        message={error}
        onRetry={() => window.location.reload()}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg border border-slate-700 animate-fadeIn flex items-center gap-2">
          <CheckCircle className="h-4 w-4 text-amber-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-semibold font-display text-slate-900">Bookings</h1>
        <p className="text-sm text-slate-500 mt-1">Track reservation schedules, trip durations, and transaction settlements in INR (₹).</p>
      </div>

      {/* Stat Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard title="Total" value={stats.total} icon={Calendar} accentColor="teal" />
        <StatCard title="Pending" value={stats.pending} icon={Clock} accentColor="amber" />
        <StatCard title="Confirmed" value={stats.confirmed} icon={CheckCircle} accentColor="emerald" />
        <StatCard title="Active" value={stats.active} icon={Calendar} accentColor="indigo" />
        <StatCard title="Completed" value={stats.completed} icon={CheckCircle} accentColor="teal" />
        <StatCard title="Cancelled" value={stats.cancelled} icon={XCircle} accentColor="rose" />
      </div>

      {/* Filter Toolbar Card */}
      <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6">
            <SearchInput
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by booking code, customer, car name..."
              onClear={() => setSearchTerm('')}
            />
          </div>
          <div className="md:col-span-3">
            <FilterDropdown
              label="Booking Status"
              options={statusOptions}
              value={statusFilter}
              onChange={setStatusFilter}
            />
          </div>
          <div className="md:col-span-3">
            <FilterDropdown
              label="Payment Status"
              options={paymentOptions}
              value={paymentFilter}
              onChange={setPaymentFilter}
            />
          </div>
        </div>
        {(statusFilter || paymentFilter || searchTerm) && (
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500">Showing {filteredBookings.length} of {bookings.length} reservations</span>
            <Button variant="ghost" size="sm" onClick={() => { setSearchTerm(''); setStatusFilter(''); setPaymentFilter(''); }}>
              <X className="h-4 w-4 mr-1" />
              Clear filters
            </Button>
          </div>
        )}
      </div>

      {/* Data Table */}
      {filteredBookings.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-16 w-16 text-slate-400" />}
          title="No bookings found"
          description="Try adjusting your search or filter options."
          action={
            <Button variant="primary" onClick={() => { setSearchTerm(''); setStatusFilter(''); setPaymentFilter(''); }}>
              Clear Filters
            </Button>
          }
        />
      ) : (
        <DataTable 
          data={filteredBookings} 
          columns={columns} 
          searchable={false}
          pagination={true}
          pageSize={10}
        />
      )}

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={showConfirmDialog}
        onClose={() => setShowConfirmDialog(false)}
        onConfirm={handleConfirmAction}
        title={`${actionType.charAt(0).toUpperCase() + actionType.slice(1)} Booking`}
        message={`Are you sure you want to ${actionType} booking ${formatVisualId(selectedBooking?.booking_code || selectedBooking?.id, 'booking')}?`}
        actionName={actionType.charAt(0).toUpperCase() + actionType.slice(1)}
        showReasonField={actionType === 'cancel'}
        variant={actionType === 'cancel' ? 'danger' : 'primary'}
      />

      {/* Booking Detail Modal */}
      <Modal
        isOpen={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        title="Booking Details & Invoice Summary"
        size="3xl"
      >
        {selectedBooking && (
          <div className="space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <span className="text-xs font-mono text-slate-400 uppercase">Trip Reservation</span>
                <h3 className="text-lg font-semibold font-display text-slate-900">{formatVisualId(selectedBooking.booking_code || selectedBooking.id, 'booking')}</h3>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={selectedBooking.booking_status || selectedBooking.status} size="md" />
                <StatusBadge status={selectedBooking.payment_status || selectedBooking.paymentStatus} size="md" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-50 rounded-xl p-4 space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase">Customer Profile</p>
                <p className="text-sm font-semibold text-slate-900">{selectedBooking.customer_name || selectedBooking.user || selectedBooking.renter?.full_name || 'Customer'}</p>
                <p className="text-xs text-slate-500">{selectedBooking.customer_email || selectedBooking.renter?.email || '—'}</p>
              </div>

              <div className="bg-slate-50 rounded-xl p-4 space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase">Vehicle & Host</p>
                <p className="text-sm font-semibold text-slate-900">{selectedBooking.car_name || selectedBooking.car || 'Vehicle'}</p>
                <p className="text-xs text-slate-500">Host: {selectedBooking.owner_name || selectedBooking.owner || selectedBooking.vehicle?.owner?.full_name || '—'}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-50 rounded-xl p-3">
                <p className="text-[11px] text-slate-500 font-semibold uppercase">Pickup</p>
                <p className="text-xs text-slate-900 font-medium truncate mt-0.5">{selectedBooking.pickup_location || selectedBooking.pickupLocation}</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-3">
                <p className="text-[11px] text-slate-500 font-semibold uppercase">Dropoff</p>
                <p className="text-xs text-slate-900 font-medium truncate mt-0.5">{selectedBooking.dropoff_location || selectedBooking.dropLocation}</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-3">
                <p className="text-[11px] text-slate-500 font-semibold uppercase">Start Date</p>
                <p className="text-xs text-slate-900 font-medium mt-0.5">{formatDate(selectedBooking.start_date || selectedBooking.startDate)}</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-3">
                <p className="text-[11px] text-slate-500 font-semibold uppercase">End Date</p>
                <p className="text-xs text-slate-900 font-medium mt-0.5">{formatDate(selectedBooking.end_date || selectedBooking.endDate)}</p>
              </div>
            </div>

            <div className="bg-amber-50/60 ring-1 ring-amber-200 rounded-xl p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-amber-800 font-medium">Gross Rental Amount (INR)</p>
                <p className="text-2xl font-bold font-display text-amber-900 mt-0.5">
                  {formatINR(selectedBooking.total_amount || selectedBooking.amount)}
                </p>
              </div>
              <span className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-100 text-amber-800">
                Method: UPI / Net Banking
              </span>
            </div>

            <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
              {(selectedBooking.booking_status === 'pending' || selectedBooking.status === 'pending') && (
                <>
                  <Button variant="primary" onClick={() => {
                    setShowDetailModal(false);
                    handleConfirm(selectedBooking);
                  }}>
                    Confirm Booking
                  </Button>
                  <Button variant="danger" onClick={() => {
                    setShowDetailModal(false);
                    handleCancel(selectedBooking);
                  }}>
                    Cancel Booking
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default memo(Bookings);
