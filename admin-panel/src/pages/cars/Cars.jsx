import { useState, useEffect, useMemo, useCallback, memo } from 'react';
import ConfirmDialog from '../../components/modals/ConfirmDialog';
import Modal from '../../components/modals/Modal';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import FilterDropdown from '../../components/common/FilterDropdown';
import SearchInput from '../../components/common/SearchInput';
import Card from '../../components/common/Card';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import carService from '../../services/carService';
import { useDebounce } from '../../hooks/useDebounce';
import { formatINR } from '../../utils/formatters';
import { 
  Car, CheckCircle, XCircle, Clock, MapPin, 
  Eye, UserCircle, X, Plus, Edit2, Trash2, 
  FileText, Fuel 
} from 'lucide-react';

const getInitials = (name) => {
  if (!name) return '??';
  return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
};

// Memoized Car Card Component with INR formatting and fast actions
const CarCard = memo(({ car, onView, onEdit, onDelete, onApprove, onReject }) => {
  const approvalStatus = car.approval_status || car.approvalStatus || 'pending';
  const availabilityStatus = car.availability_status || car.availability || 'available';
  const imageUrl = car.image_url || car.image || null;
  const brandName = car.brand || car.make || '';
  const modelName = car.model || '';
  const title = car.name || `${brandName} ${modelName}`.trim() || 'Vehicle';
  const regNumber = car.registrationNumber || car.reg_number || car.registration_number || '—';
  const location = car.location || car.city || '—';
  const price = car.price_per_day || car.pricePerDay || car.daily_rate || 0;
  const ownerName = car.owner || car.owner_name || car.host_name || 'Verified Host';

  return (
    <Card padding="p-0" className="overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow duration-150 group">
      <div>
        <div className="relative h-48 bg-slate-100 overflow-hidden">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={title}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                if (e.currentTarget.nextSibling) {
                  e.currentTarget.nextSibling.style.display = 'flex';
                }
              }}
            />
          ) : null}
          <div
            className={`w-full h-full absolute inset-0 bg-gradient-to-br from-slate-200 to-slate-100 items-center justify-center ${imageUrl ? 'hidden' : 'flex'}`}
          >
            <Car className="h-12 w-12 text-slate-400" />
          </div>
          <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
            <StatusBadge status={approvalStatus} size="sm" />
            <StatusBadge status={availabilityStatus} size="sm" />
          </div>
        </div>

        <div className="p-4">
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="text-base font-semibold font-display text-slate-900 truncate" title={title}>{title}</h3>
            <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-lg shrink-0">
              {formatINR(price)}/day
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-3 truncate">{brandName} · {modelName}</p>

          <div className="grid grid-cols-2 gap-y-2 text-xs">
            <div className="flex items-center gap-1.5 text-slate-600 truncate">
              <Car className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span className="font-mono truncate">{regNumber}</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-600 truncate">
              <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{location}</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-600 truncate">
              <Fuel className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span>{car.fuelType || 'Petrol'}</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-600 truncate">
              <UserCircle className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{ownerName}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between p-3.5 pt-3 border-t border-slate-100 bg-slate-50/50">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => onView(car)} title="View Details">
            <Eye className="h-4 w-4 mr-1" />
            Details
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onEdit(car)} title="Edit Vehicle">
            <Edit2 className="h-3.5 w-3.5 text-slate-600" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onDelete(car)} title="Delete Vehicle">
            <Trash2 className="h-3.5 w-3.5 text-rose-500" />
          </Button>
        </div>

        {approvalStatus === 'pending' ? (
          <div className="flex gap-1">
            <Button variant="primary" size="sm" onClick={() => onApprove(car)}>
              <CheckCircle className="h-3.5 w-3.5 mr-1" />
              Approve
            </Button>
            <Button variant="danger" size="sm" onClick={() => onReject(car)}>
              <XCircle className="h-3.5 w-3.5 mr-1" />
              Reject
            </Button>
          </div>
        ) : (
          <StatusBadge status={approvalStatus} size="sm" />
        )}
      </div>
    </Card>
  );
});
CarCard.displayName = 'CarCard';

