import { useState, useEffect, useMemo, useCallback, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable from '../../components/tables/DataTable';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import FilterDropdown from '../../components/common/FilterDropdown';
import SearchInput from '../../components/common/SearchInput';
import ScoreGauge from '../../components/common/ScoreGauge';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import Card from '../../components/common/Card';
import documentService from '../../services/documentService';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDate } from '../../utils/formatters';
import { FileText, Clock, CheckCircle, XCircle, AlertCircle, Eye, Calendar, Filter, FileDown, FilePlus, X } from 'lucide-react';

const documentTypeOptions = [
  { value: '', label: 'All Document Types' },
  { value: 'RC', label: 'RC' },
  { value: 'Insurance', label: 'Insurance' },
  { value: 'FC', label: 'FC' },
  { value: 'PUC', label: 'PUC' },
  { value: 'Permit', label: 'Permit' },
  { value: 'Other', label: 'Other' },
];

const statusOptions = [
  { value: '', label: 'All Status' },
  { value: 'pending', label: 'Pending' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'verified', label: 'Verified' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'expired', label: 'Expired' },
];

const dateFilterOptions = [
  { value: '', label: 'All Dates' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
];

const expiryFilterOptions = [
  { value: '', label: 'All Expiries' },
  { value: 'exp30d', label: 'Expires in 30d' },
  { value: 'expired', label: 'Expired' },
];

const getScoreColorClass = (score) => {
  if (score >= 80) return 'text-emerald-600';
  if (score >= 50) return 'text-amber-600';
  return 'text-rose-600';
};

const DocumentVerification = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [documentTypeFilter, setDocumentTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [expiryFilter, setExpiryFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    let isMounted = true;

    const fetchDocuments = async () => {
      try {
        const response = await documentService.getAllDocuments({  });
        if (isMounted) {
          setDocuments(response.data || response || []);
          setError('');
        }
      } catch {
        if (isMounted) setError('Failed to load documents');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchDocuments();
    return () => {
      isMounted = false;
      controller.abort();
    };
  }, []);

  const handleViewDetails = useCallback((doc) => {
    navigate(`/documents/${doc.id}`);
  }, [navigate]);

  const filteredDocuments = useMemo(() => {
    const q = debouncedSearch.toLowerCase();
    return documents.filter(doc => {
      const type = doc.document_type || doc.type || '';
      const st = doc.status || '';
      const matchesType = !documentTypeFilter || type === documentTypeFilter;
      const matchesStatus = !statusFilter || st === statusFilter;
      if (!matchesType || !matchesStatus) return false;

      if (q) {
        const vehicle = (doc.vehicle_name || doc.vehicleId || '').toLowerCase();
        const reg = (doc.reg_number || doc.registrationNumber || '').toLowerCase();
        const owner = (doc.owner_name || doc.owner || '').toLowerCase();
        if (!vehicle.includes(q) && !reg.includes(q) && !owner.includes(q) && !type.toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [documents, documentTypeFilter, statusFilter, debouncedSearch]);

  const stats = useMemo(() => {
    let total = documents.length;
    let pending = 0;
    let underReview = 0;
    let verified = 0;
    let rejected = 0;
    let expired = 0;

    for (let i = 0; i < total; i++) {
      const st = documents[i].status;
      if (st === 'pending') pending++;
      else if (st === 'under_review') underReview++;
      else if (st === 'verified') verified++;
      else if (st === 'rejected') rejected++;
      else if (st === 'expired') expired++;
    }

    return { total, pending, underReview, verified, rejected, expired };
  }, [documents]);

  const columns = useMemo(() => [
    { 
      header: 'Document Type', 
      render: (doc) => (
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-amber-500 shrink-0" />
          <span className="font-semibold text-sm text-slate-900">{doc.document_type || doc.type}</span>
        </div>
      )
    },
    { 
      header: 'Vehicle & Reg#', 
      render: (doc) => (
        <div>
          <p className="text-sm font-medium text-slate-900">{doc.vehicle_name || 'Vehicle'}</p>
          <p className="text-xs font-mono text-slate-500">{doc.reg_number || doc.registrationNumber || '—'}</p>
        </div>
      )
    },
    { 
      header: 'Owner', 
      render: (doc) => (
        <div>
          <p className="text-sm text-slate-900">{doc.owner_name || doc.owner || '—'}</p>
          <p className="text-xs text-slate-500">{doc.owner_email || '—'}</p>
        </div>
      )
    },
    { header: 'Uploaded', render: (doc) => formatDate(doc.uploaded_date || doc.uploadedDate) },
    { header: 'Expiry Date', render: (doc) => formatDate(doc.expiry_date || doc.expiryDate) },
    { 
      header: 'AI Trust Score', 
      render: (doc) => {
        const score = doc.verification_score || doc.aiScore || 85;
        return (
          <div className="flex items-center gap-2">
            <ScoreGauge value={score} size="sm" showLabel={true} />
            <span className={`text-sm font-semibold ${getScoreColorClass(score)}`}>
              {Math.round(score)}%
            </span>
          </div>
        );
      }
    },
    { 
      header: 'Status', 
      render: (doc) => <StatusBadge status={doc.status} />
    },
    {
      header: 'Actions',
      render: (doc) => (
        <div className="flex items-center gap-1.5">
          <Button variant="primary" size="sm" onClick={() => handleViewDetails(doc)}>
            Review
          </Button>
          <Button variant="ghost" size="sm" onClick={() => handleViewDetails(doc)} title="Quick inspect">
            <Eye className="h-4 w-4" />
          </Button>
        </div>
      )
    }
  ], [handleViewDetails]);

  const clearAllFilters = useCallback(() => {
    setSearchTerm('');
    setDocumentTypeFilter('');
    setStatusFilter('');
    setDateFilter('');
    setExpiryFilter('');
  }, []);

  const activeFilters = useMemo(() => {
    const list = [];
    if (searchTerm) list.push({ key: 'search', label: `Search: "${searchTerm}"`, clear: () => setSearchTerm('') });
    if (documentTypeFilter) list.push({ key: 'type', label: `Type: ${documentTypeFilter}`, clear: () => setDocumentTypeFilter('') });
    if (statusFilter) list.push({ key: 'status', label: `Status: ${statusFilter}`, clear: () => setStatusFilter('') });
    if (dateFilter) list.push({ key: 'date', label: `Date: ${dateFilter}`, clear: () => setDateFilter('') });
    return list;
  }, [searchTerm, documentTypeFilter, statusFilter, dateFilter]);

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="space-y-2 mb-6 animate-pulse">
          <div className="h-8 bg-slate-100 rounded w-64"></div>
          <div className="h-4 bg-slate-100 rounded w-96"></div>
        </div>
        <LoadingSkeleton type="statgrid" count={6} />
        <LoadingSkeleton type="table" />
      </div>
    );
  }

  if (error && documents.length === 0) {
    return (
      <div className="p-6">
        <ErrorState 
          title="Failed to load documents" 
          message={error} 
          onRetry={() => window.location.reload()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold font-display text-slate-900">Document Verification</h1>
          <p className="text-sm text-slate-500 mt-1">Review vehicle registration, insurance, and permit documents with AI assistance.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="md">
            <FileDown className="h-4 w-4 mr-1.5" />
            Export Queue
          </Button>
          <Button variant="primary" size="md">
            <FilePlus className="h-4 w-4 mr-1.5" />
            Manual Review
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5 mb-6">
        <StatCard title="Total" value={stats.total} icon={FileText} accentColor="slate" />
        <StatCard 
          title="Pending" 
          value={stats.pending} 
          icon={Clock} 
          accentColor="amber"
          className="relative overflow-hidden"
        >
          {stats.pending > 0 && (
            <div className="mt-2 inline-flex items-center px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-semibold">
              {stats.pending} pending
            </div>
          )}
        </StatCard>
        <StatCard 
          title="Under Review" 
          value={stats.underReview} 
          icon={AlertCircle} 
          accentColor="amber"
        />
        <StatCard title="Verified" value={stats.verified} icon={CheckCircle} accentColor="emerald" />
        <StatCard title="Rejected" value={stats.rejected} icon={XCircle} accentColor="rose" />
        <StatCard title="Expired" value={stats.expired} icon={Calendar} accentColor="rose" />
      </div>

      <Card className="p-4 mb-5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5 lg:col-span-4">
            <SearchInput 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onClear={() => setSearchTerm('')}
              placeholder="Search vehicle, owner, reg..."
            />
          </div>
          <div className="md:col-span-3 lg:col-span-2">
            <FilterDropdown 
              label="Document Type"
              options={documentTypeOptions}
              value={documentTypeFilter}
              onChange={setDocumentTypeFilter}
            />
          </div>
          <div className="md:col-span-3 lg:col-span-2">
            <FilterDropdown 
              label="Review Status"
              options={statusOptions}
              value={statusFilter}
              onChange={setStatusFilter}
            />
          </div>
          <div className="md:col-span-3 lg:col-span-2">
            <FilterDropdown 
              label="Upload Date"
              options={dateFilterOptions}
              value={dateFilter}
              onChange={setDateFilter}
            />
          </div>
          <div className="md:col-span-3 lg:col-span-2">
            <FilterDropdown 
              label="Expiry Window"
              options={expiryFilterOptions}
              value={expiryFilter}
              onChange={setExpiryFilter}
            />
          </div>
        </div>

        {activeFilters.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-slate-100">
            <Filter className="h-4 w-4 text-slate-400 mr-1" />
            <span className="text-xs text-slate-500 font-medium mr-1">Active filters:</span>
            {activeFilters.map((f) => (
              <button
                key={f.key}
                onClick={f.clear}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 ring-1 ring-amber-200 text-xs font-medium hover:bg-amber-100 transition-colors"
              >
                {f.label}
                <X className="h-3 w-3" />
              </button>
            ))}
            {activeFilters.length > 1 && (
              <button
                onClick={clearAllFilters}
                className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-50 text-slate-600 ring-1 ring-slate-200 text-xs font-medium hover:bg-slate-100 transition-colors ml-1"
              >
                Clear all
              </button>
            )}
          </div>
        )}
      </Card>

      {filteredDocuments.length === 0 ? (
        <EmptyState 
          icon={<FileText className="h-16 w-16 text-slate-400" />}
          title="Document queue clear"
          description="No documents match the active filters. Try removing filter chips above."
          action={
            <Button variant="primary" onClick={clearAllFilters}>
              Clear all filters
            </Button>
          }
        />
      ) : (
        <DataTable 
          data={filteredDocuments} 
          columns={columns} 
          searchable={false}
          pagination={true}
          pageSize={10}
          emptyMessage="No documents found matching your filters."
        />
      )}
    </div>
  );
};

export default memo(DocumentVerification);
