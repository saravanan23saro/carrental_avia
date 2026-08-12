import { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  X, Mail, Phone, MapPin, Calendar, Car, CreditCard, 
  ShieldCheck, AlertCircle, Clock, CheckCircle2, XCircle, 
  Search, RefreshCw, ChevronRight, UserCheck, Ban, Edit2
} from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import Button from '../common/Button';
import EmptyState from '../common/EmptyState';
import ErrorState from '../common/ErrorState';
import userService from '../../services/userService';
import { formatINR, formatDate, formatVisualId } from '../../utils/formatters';

const UserDetailsDrawer = ({ 
  isOpen, 
  onClose, 
  userId, 
  onEditUser, 
  onToggleBlockUser 
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [userData, setUserData] = useState(null);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'trips' | 'cars' | 'activity'
  const [tripSearch, setTripSearch] = useState('');
  const [tripStatusFilter, setTripStatusFilter] = useState('');

  // Fetch detailed real user data whenever drawer opens or userId changes
  const fetchDetails = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError('');

    try {
      const res = await userService.getUserDetails(userId, { forceRefresh: true });
      if (res?.success && res.data) {
        setUserData(res.data);
      } else {
        setError('Unable to load user details.');
      }
    } catch (err) {
      console.error('Error in UserDetailsDrawer fetchDetails:', err);
      setError('Unable to load user details. Please check connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (isOpen && userId) {
      fetchDetails();
      setActiveTab('overview');
      setTripSearch('');
      setTripStatusFilter('');
    } else {
      setUserData(null);
    }
  }, [isOpen, userId, fetchDetails]);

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

  // Filtered trip history
  const filteredTrips = useMemo(() => {
    if (!userData?.tripHistory) return [];
    const q = tripSearch.toLowerCase();
    return userData.tripHistory.filter(trip => {
      const matchesStatus = !tripStatusFilter || trip.status === tripStatusFilter;
      if (!matchesStatus) return false;
      if (q) {
        const carName = (trip.carName || '').toLowerCase();
        const hostName = (trip.hostName || '').toLowerCase();
        const visualId = (trip.visualId || '').toLowerCase();
        const loc = (trip.pickupLocation || '').toLowerCase();
        if (!carName.includes(q) && !hostName.includes(q) && !visualId.includes(q) && !loc.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [userData?.tripHistory, tripSearch, tripStatusFilter]);

  if (!isOpen) return null;

  const user = userData?.user;
  const stats = userData?.stats;
  const currentTrip = userData?.currentTrip;
  const rentedCars = userData?.rentedCars || [];
  const activityTimeline = userData?.activityTimeline || [];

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
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center font-bold text-lg text-white shrink-0 shadow-md ring-2 ring-white/10">
                {user?.name?.charAt(0) || 'U'}
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-2">
                  <h2 className="text-lg font-bold text-white truncate font-display">
                    {user?.name || 'User Profile'}
                  </h2>
                  {user && <StatusBadge status={user.status} size="sm" />}
                </div>
                <p className="text-xs text-slate-400 font-mono flex items-center gap-1.5 mt-0.5">
                  <span>ID: {formatVisualId(user || userId, 'renter')}</span>
                  <span>•</span>
                  <span>{user?.city || 'India'}</span>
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
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-blue-400' : ''}`} />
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
              { id: 'overview', label: 'Overview' },
              { id: 'trips', label: `Trips (${stats?.totalTrips ?? '...'})` },
              { id: 'cars', label: `Rented Cars (${rentedCars.length})` },
              { id: 'activity', label: 'Activity' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-3 px-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600 bg-white shadow-xs rounded-t-lg'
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
            {loading && !userData && (
              <div className="space-y-6 animate-pulse">
                {/* Profile Card Skeleton */}
                <div className="bg-white rounded-2xl p-5 ring-1 ring-slate-200 space-y-4">
                  <div className="h-4 bg-slate-100 rounded w-1/3"></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="h-10 bg-slate-100 rounded-xl"></div>
                    <div className="h-10 bg-slate-100 rounded-xl"></div>
                  </div>
                </div>

                {/* Stats Skeleton */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="bg-white rounded-2xl p-4 ring-1 ring-slate-200 space-y-2">
                      <div className="h-3 bg-slate-100 rounded w-2/3"></div>
                      <div className="h-6 bg-slate-100 rounded w-1/2"></div>
                    </div>
                  ))}
                </div>

                {/* Trip Skeleton */}
                <div className="bg-white rounded-2xl p-5 ring-1 ring-slate-200 space-y-3">
                  <div className="h-4 bg-slate-100 rounded w-1/4"></div>
                  <div className="h-16 bg-slate-100 rounded-xl"></div>
                  <div className="h-16 bg-slate-100 rounded-xl"></div>
                </div>
              </div>
            )}

            {/* Error State with Retry */}
            {error && !loading && (
              <ErrorState
                title="Unable to load user details"
                message={error}
                onRetry={fetchDetails}
              />
            )}

            {/* Content Loaded */}
            {!loading && userData && (
              <>
                {/* TAB 1: OVERVIEW */}
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    
                    {/* User Profile Card */}
                    <div className="bg-white rounded-2xl p-5 ring-1 ring-slate-200 shadow-xs space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">User Profile</h3>
                        <div className="flex items-center gap-1.5">
                          {user?.trust_score !== undefined && (
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                              user.trust_score >= 80 ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                            }`}>
                              <ShieldCheck className="h-3.5 w-3.5 mr-1" />
                              Trust Score: {user.trust_score}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                        <div className="flex items-center space-x-2.5 p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                          <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                          <div className="min-w-0">
                            <span className="text-[10px] text-slate-400 block font-semibold uppercase">Phone</span>
                            <span className="font-medium text-slate-800">{user?.phone || 'Not Provided'}</span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2.5 p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                          <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                          <div className="min-w-0">
                            <span className="text-[10px] text-slate-400 block font-semibold uppercase">Email</span>
                            <span className="font-medium text-slate-800 truncate block">{user?.email || 'user@carrental.app'}</span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2.5 p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                          <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                          <div className="min-w-0">
                            <span className="text-[10px] text-slate-400 block font-semibold uppercase">Location</span>
                            <span className="font-medium text-slate-800">{user?.city || 'India'}</span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2.5 p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                          <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                          <div className="min-w-0">
                            <span className="text-[10px] text-slate-400 block font-semibold uppercase">Member Since</span>
                            <span className="font-medium text-slate-800">{formatDate(user?.created_at)}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Dynamic Statistics Summary Cards */}
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">User Statistics</h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        
                        <div className="bg-white p-4 rounded-2xl ring-1 ring-slate-200 shadow-xs">
                          <span className="text-[11px] font-semibold text-slate-500 uppercase">Total Trips</span>
                          <p className="text-xl font-bold text-slate-900 mt-1">{stats?.totalTrips ?? 0}</p>
                        </div>

                        <div className="bg-emerald-50/70 p-4 rounded-2xl ring-1 ring-emerald-100 shadow-xs">
                          <span className="text-[11px] font-semibold text-emerald-700 uppercase">Completed</span>
                          <p className="text-xl font-bold text-emerald-800 mt-1">{stats?.completedTrips ?? 0}</p>
                        </div>

                        <div className="bg-blue-50/70 p-4 rounded-2xl ring-1 ring-blue-100 shadow-xs">
                          <span className="text-[11px] font-semibold text-blue-700 uppercase">Active / Booked</span>
                          <p className="text-xl font-bold text-blue-800 mt-1">{stats?.activeTrips ?? 0}</p>
                        </div>

                        <div className="bg-rose-50/70 p-4 rounded-2xl ring-1 ring-rose-100 shadow-xs">
                          <span className="text-[11px] font-semibold text-rose-700 uppercase">Cancelled</span>
                          <p className="text-xl font-bold text-rose-800 mt-1">{stats?.cancelledTrips ?? 0}</p>
                        </div>

                        <div className="bg-violet-50/70 p-4 rounded-2xl ring-1 ring-violet-100 shadow-xs">
                          <span className="text-[11px] font-semibold text-violet-700 uppercase">Cars Rented</span>
                          <p className="text-xl font-bold text-violet-800 mt-1">{stats?.totalCarsRented ?? 0}</p>
                        </div>

                        <div className="bg-amber-50/70 p-4 rounded-2xl ring-1 ring-amber-100 shadow-xs">
                          <span className="text-[11px] font-semibold text-amber-800 uppercase">Total Spent</span>
                          <p className="text-lg font-bold text-amber-900 mt-1 truncate">
                            {formatINR(stats?.totalSpent ?? 0)}
                          </p>
                        </div>

                      </div>
                    </div>

                    {/* Dedicated Current Trip Section */}
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Current Active Trip</h3>
                      {currentTrip ? (
                        <div className="bg-gradient-to-r from-blue-900 to-indigo-950 rounded-2xl p-5 text-white shadow-lg space-y-4">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center space-x-3">
                              {currentTrip.image ? (
                                <img 
                                  src={currentTrip.image} 
                                  alt={currentTrip.carName}
                                  className="w-14 h-14 rounded-xl object-cover ring-2 ring-white/20"
                                />
                              ) : (
                                <div className="w-14 h-14 rounded-xl bg-blue-800/80 flex items-center justify-center text-blue-200">
                                  <Car className="h-7 w-7" />
                                </div>
                              )}
                              <div>
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 mb-1">
                                  ● Trip In Progress
                                </span>
                                <h4 className="text-base font-bold font-display">{currentTrip.carName}</h4>
                                <p className="text-xs text-blue-200 font-mono">Host: {currentTrip.hostName}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="text-xs text-blue-300 block">Total Amount</span>
                              <span className="text-lg font-extrabold text-white">{formatINR(currentTrip.amount)}</span>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10 text-xs">
                            <div>
                              <span className="text-blue-300 block text-[10px] uppercase font-semibold">Pickup Date</span>
                              <span className="font-medium text-white">{formatDate(currentTrip.startDate)}</span>
                            </div>
                            <div>
                              <span className="text-blue-300 block text-[10px] uppercase font-semibold">Return Date</span>
                              <span className="font-medium text-white">{formatDate(currentTrip.endDate)}</span>
                            </div>
                            <div className="col-span-2">
                              <span className="text-blue-300 block text-[10px] uppercase font-semibold">Location</span>
                              <span className="font-medium text-white">{currentTrip.pickupLocation}</span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-white rounded-2xl p-6 ring-1 ring-slate-200 text-center shadow-xs">
                          <Car className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                          <p className="text-sm font-semibold text-slate-700">No active trip</p>
                          <p className="text-xs text-slate-400 mt-0.5">This user has no ongoing car rentals at the moment.</p>
                        </div>
                      )}
                    </div>

                    {/* Quick Rented Cars Carousel / Grid */}
                    {rentedCars.length > 0 && (
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Frequently Rented Cars</h3>
                          <button 
                            onClick={() => setActiveTab('cars')} 
                            className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-0.5"
                          >
                            View All ({rentedCars.length}) <ChevronRight className="h-3 w-3" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {rentedCars.slice(0, 2).map((c, i) => (
                            <div key={i} className="bg-white p-3.5 rounded-2xl ring-1 ring-slate-200 flex items-center space-x-3 shadow-xs">
                              {c.image ? (
                                <img src={c.image} alt={c.carName} className="w-12 h-12 rounded-xl object-cover shrink-0" />
                              ) : (
                                <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                                  <Car className="h-6 w-6" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <h4 className="text-xs font-bold text-slate-900 truncate">{c.carName}</h4>
                                <p className="text-[11px] text-slate-500 font-mono">{c.tripCount} trip{c.tripCount > 1 ? 's' : ''} • {formatINR(c.totalSpent)}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  </div>
                )}

                {/* TAB 2: TRIP HISTORY */}
                {activeTab === 'trips' && (
                  <div className="space-y-4">
                    {/* Search and Status Filters */}
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <div className="relative flex-1">
                        <Search className="h-4 w-4 absolute left-3 top-2.5 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search vehicle, host or location..."
                          value={tripSearch}
                          onChange={(e) => setTripSearch(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <select
                        value={tripStatusFilter}
                        onChange={(e) => setTripStatusFilter(e.target.value)}
                        className="text-xs border border-slate-200 rounded-xl bg-white px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">All Statuses</option>
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="active">Active</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>

                    {/* Trip Cards List */}
                    {filteredTrips.length > 0 ? (
                      <div className="space-y-3">
                        {filteredTrips.map((trip, idx) => (
                          <div 
                            key={trip.id || idx}
                            className="bg-white rounded-2xl p-4 ring-1 ring-slate-200 shadow-xs hover:shadow-md transition-shadow space-y-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center space-x-3 min-w-0">
                                {trip.carImage ? (
                                  <img 
                                    src={trip.carImage} 
                                    alt={trip.carName} 
                                    className="w-12 h-12 rounded-xl object-cover shrink-0 ring-1 ring-slate-100" 
                                  />
                                ) : (
                                  <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                                    <Car className="h-6 w-6" />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <h4 className="text-sm font-bold text-slate-900 truncate font-display">{trip.carName}</h4>
                                  <p className="text-xs text-slate-500">Host: <span className="font-semibold text-slate-700">{trip.hostName}</span></p>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <StatusBadge status={trip.status} size="sm" />
                                <span className="text-sm font-bold text-slate-900 block mt-1">
                                  {formatINR(trip.amount)}
                                </span>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-slate-100 text-xs">
                              <div>
                                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Rental Dates</span>
                                <span className="font-medium text-slate-700">
                                  {formatDate(trip.startDate)} → {formatDate(trip.endDate)}
                                </span>
                              </div>

                              <div>
                                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Pickup Location</span>
                                <span className="font-medium text-slate-700 truncate block">
                                  {trip.pickupLocation}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between pt-2 border-t border-slate-50 text-[11px]">
                              <span className="font-mono text-slate-400">ID: {trip.visualId || trip.id}</span>
                              <span className={`font-semibold ${
                                trip.paymentStatus === 'paid' ? 'text-emerald-700' : (trip.paymentStatus === 'refunded' ? 'text-blue-700' : 'text-amber-700')
                              }`}>
                                Payment: {trip.paymentStatus?.toUpperCase()}
                              </span>
                            </div>

                            {trip.status === 'cancelled' && trip.cancellationReason && (
                              <div className="p-2 bg-rose-50 rounded-xl text-xs text-rose-700 border border-rose-100">
                                Reason: {trip.cancellationReason}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <EmptyState
                        title="No trips found"
                        description={tripSearch || tripStatusFilter ? "No rental history matching your search query." : "This user has not booked any trips yet."}
                      />
                    )}
                  </div>
                )}

                {/* TAB 3: RENTED CARS */}
                {activeTab === 'cars' && (
                  <div className="space-y-3">
                    {rentedCars.length > 0 ? (
                      rentedCars.map((car, idx) => (
                        <div 
                          key={car.id || idx}
                          className="bg-white rounded-2xl p-4 ring-1 ring-slate-200 shadow-xs flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center space-x-3.5 min-w-0">
                            {car.image ? (
                              <img src={car.image} alt={car.carName} className="w-14 h-14 rounded-xl object-cover shrink-0" />
                            ) : (
                              <div className="w-14 h-14 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                                <Car className="h-7 w-7" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <h4 className="text-sm font-bold text-slate-900 truncate font-display">{car.carName}</h4>
                              <p className="text-xs text-slate-500 font-mono">Reg: {car.registrationNumber}</p>
                              <p className="text-xs text-slate-600 mt-1">
                                Last Rented: <span className="font-medium text-slate-800">{formatDate(car.lastRentedDate)}</span>
                              </p>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 ring-1 ring-blue-200">
                              {car.tripCount} Trip{car.tripCount > 1 ? 's' : ''}
                            </span>
                            <span className="text-sm font-extrabold text-emerald-700 block mt-1.5">
                              {formatINR(car.totalSpent)}
                            </span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <EmptyState
                        title="No cars registered"
                        description="This user has not completed any vehicle rentals yet."
                      />
                    )}
                  </div>
                )}

                {/* TAB 4: REAL ACTIVITY TIMELINE */}
                {activeTab === 'activity' && (
                  <div className="space-y-4">
                    {activityTimeline.length > 0 ? (
                      <div className="relative pl-6 space-y-6 before:absolute before:inset-0 before:left-2 before:w-0.5 before:bg-slate-200">
                        {activityTimeline.map((item, idx) => {
                          const isReg = item.type === 'registration';
                          const isComp = item.type === 'booking_completed';
                          const isCanc = item.type === 'booking_cancelled';
                          const isPay = item.type === 'payment_completed';

                          const iconBg = isReg ? 'bg-blue-600' : (isComp ? 'bg-emerald-600' : (isCanc ? 'bg-rose-600' : (isPay ? 'bg-amber-600' : 'bg-slate-700')));
                          
                          return (
                            <div key={item.id || idx} className="relative group">
                              <div className={`absolute -left-6 top-1 w-4 h-4 rounded-full ${iconBg} ring-4 ring-white flex items-center justify-center shadow-xs`} />
                              <div className="bg-white p-4 rounded-2xl ring-1 ring-slate-200 shadow-xs space-y-1">
                                <div className="flex items-center justify-between">
                                  <h4 className="text-xs font-bold text-slate-900 font-display">{item.title}</h4>
                                  <span className="text-[10px] font-mono text-slate-400">{formatDate(item.timestamp)}</span>
                                </div>
                                <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <EmptyState
                        title="No activity recorded"
                        description="There are no lifecycle events for this user."
                      />
                    )}
                  </div>
                )}
              </>
            )}

          </div>

          {/* Fixed Footer Action Buttons */}
          <div className="bg-white p-4 border-t border-slate-200 flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-2">
              {onEditUser && user && (
                <Button 
                  variant="secondary" 
                  size="sm" 
                  onClick={() => onEditUser(user)}
                >
                  <Edit2 className="h-3.5 w-3.5 mr-1.5" />
                  Edit Profile
                </Button>
              )}
              {onToggleBlockUser && user && (
                <Button
                  variant={user.status === 'active' ? 'danger' : 'primary'}
                  size="sm"
                  onClick={() => onToggleBlockUser(user)}
                >
                  {user.status === 'active' ? (
                    <>
                      <Ban className="h-3.5 w-3.5 mr-1.5" />
                      Block User
                    </>
                  ) : (
                    <>
                      <UserCheck className="h-3.5 w-3.5 mr-1.5" />
                      Activate User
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

export default UserDetailsDrawer;
