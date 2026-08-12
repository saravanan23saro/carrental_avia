import { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  X, Mail, Phone, MapPin, Calendar, Car, IndianRupee, 
  ShieldCheck, TrendingUp, CheckCircle2, 
  Search, RefreshCw, ChevronRight, UserCheck, Ban, Edit2, Wallet
} from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import Button from '../common/Button';
import EmptyState from '../common/EmptyState';
import ErrorState from '../common/ErrorState';
import hostService from '../../services/hostService';
import { formatINR, formatDate, formatVisualId } from '../../utils/formatters';

const HostDetailsDrawer = ({ 
  isOpen, 
  onClose, 
  hostId, 
  onEditHost, 
  onToggleBlockHost 
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hostData, setHostData] = useState(null);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'cars' | 'rentals' | 'revenue'
  const [rentalSearch, setRentalSearch] = useState('');
  const [rentalStatusFilter, setRentalStatusFilter] = useState('');

  // Fetch complete real host data
  const fetchDetails = useCallback(async () => {
    if (!hostId) return;
    setLoading(true);
    setError('');

    try {
      const res = await hostService.getHostDetails(hostId, { forceRefresh: true });
      if (res?.success && res.data) {
        setHostData(res.data);
      } else {
        setError('Unable to load host details.');
      }
    } catch (err) {
      console.error('Error in HostDetailsDrawer fetchDetails:', err);
      setError('Unable to load host details. Please check connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [hostId]);

  useEffect(() => {
    if (isOpen && hostId) {
      fetchDetails();
      setActiveTab('overview');
      setRentalSearch('');
      setRentalStatusFilter('');
    } else {
      setHostData(null);
    }
  }, [isOpen, hostId, fetchDetails]);

  // Handle ESC key to close drawer
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Filtered rental history
  const filteredRentals = useMemo(() => {
    if (!hostData?.rentalHistory) return [];
    const q = rentalSearch.toLowerCase();
    return hostData.rentalHistory.filter(rental => {
      const matchesStatus = !rentalStatusFilter || rental.status === rentalStatusFilter;
      if (!matchesStatus) return false;
      if (q) {
        const carName = (rental.carName || '').toLowerCase();
        const customer = (rental.customerName || '').toLowerCase();
        const visualId = (rental.visualId || '').toLowerCase();
        if (!carName.includes(q) && !customer.includes(q) && !visualId.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [hostData?.rentalHistory, rentalSearch, rentalStatusFilter]);

  if (!isOpen) return null;

  const host = hostData?.host;
  const stats = hostData?.stats;
  const revenue = hostData?.revenueBreakdown;
  const cars = hostData?.cars || [];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300 animate-fade-in"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-xl md:max-w-2xl bg-white shadow-2xl flex flex-col transform transition-transform ease-out duration-300 animate-slide-left">
          
          {/* Fixed Sticky Header */}
          <div className="bg-slate-900 text-white px-6 py-5 flex items-center justify-between border-b border-slate-800 shrink-0">
            <div className="flex items-center space-x-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center font-bold text-lg text-white shrink-0 shadow-md ring-2 ring-white/10">
                {host?.name?.charAt(0) || 'H'}
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-2">
                  <h2 className="text-lg font-bold text-white truncate font-display">
                    {host?.name || 'Host Profile'}
                  </h2>
                  {host && <StatusBadge status={host.status} size="sm" />}
                </div>
                <p className="text-xs text-slate-400 font-mono flex items-center gap-1.5 mt-0.5">
                  <span>ID: {formatVisualId(host || hostId, 'car-owner')}</span>
                  <span>•</span>
                  <span>{host?.city || 'India'}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2 shrink-0">
              <button
                onClick={fetchDetails}
                disabled={loading}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors focus:outline-none"
                title="Refresh Details"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-violet-400' : ''}`} />
              </button>
              <button
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors focus:outline-none"
                title="Close Drawer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="bg-slate-50 px-6 border-b border-slate-200 shrink-0 flex space-x-1 overflow-x-auto no-scrollbar">
            {[
              { id: 'overview', label: 'Performance' },
              { id: 'cars', label: `Cars (${cars.length})` },
              { id: 'rentals', label: `Rental History (${stats?.totalBookings ?? '...'})` },
              { id: 'revenue', label: 'Revenue & Payouts' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-3 px-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-violet-600 text-violet-600 bg-white shadow-xs rounded-t-lg'
                    : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Scrollable Body Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
            
            {/* Loading State Skeleton */}
            {loading && !hostData && (
              <div className="space-y-6 animate-pulse">
                <div className="bg-white rounded-2xl p-5 ring-1 ring-slate-200 space-y-4">
                  <div className="h-4 bg-slate-100 rounded w-1/3"></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="h-10 bg-slate-100 rounded-xl"></div>
                    <div className="h-10 bg-slate-100 rounded-xl"></div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className="bg-white rounded-2xl p-4 ring-1 ring-slate-200 space-y-2">
                      <div className="h-3 bg-slate-100 rounded w-2/3"></div>
                      <div className="h-6 bg-slate-100 rounded w-1/2"></div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Error State with Retry */}
            {error && !loading && (
              <ErrorState
                title="Unable to load host details"
                message={error}
                onRetry={fetchDetails}
              />
            )}

            {/* Content Loaded */}
            {!loading && hostData && (
              <>
                {/* TAB 1: OVERVIEW & PERFORMANCE */}
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    
                    {/* Host Profile Card */}
                    <div className="bg-white rounded-2xl p-5 ring-1 ring-slate-200 shadow-xs space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Host Profile</h3>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                          <ShieldCheck className="h-3.5 w-3.5 mr-1" />
                          Verified Host
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                        <div className="flex items-center space-x-2.5 p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                          <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                          <div className="min-w-0">
                            <span className="text-[10px] text-slate-400 block font-semibold uppercase">Phone</span>
                            <span className="font-medium text-slate-800">{host?.phone || 'Not Provided'}</span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2.5 p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                          <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                          <div className="min-w-0">
                            <span className="text-[10px] text-slate-400 block font-semibold uppercase">Email</span>
                            <span className="font-medium text-slate-800 truncate block">{host?.email || 'host@carrental.app'}</span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2.5 p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                          <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                          <div className="min-w-0">
                            <span className="text-[10px] text-slate-400 block font-semibold uppercase">Location</span>
                            <span className="font-medium text-slate-800">{host?.city || 'India'}</span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2.5 p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                          <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                          <div className="min-w-0">
                            <span className="text-[10px] text-slate-400 block font-semibold uppercase">Hosting Since</span>
                            <span className="font-medium text-slate-800">{formatDate(host?.created_at)}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Host Performance Grid (8 Real Metrics) */}
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Host Performance Metrics</h3>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        
                        <div className="bg-white p-3.5 rounded-2xl ring-1 ring-slate-200 shadow-xs">
                          <span className="text-[11px] font-semibold text-slate-500 uppercase">Total Fleet</span>
                          <p className="text-xl font-bold text-slate-900 mt-1">{stats?.totalCars ?? 0} Cars</p>
                        </div>

                        <div className="bg-white p-3.5 rounded-2xl ring-1 ring-slate-200 shadow-xs">
                          <span className="text-[11px] font-semibold text-slate-500 uppercase">All Bookings</span>
                          <p className="text-xl font-bold text-slate-900 mt-1">{stats?.totalBookings ?? 0}</p>
                        </div>

                        <div className="bg-blue-50/70 p-3.5 rounded-2xl ring-1 ring-blue-100 shadow-xs">
                          <span className="text-[11px] font-semibold text-blue-700 uppercase">Active Trips</span>
                          <p className="text-xl font-bold text-blue-800 mt-1">{stats?.activeRentals ?? 0}</p>
                        </div>

                        <div className="bg-emerald-50/70 p-3.5 rounded-2xl ring-1 ring-emerald-100 shadow-xs">
                          <span className="text-[11px] font-semibold text-emerald-700 uppercase">Completed</span>
                          <p className="text-xl font-bold text-emerald-800 mt-1">{stats?.completedRentals ?? 0}</p>
                        </div>

                        <div className="bg-rose-50/70 p-3.5 rounded-2xl ring-1 ring-rose-100 shadow-xs">
                          <span className="text-[11px] font-semibold text-rose-700 uppercase">Cancelled</span>
                          <p className="text-xl font-bold text-rose-800 mt-1">{stats?.cancelledRentals ?? 0}</p>
                        </div>

                        <div className="bg-violet-50/70 p-3.5 rounded-2xl ring-1 ring-violet-100 shadow-xs">
                          <span className="text-[11px] font-semibold text-violet-700 uppercase">Avg Value</span>
                          <p className="text-base font-bold text-violet-800 mt-1 truncate">
                            {formatINR(stats?.avgBookingValue ?? 0)}
                          </p>
                        </div>

                        <div className="bg-emerald-50 p-3.5 rounded-2xl ring-1 ring-emerald-200 shadow-xs sm:col-span-2">
                          <span className="text-[11px] font-semibold text-emerald-800 uppercase">Total Revenue</span>
                          <p className="text-xl font-extrabold text-emerald-900 mt-1">
                            {formatINR(stats?.totalRevenue ?? 0)}
                          </p>
                        </div>

                      </div>
                    </div>

                    {/* Revenue Highlight Card */}
                    <div className="bg-gradient-to-r from-violet-900 to-indigo-950 rounded-2xl p-5 text-white shadow-lg flex items-center justify-between">
                      <div>
                        <span className="text-xs text-violet-200 uppercase font-semibold">Current Month Earnings</span>
                        <p className="text-2xl font-extrabold text-white mt-0.5">
                          {formatINR(stats?.monthlyRevenue ?? 0)}
                        </p>
                        <p className="text-xs text-violet-300 mt-1 font-mono">
                          Based on active & completed bookings this calendar month.
                        </p>
                      </div>
                      <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-sm">
                        <TrendingUp className="h-8 w-8 text-violet-200" />
                      </div>
                    </div>

                    {/* Quick Fleet Preview */}
                    {cars.length > 0 && (
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Registered Vehicles ({cars.length})</h3>
                          <button 
                            onClick={() => setActiveTab('cars')} 
                            className="text-xs font-semibold text-violet-600 hover:text-violet-700 flex items-center gap-0.5"
                          >
                            View Fleet <ChevronRight className="h-3 w-3" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {cars.slice(0, 2).map((car, idx) => (
                            <div key={idx} className="bg-white p-3.5 rounded-2xl ring-1 ring-slate-200 flex items-center space-x-3 shadow-xs">
                              {car.image ? (
                                <img src={car.image} alt={car.name} className="w-12 h-12 rounded-xl object-cover shrink-0" />
                              ) : (
                                <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                                  <Car className="h-6 w-6" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <h4 className="text-xs font-bold text-slate-900 truncate">{car.name}</h4>
                                <p className="text-[11px] text-slate-500 font-mono">{formatINR(car.pricePerDay)}/day • {car.totalBookings} trips</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  </div>
                )}

                {/* TAB 2: HOST'S CARS */}
                {activeTab === 'cars' && (
                  <div className="space-y-3">
                    {cars.length > 0 ? (
                      cars.map((car, idx) => (
                        <div 
                          key={car.id || idx}
                          className="bg-white rounded-2xl p-4 ring-1 ring-slate-200 shadow-xs space-y-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center space-x-3 min-w-0">
                              {car.image ? (
                                <img src={car.image} alt={car.name} className="w-14 h-14 rounded-xl object-cover shrink-0 ring-1 ring-slate-100" />
                              ) : (
                                <div className="w-14 h-14 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                                  <Car className="h-7 w-7" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <h4 className="text-sm font-bold text-slate-900 truncate font-display">{car.name}</h4>
                                <p className="text-xs text-slate-500 font-mono">Reg: {car.registrationNumber}</p>
                                <p className="text-xs text-slate-600 mt-0.5">Location: <span className="font-medium text-slate-800">{car.city}</span></p>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="text-sm font-extrabold text-slate-900 block">
                                {formatINR(car.pricePerDay)}<span className="text-xs font-normal text-slate-500">/day</span>
                              </span>
                              <div className="mt-1 flex items-center justify-end gap-1.5">
                                <StatusBadge status={car.availability} size="sm" />
                                <StatusBadge status={car.approvalStatus} size="sm" />
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-slate-100 text-xs">
                            <div className="bg-slate-50 p-2 rounded-xl">
                              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Total Trips</span>
                              <span className="font-bold text-slate-800">{car.totalBookings} Bookings</span>
                            </div>
                            <div className="bg-emerald-50/60 p-2 rounded-xl">
                              <span className="text-[10px] text-emerald-600 uppercase font-semibold block">Total Earnings</span>
                              <span className="font-bold text-emerald-800">{formatINR(car.totalEarnings)}</span>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <EmptyState
                        title="No cars listed"
                        description="This host has not registered any cars on the platform yet."
                      />
                    )}
                  </div>
                )}

                {/* TAB 3: HOST RENTAL HISTORY */}
                {activeTab === 'rentals' && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <div className="relative flex-1">
                        <Search className="h-4 w-4 absolute left-3 top-2.5 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search vehicle or renter..."
                          value={rentalSearch}
                          onChange={(e) => setRentalSearch(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                        />
                      </div>
                      <select
                        value={rentalStatusFilter}
                        onChange={(e) => setRentalStatusFilter(e.target.value)}
                        className="text-xs border border-slate-200 rounded-xl bg-white px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-500"
                      >
                        <option value="">All Statuses</option>
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="active">Active</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>

                    {filteredRentals.length > 0 ? (
                      <div className="space-y-3">
                        {filteredRentals.map((rental, idx) => (
                          <div 
                            key={rental.id || idx}
                            className="bg-white rounded-2xl p-4 ring-1 ring-slate-200 shadow-xs space-y-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center space-x-3 min-w-0">
                                {rental.carImage ? (
                                  <img 
                                    src={rental.carImage} 
                                    alt={rental.carName} 
                                    className="w-12 h-12 rounded-xl object-cover shrink-0 ring-1 ring-slate-100" 
                                  />
                                ) : (
                                  <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                                    <Car className="h-6 w-6" />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <h4 className="text-sm font-bold text-slate-900 truncate font-display">{rental.carName}</h4>
                                  <p className="text-xs text-slate-500">Renter: <span className="font-semibold text-slate-700">{rental.customerName}</span></p>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <StatusBadge status={rental.status} size="sm" />
                                <span className="text-sm font-bold text-slate-900 block mt-1">
                                  {formatINR(rental.amount)}
                                </span>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-slate-100 text-xs">
                              <div>
                                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Rental Period</span>
                                <span className="font-medium text-slate-700">
                                  {formatDate(rental.startDate)} → {formatDate(rental.endDate)}
                                </span>
                              </div>

                              <div className="text-right">
                                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Payment Status</span>
                                <span className={`font-semibold ${
                                  rental.paymentStatus === 'paid' ? 'text-emerald-700' : 'text-amber-700'
                                }`}>
                                  {rental.paymentStatus?.toUpperCase()}
                                </span>
                              </div>
                            </div>

                            <div className="pt-2 border-t border-slate-50 text-[11px] font-mono text-slate-400">
                              Booking ID: {rental.visualId || rental.id}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <EmptyState
                        title="No rental history"
                        description={rentalSearch || rentalStatusFilter ? "No bookings match your filter query." : "No bookings have been made on this host's cars yet."}
                      />
                    )}
                  </div>
                )}

                {/* TAB 4: REVENUE & FINANCIALS */}
                {activeTab === 'revenue' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      
                      <div className="bg-white p-4 rounded-2xl ring-1 ring-slate-200 shadow-xs space-y-1">
                        <span className="text-[11px] font-semibold text-slate-400 uppercase">Lifetime Earnings</span>
                        <p className="text-2xl font-extrabold text-slate-900">
                          {formatINR(revenue?.totalEarnings ?? 0)}
                        </p>
                        <p className="text-[11px] text-slate-500">Gross rental revenue</p>
                      </div>

                      <div className="bg-emerald-50/70 p-4 rounded-2xl ring-1 ring-emerald-200 shadow-xs space-y-1">
                        <span className="text-[11px] font-semibold text-emerald-700 uppercase">This Month</span>
                        <p className="text-2xl font-extrabold text-emerald-900">
                          {formatINR(revenue?.currentMonthEarnings ?? 0)}
                        </p>
                        <p className="text-[11px] text-emerald-700">Calendar month revenue</p>
                      </div>

                      <div className="bg-white p-4 rounded-2xl ring-1 ring-slate-200 shadow-xs space-y-1">
                        <span className="text-[11px] font-semibold text-slate-400 uppercase">Completed Bookings</span>
                        <p className="text-xl font-bold text-slate-800">
                          {formatINR(revenue?.completedEarnings ?? 0)}
                        </p>
                        <p className="text-[11px] text-slate-500">Settled and returned</p>
                      </div>

                      <div className="bg-amber-50/70 p-4 rounded-2xl ring-1 ring-amber-100 shadow-xs space-y-1">
                        <span className="text-[11px] font-semibold text-amber-700 uppercase">Pending Payments</span>
                        <p className="text-xl font-bold text-amber-900">
                          {formatINR(revenue?.pendingPayments ?? 0)}
                        </p>
                        <p className="text-[11px] text-amber-700">Unpaid reservation balances</p>
                      </div>

                    </div>

                    {revenue?.refundAmount > 0 && (
                      <div className="bg-rose-50 p-4 rounded-2xl ring-1 ring-rose-100 flex items-center justify-between text-rose-900">
                        <div>
                          <span className="text-xs uppercase font-bold text-rose-700">Total Refunds Processed</span>
                          <p className="text-lg font-bold text-rose-900 mt-0.5">{formatINR(revenue.refundAmount)}</p>
                        </div>
                        <span className="text-xs bg-white px-2.5 py-1 rounded-full text-rose-700 font-semibold ring-1 ring-rose-200">
                          Processed
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

          </div>

          {/* Fixed Footer Action Buttons */}
          <div className="bg-white p-4 border-t border-slate-200 flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-2">
              {onEditHost && host && (
                <Button 
                  variant="secondary" 
                  size="sm" 
                  onClick={() => onEditHost(host)}
                >
                  <Edit2 className="h-3.5 w-3.5 mr-1.5" />
                  Edit Host
                </Button>
              )}
              {onToggleBlockHost && host && (
                <Button
                  variant={host.status === 'active' ? 'danger' : 'primary'}
                  size="sm"
                  onClick={() => onToggleBlockHost(host)}
                >
                  {host.status === 'active' ? (
                    <>
                      <Ban className="h-3.5 w-3.5 mr-1.5" />
                      Suspend Host
                    </>
                  ) : (
                    <>
                      <UserCheck className="h-3.5 w-3.5 mr-1.5" />
                      Activate Host
                    </>
                  )}
                </Button>
              )}
            </div>

            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>

        </div>
      </div>
    </div>
  );
};

export default HostDetailsDrawer;
