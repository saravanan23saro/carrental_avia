import { useState, useEffect, useMemo, memo } from 'react';
import DataTable from '../../components/tables/DataTable';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import FilterDropdown from '../../components/common/FilterDropdown';
import SearchInput from '../../components/common/SearchInput';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import paymentService from '../../services/paymentService';
import { useDebounce } from '../../hooks/useDebounce';
import { formatINR, formatDate, formatVisualId } from '../../utils/formatters';
import { Calendar, Clock, RefreshCw, Download, CreditCard, CheckCircle, Wallet, IndianRupee, X } from 'lucide-react';

const statusOptions = [
  { value: '', label: 'All Status' },
  { value: 'paid', label: 'Paid / Completed' },
  { value: 'unpaid', label: 'Unpaid / Pending' },
  { value: 'failed', label: 'Failed' },
  { value: 'refunded', label: 'Refunded' },
];

const Payments = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [revenueStats, setRevenueStats] = useState({
    totalRevenue: 0,
    todayRevenue: 0,
    monthlyRevenue: 0,
    pendingPayments: 0,
    refunds: 0
  });
  const [statusFilter, setStatusFilter] = useState('');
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

    const fetchPaymentsData = async () => {
      try {
        const [paymentsRes, statsRes] = await Promise.allSettled([
          paymentService.getAllPayments({  }),
          paymentService.getRevenueStats({  })
        ]);

        if (isMounted) {
          if (paymentsRes.status === 'fulfilled' && paymentsRes.value?.data) {
            setPayments(paymentsRes.value.data);
          }
          if (statsRes.status === 'fulfilled' && statsRes.value?.data) {
            setRevenueStats(statsRes.value.data);
          }
          setError('');
        }
      } catch {
        if (isMounted) setError('Failed to load payments data');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchPaymentsData();
    return () => {
      isMounted = false;
      controller.abort();
    };
  }, []);

  const handleExportCSV = () => {
    showToast('Exporting transaction ledger as CSV...');
  };

  const handleExportPDF = () => {
    showToast('Exporting payment settlement report as PDF...');
  };

  const filteredPayments = useMemo(() => {
    const q = debouncedSearch.toLowerCase();
    return payments.filter(payment => {
      const st = String(payment.payment_status || payment.status || '').toLowerCase();
      const filter = statusFilter.toLowerCase();
      
      let matchesStatus = true;
      if (filter) {
        if (filter === 'paid' || filter === 'completed') {
          matchesStatus = st === 'paid' || st === 'completed';
        } else if (filter === 'unpaid' || filter === 'pending') {
          matchesStatus = st === 'unpaid' || st === 'pending';
        } else {
          matchesStatus = st === filter;
        }
      }
      if (!matchesStatus) return false;

      if (q) {
        const txn = String(payment.transaction_id || payment.id || '').toLowerCase();
        const cust = String(payment.customer_name || payment.user || '').toLowerCase();
        const bk = String(payment.booking_id || payment.booking || '').toLowerCase();
        if (!txn.includes(q) && !cust.includes(q) && !bk.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [payments, statusFilter, debouncedSearch]);

  const columns = useMemo(() => [
    { 
      header: 'Transaction ID', 
      render: (p) => (
        <span className="font-mono text-xs font-semibold text-slate-900">
          {formatVisualId(p.transaction_id || p.id, 'txn')}
        </span>
      )
    },
    { header: 'Customer', render: (p) => p.customer_name || p.user },
    { 
      header: 'Booking ID', 
      render: (p) => (
        <span className="font-mono text-xs text-slate-600">
          {formatVisualId(p.booking_id || p.booking, 'booking')}
        </span>
      )
    },
    { 
      header: 'Amount', 
      render: (p) => (
        <span className="text-sm font-bold text-slate-900">
          {formatINR(p.amount)}
        </span>
      )
    },
    { 
      header: 'Method', 
      render: (p) => (
        <div className="flex items-center space-x-1.5 text-xs text-slate-700">
          <CreditCard className="h-3.5 w-3.5 text-slate-400" />
          <span>{p.payment_method || p.paymentMethod || 'UPI'}</span>
        </div>
      )
    },
    { 
      header: 'Status', 
      render: (p) => <StatusBadge status={p.payment_status || p.status} />
    },
    { 
      header: 'Date & Time', 
      render: (p) => (
        <div className="flex items-center space-x-1 text-xs text-slate-500">
          <Calendar className="h-3 w-3 text-slate-400" />
          <span>{p.created_at ? formatDate(p.created_at) : '—'}</span>
        </div>
      )
    },
  ], []);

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

  if (error && payments.length === 0) {
    return (
      <ErrorState
        title="Failed to load payments"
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
          <CheckCircle className="h-4 w-4 text-blue-500" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold font-display text-slate-900">Payments & Revenue</h1>
          <p className="text-sm text-slate-500 mt-1">Financial reconciliation, host settlements, and payout logs in INR (₹).</p>
        </div>
        <div className="flex space-x-3">
          <Button variant="secondary" onClick={handleExportCSV}>
            <Download className="h-4 w-4 mr-1.5" />
            Export CSV
          </Button>
          <Button variant="secondary" onClick={handleExportPDF}>
            <Download className="h-4 w-4 mr-1.5" />
            Export PDF
          </Button>
        </div>
      </div>

      {/* Stat Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard
          title="Total Platform Revenue"
          value={formatINR(revenueStats.totalRevenue)}
          icon={IndianRupee}
          accentColor="emerald"
        />
        <StatCard
          title="Today's Earnings"
          value={formatINR(revenueStats.todayRevenue)}
          icon={Calendar}
          accentColor="teal"
        />
        <StatCard
          title="Monthly Run-rate"
          value={formatINR(revenueStats.monthlyRevenue)}
          icon={Wallet}
          accentColor="indigo"
        />
        <StatCard
          title="Pending Settlements"
          value={formatINR(revenueStats.pendingPayments)}
          icon={Clock}
          accentColor="blue"
        />
        <StatCard
          title="Refunds Processed"
          value={formatINR(revenueStats.refunds)}
          icon={RefreshCw}
          accentColor="rose"
        />
      </div>

      {/* Filter Toolbar Card */}
      <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-8">
            <SearchInput
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by transaction ID, customer, booking ID..."
              onClear={() => setSearchTerm('')}
            />
          </div>
          <div className="md:col-span-4">
            <FilterDropdown
              label="Settlement Status"
              options={statusOptions}
              value={statusFilter}
              onChange={setStatusFilter}
            />
          </div>
        </div>
        {(statusFilter || searchTerm) && (
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500">Showing {filteredPayments.length} of {payments.length} transactions</span>
            <Button variant="ghost" size="sm" onClick={() => { setSearchTerm(''); setStatusFilter(''); }}>
              <X className="h-4 w-4 mr-1" />
              Clear filters
            </Button>
          </div>
        )}
      </div>

      {/* Data Table */}
      {filteredPayments.length === 0 ? (
        <EmptyState
          icon={<CreditCard className="h-16 w-16 text-slate-400" />}
          title="No payment records found"
          description="Try adjusting your filter options or transaction search term."
          action={
            <Button variant="primary" onClick={() => { setSearchTerm(''); setStatusFilter(''); }}>
              Clear Filters
            </Button>
          }
        />
      ) : (
        <DataTable 
          data={filteredPayments} 
          columns={columns} 
          searchable={false}
          pagination={true}
          pageSize={10}
        />
      )}
    </div>
  );
};

export default memo(Payments);