const Cars = () => {
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Dialog & Modal States
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [selectedCar, setSelectedCar] = useState(null);
  const [actionType, setActionType] = useState('');
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showFormModal, setShowFormModal] = useState(false);
  const [formMode, setFormMode] = useState('add');
  const [toastMessage, setToastMessage] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    brand: '',
    model: '',
    year: 2024,
    registrationNumber: '',
    vin: '',
    pricePerDay: 3500,
    seats: 5,
    transmission: 'Automatic',
    fuelType: 'Petrol',
    location: 'Mumbai, Maharashtra',
    owner: 'Rajesh Kulkarni',
    image: ''
  });

  // Filter States
  const [statusFilter, setStatusFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 9;

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  useEffect(() => {
    const controller = new AbortController();
    let isMounted = true;

    const fetchCars = async () => {
      try {
        const response = await carService.getAllCars({  });
        if (isMounted) {
          setCars(response.data || []);
          setError('');
        }
      } catch {
        if (isMounted) setError('Failed to load cars');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchCars();
    return () => {
      isMounted = false;
      controller.abort();
    };
  }, []);

  const handleOpenAddModal = useCallback(() => {
    setFormMode('add');
    setFormData({
      name: '',
      brand: '',
      model: '',
      year: 2024,
      registrationNumber: '',
      vin: '',
      pricePerDay: 3500,
      seats: 5,
      transmission: 'Automatic',
      fuelType: 'Petrol',
      location: 'Mumbai, Maharashtra',
      owner: 'Verified Host',
      image: ''
    });
    setShowFormModal(true);
  }, []);

  const handleOpenEditModal = useCallback((car) => {
    setFormMode('edit');
    setSelectedCar(car);
    setFormData({
      name: car.name || '',
      brand: car.brand || car.make || '',
      model: car.model || '',
      year: car.year || 2024,
      registrationNumber: car.registrationNumber || car.reg_number || '',
      vin: car.vin || '',
      pricePerDay: car.pricePerDay || car.price_per_day || 3500,
      seats: car.seats || 5,
      transmission: car.transmission || 'Automatic',
      fuelType: car.fuelType || 'Petrol',
      location: car.location || 'Mumbai, Maharashtra',
      owner: car.owner || car.owner_name || 'Verified Host',
      image: car.image || car.image_url || ''
    });
    setShowFormModal(true);
  }, []);

  const handleFormSubmit = useCallback(async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.registrationNumber) return;

    // Map location string (e.g., "Mumbai, Maharashtra") to city, state, and pickupLocation
    const city = formData.location ? formData.location.split(',')[0].trim() : 'Mumbai';
    const state = formData.location && formData.location.includes(',') ? formData.location.split(',')[1].trim() : 'Maharashtra';

    const mappedData = {
      ...formData,
      brand: formData.brand,
      model: formData.model || formData.name.replace(new RegExp(`^${formData.brand}\\s*`, 'i'), '').trim() || formData.name,
      pickupLocation: formData.location,
      city,
      state,
      images: formData.image ? [formData.image] : [],
      year: Number(formData.year)
    };

    if (formMode === 'add') {
      const res = await carService.createCar(mappedData);
      if (res.data) {
        setCars(prev => [res.data, ...prev]);
        showToast('Vehicle listing added successfully');
      }
    } else if (formMode === 'edit' && selectedCar) {
      await carService.updateCar(selectedCar.id, mappedData);
      setCars(prev => prev.map(c => c.id === selectedCar.id ? { ...c, ...mappedData } : c));
      showToast('Vehicle details updated successfully');
    }
    setShowFormModal(false);
    setSelectedCar(null);
  }, [formData, formMode, selectedCar]);

  const handleDelete = useCallback((car) => {
    setSelectedCar(car);
    setActionType('delete');
    setShowConfirmDialog(true);
  }, []);

  const handleApprove = useCallback((car) => {
    setSelectedCar(car);
    setActionType('approve');
    setShowConfirmDialog(true);
  }, []);

  const handleReject = useCallback((car) => {
    setSelectedCar(car);
    setActionType('reject');
    setShowConfirmDialog(true);
  }, []);

  const handleViewCar = useCallback((car) => {
    setSelectedCar(car);
    setShowDetailModal(true);
  }, []);

  const handleConfirmAction = useCallback(async (reason) => {
    if (!selectedCar) return;
    const targetId = selectedCar.id;
    const targetType = actionType;

    setShowConfirmDialog(false);

    if (targetType === 'delete') {
      setCars(prev => prev.filter(c => c.id !== targetId));
      await carService.deleteCar(targetId);
      showToast('Vehicle deleted successfully');
    } else if (targetType === 'approve') {
      setCars(prev => prev.map(c => c.id === targetId ? { ...c, approval_status: 'approved', approvalStatus: 'approved' } : c));
      await carService.approveCar(targetId);
      showToast('Vehicle approved for rental listings');
    } else if (targetType === 'reject') {
      setCars(prev => prev.map(c => c.id === targetId ? { ...c, approval_status: 'rejected', approvalStatus: 'rejected', rejectionReason: reason } : c));
      await carService.rejectCar(targetId, reason);
      showToast('Vehicle rejected');
    }
    setSelectedCar(null);
  }, [selectedCar, actionType]);

  const statusOptions = useMemo(() => [
    { value: '', label: 'All Status' },
    { value: 'approved', label: 'Approved' },
    { value: 'pending', label: 'Pending' },
    { value: 'rejected', label: 'Rejected' },
  ], []);

  const availabilityOptions = useMemo(() => [
    { value: '', label: 'All Availability' },
    { value: 'available', label: 'Available' },
    { value: 'rented', label: 'Rented' },
    { value: 'unavailable', label: 'Unavailable' },
  ], []);

  const brands = useMemo(() => {
    const list = [...new Set(cars.map(car => car.brand || car.make).filter(Boolean))];
    return list.map(brand => ({ value: brand, label: brand }));
  }, [cars]);

  const locations = useMemo(() => {
    const list = [...new Set(cars.map(car => car.location || car.city).filter(Boolean))];
    return list.map(location => ({ value: location, label: location }));
  }, [cars]);

  const filteredCars = useMemo(() => {
    const q = debouncedSearchTerm.toLowerCase();
    return cars.filter(car => {
      const appStatus = car.approval_status || car.approvalStatus || 'pending';
      const availStatus = car.availability_status || car.availability || 'available';
      const brand = car.brand || car.make || '';
      const loc = car.location || car.city || '';

      if (statusFilter && appStatus !== statusFilter) return false;
      if (availabilityFilter && availStatus !== availabilityFilter) return false;
      if (brandFilter && brand !== brandFilter) return false;
      if (locationFilter && loc !== locationFilter) return false;
      if (q) {
        const name = (car.name || '').toLowerCase();
        const b = brand.toLowerCase();
        const m = (car.model || '').toLowerCase();
        const reg = (car.reg_number || car.registrationNumber || car.registration_number || '').toLowerCase();
        if (!name.includes(q) && !b.includes(q) && !m.includes(q) && !reg.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [cars, statusFilter, availabilityFilter, brandFilter, locationFilter, debouncedSearchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredCars.length / pageSize));

  const paginatedCars = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCars.slice(start, start + pageSize);
  }, [filteredCars, currentPage, pageSize]);

  const stats = useMemo(() => {
    let total = cars.length;
    let approved = 0;
    let pending = 0;
    let rejected = 0;
    let available = 0;
    let unavailable = 0;

    for (let i = 0; i < total; i++) {
      const c = cars[i];
      const app = c.approval_status || c.approvalStatus;
      const av = c.availability_status || c.availability;
      if (app === 'approved') approved++;
      else if (app === 'pending') pending++;
      else if (app === 'rejected') rejected++;

      if (av === 'available') available++;
      else unavailable++;
    }

    return { total, approved, pending, rejected, available, unavailable };
  }, [cars]);

  const clearAllFilters = useCallback(() => {
    setSearchTerm('');
    setStatusFilter('');
    setAvailabilityFilter('');
    setBrandFilter('');
    setLocationFilter('');
    setCurrentPage(1);
  }, []);

  const activeFilters = useMemo(() => {
    const list = [];
    if (searchTerm) list.push({ label: 'Search', value: searchTerm, clear: () => { setSearchTerm(''); setCurrentPage(1); } });
    if (statusFilter) list.push({ label: 'Approval', value: statusOptions.find(o => o.value === statusFilter)?.label || statusFilter, clear: () => { setStatusFilter(''); setCurrentPage(1); } });
    if (availabilityFilter) list.push({ label: 'Availability', value: availabilityOptions.find(o => o.value === availabilityFilter)?.label || availabilityFilter, clear: () => { setAvailabilityFilter(''); setCurrentPage(1); } });
    if (brandFilter) list.push({ label: 'Brand', value: brandFilter, clear: () => { setBrandFilter(''); setCurrentPage(1); } });
    if (locationFilter) list.push({ label: 'Location', value: locationFilter, clear: () => { setLocationFilter(''); setCurrentPage(1); } });
    return list;
  }, [searchTerm, statusFilter, availabilityFilter, brandFilter, locationFilter, statusOptions, availabilityOptions]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-3">
          <div className="h-7 bg-slate-200 rounded w-24"></div>
          <div className="h-4 bg-slate-200 rounded w-96"></div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3.5">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl ring-1 ring-slate-200 p-4 animate-pulse">
              <div className="h-4 bg-slate-200 rounded w-16 mb-2"></div>
              <div className="h-6 bg-slate-200 rounded w-10"></div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl ring-1 ring-slate-200 h-64 animate-pulse"></div>
          ))}
        </div>
      </div>
    );
  }

  if (error && cars.length === 0) {
    return (
      <div className="p-6">
        <ErrorState
          title="Failed to load vehicles"
          message={error}
          onRetry={() => window.location.reload()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg border border-slate-700 animate-fadeIn flex items-center gap-2">
          <CheckCircle className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold font-display text-slate-900">Cars</h1>
          <p className="text-sm text-slate-500 mt-1">Manage vehicle fleet inventory, review host listings, and manage rates in INR (₹).</p>
        </div>
        <Button variant="primary" onClick={handleOpenAddModal}>
          <Plus className="h-4 w-4 mr-1.5" />
          Add Vehicle
        </Button>
      </div>

      {/* Stat Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <StatCard title="Total Fleet" value={stats.total} icon={Car} accentColor="slate" />
        <StatCard title="Approved" value={stats.approved} icon={CheckCircle} accentColor="emerald" />
        <StatCard title="Pending Review" value={stats.pending} icon={Clock} accentColor="blue" />
        <StatCard title="Rejected" value={stats.rejected} icon={XCircle} accentColor="rose" />
        <StatCard title="Available Now" value={stats.available} icon={CheckCircle} accentColor="teal" />
        <StatCard title="Unavailable" value={stats.unavailable} icon={XCircle} accentColor="rose" />
      </div>

      {/* Filter Toolbar Card */}
      <Card className="bg-white rounded-2xl ring-1 ring-slate-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <SearchInput
              placeholder="Search make, model, reg#..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              onClear={() => { setSearchTerm(''); setCurrentPage(1); }}
            />
          </div>
          <div className="md:col-span-2">
            <FilterDropdown
              label="Status"
              value={statusFilter}
              options={statusOptions}
              onChange={(val) => { setStatusFilter(val); setCurrentPage(1); }}
            />
          </div>
          <div className="md:col-span-2">
            <FilterDropdown
              label="Availability"
              value={availabilityFilter}
              options={availabilityOptions}
              onChange={(val) => { setAvailabilityFilter(val); setCurrentPage(1); }}
            />
          </div>
          <div className="md:col-span-2">
            <FilterDropdown
              label="Brand"
              value={brandFilter}
              options={[{ value: '', label: 'All Brands' }, ...brands]}
              onChange={(val) => { setBrandFilter(val); setCurrentPage(1); }}
            />
          </div>
          <div className="md:col-span-2">
            <FilterDropdown
              label="City"
              value={locationFilter}
              options={[{ value: '', label: 'All Cities' }, ...locations]}
              onChange={(val) => { setLocationFilter(val); setCurrentPage(1); }}
            />
          </div>
        </div>

        {activeFilters.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {activeFilters.map((f, idx) => (
              <span
                key={idx}
                className="rounded-full bg-blue-50 text-blue-700 ring-1 ring-blue-200 text-xs px-3 py-1 inline-flex items-center gap-1.5"
              >
                <span className="font-medium">{f.label}:</span>
                <span>{f.value}</span>
                <button
                  onClick={f.clear}
                  className="ml-0.5 text-blue-600 hover:text-blue-800 transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </Card>

      {/* Grid or Empty State */}
      {filteredCars.length === 0 ? (
        <EmptyState
          icon={<Car className="h-16 w-16 text-slate-400" />}
          title="No vehicles match your filters"
          description="Try clearing one or more filter chips above or add a vehicle."
          action={
            <Button variant="primary" onClick={clearAllFilters}>
              Clear all filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {paginatedCars.map((car) => (
              <CarCard
                key={car.id}
                car={car}
                onView={handleViewCar}
                onEdit={handleOpenEditModal}
                onDelete={handleDelete}
                onApprove={handleApprove}
                onReject={handleReject}
              />
            ))}
          </div>
          <div className="mt-6">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </div>
        </>
      )}

      {/* Add / Edit Vehicle Modal */}
      <Modal
        isOpen={showFormModal}
        onClose={() => { setShowFormModal(false); setSelectedCar(null); }}
        title={formMode === 'add' ? 'Add Vehicle to Fleet' : 'Edit Vehicle Details'}
        size="2xl"
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Vehicle Name / Model Name"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="e.g. Tata Nexon EV Max"
              required
            />
            <Input
              label="Brand / Make"
              value={formData.brand}
              onChange={(e) => setFormData(prev => ({ ...prev, brand: e.target.value, make: e.target.value }))}
              placeholder="e.g. Tata"
              required
            />
            <Input
              label="Registration Number"
              value={formData.registrationNumber}
              onChange={(e) => setFormData(prev => ({ ...prev, registrationNumber: e.target.value, reg_number: e.target.value }))}
              placeholder="e.g. MH-02-EV-4412"
              required
            />
            <Input
              label="Chassis VIN Number"
              value={formData.vin}
              onChange={(e) => setFormData(prev => ({ ...prev, vin: e.target.value }))}
              placeholder="e.g. MAT621982NZ40192"
            />
            <Input
              label="Daily Rental Rate (in ₹ INR)"
              type="number"
              value={formData.pricePerDay}
              onChange={(e) => setFormData(prev => ({ ...prev, pricePerDay: Number(e.target.value), price_per_day: Number(e.target.value) }))}
              placeholder="e.g. 3500"
              required
            />
            <Input
              label="Location / City"
              value={formData.location}
              onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
              placeholder="e.g. Mumbai, Maharashtra"
            />
            <Input
              label="Host / Owner Name"
              value={formData.owner}
              onChange={(e) => setFormData(prev => ({ ...prev, owner: e.target.value, owner_name: e.target.value }))}
              placeholder="e.g. Rajesh Kulkarni"
            />
            <Input
              label="Image URL"
              value={formData.image}
              onChange={(e) => setFormData(prev => ({ ...prev, image: e.target.value, image_url: e.target.value }))}
              placeholder="https://..."
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">Fuel Type</label>
              <select
                value={formData.fuelType}
                onChange={(e) => setFormData(prev => ({ ...prev, fuelType: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="Petrol">Petrol</option>
                <option value="Diesel">Diesel</option>
                <option value="Electric">Electric</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">Transmission</label>
              <select
                value={formData.transmission}
                onChange={(e) => setFormData(prev => ({ ...prev, transmission: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="Automatic">Automatic</option>
                <option value="Manual">Manual</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">Seating</label>
              <select
                value={formData.seats}
                onChange={(e) => setFormData(prev => ({ ...prev, seats: Number(e.target.value) }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value={4}>4 Seater</option>
                <option value={5}>5 Seater</option>
                <option value={7}>7 Seater</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <Button variant="secondary" type="button" onClick={() => setShowFormModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              {formMode === 'add' ? 'Add Vehicle' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={showConfirmDialog}
        onClose={() => setShowConfirmDialog(false)}
        onConfirm={handleConfirmAction}
        title={`${actionType.charAt(0).toUpperCase() + actionType.slice(1)} Vehicle`}
        message={`Are you sure you want to ${actionType} ${selectedCar?.name || 'this car'}?`}
        actionName={actionType.charAt(0).toUpperCase() + actionType.slice(1)}
        showReasonField={actionType === 'reject'}
        variant={actionType === 'reject' || actionType === 'delete' ? 'danger' : 'primary'}
      />

      {/* Car Details Modal */}
      <Modal
        isOpen={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        title="Vehicle Specifications & Documents"
        size="3xl"
      >
        {selectedCar && (
          <div className="-m-5 mb-0">
            <div className="relative h-64 bg-slate-100 overflow-hidden rounded-t-2xl">
              {(selectedCar.image_url || selectedCar.image) ? (
                <img
                  src={selectedCar.image_url || selectedCar.image}
                  alt={selectedCar.name || 'Vehicle'}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    if (e.currentTarget.nextSibling) {
                      e.currentTarget.nextSibling.style.display = 'flex';
                    }
                  }}
                />
              ) : null}
              <div
                className={`w-full h-full absolute inset-0 bg-gradient-to-br from-slate-200 to-slate-100 items-center justify-center ${(selectedCar.image_url || selectedCar.image) ? 'hidden' : 'flex'}`}
              >
                <Car className="h-16 w-16 text-slate-400" />
              </div>
            </div>

            <div className="p-5 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold font-display text-slate-900">{selectedCar.name || 'Vehicle'}</h2>
                  <p className="text-sm text-slate-500 mt-0.5">{selectedCar.brand || selectedCar.make} · {selectedCar.model}</p>
                  <div className="flex gap-2 mt-2">
                    <StatusBadge status={selectedCar.approval_status || selectedCar.approvalStatus || 'pending'} size="md" />
                    <StatusBadge status={selectedCar.availability_status || selectedCar.availability || 'available'} size="md" />
                  </div>
                </div>
                <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 text-blue-800 font-bold w-fit ring-1 ring-blue-200">
                  <span>{formatINR(selectedCar.price_per_day || selectedCar.pricePerDay || 0)} / day</span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <Card padding="p-0">
                  <h3 className="text-sm font-semibold font-display text-slate-900 px-5 py-3 border-b border-slate-100">Vehicle Specs</h3>
                  <div className="p-4 grid grid-cols-2 gap-3">
                    <div className="bg-slate-50 rounded-xl p-3">
                      <p className="text-xs uppercase text-slate-500 font-semibold mb-1">Reg#</p>
                      <p className="text-sm text-slate-900 font-semibold font-mono">{selectedCar.registrationNumber || selectedCar.reg_number || '—'}</p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-3">
                      <p className="text-xs uppercase text-slate-500 font-semibold mb-1">VIN</p>
                      <p className="text-sm text-slate-900 font-semibold font-mono">{selectedCar.vin || '—'}</p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-3">
                      <p className="text-xs uppercase text-slate-500 font-semibold mb-1">Fuel & Transmission</p>
                      <p className="text-sm text-slate-900 font-medium">{selectedCar.fuelType || 'Petrol'} · {selectedCar.transmission || 'Automatic'}</p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-3">
                      <p className="text-xs uppercase text-slate-500 font-semibold mb-1">Seating Capacity</p>
                      <p className="text-sm text-slate-900 font-medium">{selectedCar.seats || 5} Seats</p>
                    </div>
                  </div>
                </Card>

                <Card padding="p-0">
                  <h3 className="text-sm font-semibold font-display text-slate-900 px-5 py-3 border-b border-slate-100">Owner & Location</h3>
                  <div className="p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center text-blue-700 font-bold">
                        {getInitials(selectedCar.owner || selectedCar.owner_name)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-900">{selectedCar.owner || selectedCar.owner_name || selectedCar.owner?.full_name || 'Host'}</p>
                        <p className="text-xs text-slate-500 truncate">{selectedCar.ownerEmail || selectedCar.owner?.email || '—'}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
                      <div>
                        <p className="text-slate-500">Phone</p>
                        <p className="text-slate-900 font-medium">{selectedCar.ownerPhone || selectedCar.owner?.phone_number || selectedCar.owner?.phone || '—'}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Operating City</p>
                        <p className="text-slate-900 font-medium truncate">{selectedCar.location || selectedCar.city || '—'}</p>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>

              {/* Uploaded Documents List */}
              <Card padding="p-0">
                <h3 className="text-sm font-semibold font-display text-slate-900 px-5 py-3 border-b border-slate-100">Uploaded Compliance Documents</h3>
                <div className="p-4 divide-y divide-slate-100 text-xs">
                  {[
                    { name: 'Registration Certificate (RC)', status: 'verified', file: 'rc_certificate.pdf' },
                    { name: 'Comprehensive Insurance Policy', status: 'verified', file: 'insurance_policy.pdf' },
                    { name: 'Pollution Under Control (PUC)', status: 'verified', file: 'puc_certificate.pdf' },
                    { name: 'All-India Tourist Permit (AITP)', status: selectedCar.approvalStatus === 'rejected' ? 'rejected' : 'verified', file: 'permit.pdf' }
                  ].map((doc, idx) => (
                    <div key={idx} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
                      <div className="flex items-center gap-2.5">
                        <FileText className="h-4 w-4 text-amber-500" />
                        <div>
                          <p className="font-medium text-slate-900">{doc.name}</p>
                          <p className="text-[11px] text-slate-400">{doc.file}</p>
                        </div>
                      </div>
                      <StatusBadge status={doc.status} size="sm" />
                    </div>
                  ))}
                </div>
              </Card>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <Button variant="secondary" onClick={() => { setShowDetailModal(false); handleOpenEditModal(selectedCar); }}>
                  <Edit2 className="h-4 w-4 mr-1.5" />
                  Edit Vehicle
                </Button>
                {(selectedCar.approval_status || selectedCar.approvalStatus) === 'pending' && (
                  <>
                    <Button variant="primary" onClick={() => {
                      setShowDetailModal(false);
                      handleApprove(selectedCar);
                    }}>
                      <CheckCircle className="h-4 w-4 mr-1" />
                      Approve
                    </Button>
                    <Button variant="danger" onClick={() => {
                      setShowDetailModal(false);
                      handleReject(selectedCar);
                    }}>
                      <XCircle className="h-4 w-4 mr-1" />
                      Reject
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default memo(Cars);
