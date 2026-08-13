import { useState, useEffect, useMemo, useCallback } from 'react';
import DataTable from '../../components/tables/DataTable';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import FilterDropdown from '../../components/common/FilterDropdown';
import LineChart from '../../components/charts/LineChart';
import BarChart from '../../components/charts/BarChart';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import ErrorState from '../../components/common/ErrorState';
import reportService from '../../services/reportService';
import { formatINR } from '../../utils/formatters';
import { Calendar, Download, Users, Car, IndianRupee, CheckCircle, X, Printer } from 'lucide-react';

const reportTypeOptions = [
  { value: 'booking', label: 'Booking Volume Report' },
  { value: 'revenue', label: 'Revenue & Payouts Report' },
  { value: 'user', label: 'Customer Growth Report' },
  { value: 'car', label: 'Fleet Onboarding Report' },
  { value: 'document', label: 'Document Verification Report' },
];

const Reports = () => {
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedReportType, setSelectedReportType] = useState('booking');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  useEffect(() => {
    const controller = new AbortController();
    let isMounted = true;

    const fetchReports = async () => {
      // Only show full skeleton on initial mount when reportData is null
      if (!reportData) {
        setLoading(true);
      }
      try {
        const response = await reportService.getReports({ startDate, endDate });
        if (isMounted && response.data) {
          setReportData(response.data);
          setError('');
        }
      } catch {
        if (isMounted && !reportData) setError('Failed to load analytics reports');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchReports();
    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [startDate, endDate]);

  const summary = useMemo(() => {
    return reportData?.summary || {
      totalBookings: 0,
      totalRevenue: 0,
      activeUsers: 0,
      verifiedCars: 0
    };
  }, [reportData]);

  const tableData = useMemo(() => {
    if (!reportData) return [];
    switch (selectedReportType) {
      case 'booking':
        return (reportData.bookingReport || []).map((r, i) => ({
          id: `RPT-BK-${i + 1}`,
          period: r.month,
          type: 'Bookings',
          total: r.bookings,
          completed: r.completed,
          cancelled: r.cancelled
        }));
      case 'revenue':
        return (reportData.revenueReport || []).map((r, i) => ({
          id: `RPT-REV-${i + 1}`,
          period: r.month,
          type: 'Revenue',
          revenue: formatINR(r.revenue),
          refunds: formatINR(r.refunds),
          net: formatINR(r.revenue - r.refunds)
        }));
      case 'user':
        return (reportData.userGrowthReport || []).map((r, i) => ({
          id: `RPT-USR-${i + 1}`,
          period: r.month,
          type: 'User Growth',
          newUsers: r.newUsers
        }));
      case 'car':
        return (reportData.carRegistrationReport || []).map((r, i) => ({
          id: `RPT-CAR-${i + 1}`,
          period: r.month,
          type: 'Car Registrations',
          newCars: r.newCars
        }));
      case 'document':
        return (reportData.documentVerificationReport || []).map((r, i) => ({
          id: `RPT-DOC-${i + 1}`,
          docType: r.type,
          verified: r.verified,
          pending: r.pending,
          rejected: r.rejected
        }));
      default:
        return [];
    }
  }, [reportData, selectedReportType]);

  const chartData = useMemo(() => {
    if (!reportData) return { lineData: [], barData: [] };
    switch (selectedReportType) {
      case 'booking':
        return {
          lineData: (reportData.bookingReport || []).map(r => ({ month: r.month, value: r.bookings })),
          barData: (reportData.bookingReport || []).map(r => ({ month: r.month, value: r.completed }))
        };
      case 'revenue':
        return {
          lineData: (reportData.revenueReport || []).map(r => ({ month: r.month, value: r.revenue })),
          barData: (reportData.revenueReport || []).map(r => ({ month: r.month, value: r.revenue - r.refunds }))
        };
      case 'user':
        return {
          lineData: (reportData.userGrowthReport || []).map(r => ({ month: r.month, value: r.newUsers })),
          barData: (reportData.userGrowthReport || []).map(r => ({ month: r.month, value: r.newUsers }))
        };
      default:
        return {
          lineData: (reportData.carRegistrationReport || []).map(r => ({ month: r.month, value: r.newCars })),
          barData: (reportData.carRegistrationReport || []).map(r => ({ month: r.month, value: r.newCars }))
        };
    }
  }, [reportData, selectedReportType]);

  const isRevenue = selectedReportType === 'revenue';

  const trendLineConfig = useMemo(() => [
    { dataKey: 'value', name: isRevenue ? 'Gross Revenue (₹)' : 'Volume / Metric', color: '#2563EB' }
  ], [isRevenue]);

  const overviewBarConfig = useMemo(() => [
    { dataKey: 'value', name: isRevenue ? 'Net Earnings (₹)' : 'Completed Volume', color: '#10B981' }
  ], [isRevenue]);

  const columns = useMemo(() => {
    switch (selectedReportType) {
      case 'booking':
        return [
          { header: 'Period', accessor: 'period' },
          { header: 'Metric', accessor: 'type' },
          { header: 'Total Bookings', accessor: 'total' },
          { header: 'Completed', accessor: 'completed' },
          { header: 'Cancelled', accessor: 'cancelled' },
        ];
      case 'revenue':
        return [
          { header: 'Period', accessor: 'period' },
          { header: 'Category', accessor: 'type' },
          { header: 'Gross Revenue', accessor: 'revenue' },
          { header: 'Refunds', accessor: 'refunds' },
          { header: 'Net Settlement', accessor: 'net' },
        ];
      case 'user':
        return [
          { header: 'Period', accessor: 'period' },
          { header: 'Category', accessor: 'type' },
          { header: 'New Customers', accessor: 'newUsers' },
        ];
      case 'car':
        return [
          { header: 'Period', accessor: 'period' },
          { header: 'Category', accessor: 'type' },
          { header: 'New Fleet Onboarded', accessor: 'newCars' },
        ];
      case 'document':
        return [
          { header: 'Document Type', accessor: 'docType' },
          { header: 'Verified', accessor: 'verified' },
          { header: 'Pending Review', accessor: 'pending' },
          { header: 'Rejected', accessor: 'rejected' },
        ];
      default:
        return [];
    }
  }, [selectedReportType]);

  const handleExportCSV = useCallback(() => {
    if (!tableData || tableData.length === 0) {
      showToast('No report data available to export');
      return;
    }

    const headers = columns.map(col => col.header);
    const rows = tableData.map(row =>
      columns.map(col => {
        const val = row[col.accessor] !== undefined ? row[col.accessor] : '';
        return `"${String(val).replace(/"/g, '""')}"`;
      })
    );

    const csvString = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const filename = `${selectedReportType}_report_${startDate || 'all'}_to_${endDate || 'all'}.csv`;

    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast(`Downloaded CSV: ${filename}`);
  }, [tableData, columns, selectedReportType, startDate, endDate]);

  const handleExportPDF = useCallback(() => {
    if (!tableData || tableData.length === 0) {
      showToast('No report data available to export');
      return;
    }

    const reportTitle = reportTypeOptions.find(o => o.value === selectedReportType)?.label || 'Analytics Report';
    const dateRangeText = startDate || endDate
      ? `Date Range: ${startDate || 'Start'} to ${endDate || 'End'}`
      : 'Date Range: All Time';

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      showToast('Please allow popups to export printable PDF');
      return;
    }

    const headersHtml = columns.map(c => `<th style="border: 1px solid #cbd5e1; padding: 8px; text-align: left; background-color: #f8fafc; font-size: 12px; text-transform: uppercase;">${c.header}</th>`).join('');
    const rowsHtml = tableData.map(r => `
      <tr>
        ${columns.map(c => `<td style="border: 1px solid #cbd5e1; padding: 8px; font-size: 13px;">${r[c.accessor] !== undefined ? r[c.accessor] : ''}</td>`).join('')}
      </tr>
    `).join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${reportTitle}</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; padding: 24px; color: #0f172a; }
            h1 { margin-bottom: 4px; font-size: 22px; }
            p { margin-top: 0; color: #64748b; font-size: 14px; }
            table { width: 100%; border-collapse: collapse; margin-top: 16px; }
            .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 16px 0; }
            .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; }
            .card-title { font-size: 11px; color: #64748b; text-transform: uppercase; }
            .card-val { font-size: 18px; font-weight: bold; margin-top: 4px; }
          </style>
        </head>
        <body>
          <h1>${reportTitle}</h1>
          <p>${dateRangeText} | Generated on ${new Date().toLocaleDateString('en-IN')}</p>

          <div class="summary">
            <div class="card"><div class="card-title">Total Bookings</div><div class="card-val">${summary.totalBookings}</div></div>
            <div class="card"><div class="card-title">Total Revenue</div><div class="card-val">${formatINR(summary.totalRevenue)}</div></div>
            <div class="card"><div class="card-title">Active Customers</div><div class="card-val">${summary.activeUsers}</div></div>
            <div class="card"><div class="card-title">Verified Vehicles</div><div class="card-val">${summary.verifiedCars}</div></div>
          </div>

          <table>
            <thead><tr>${headersHtml}</tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();

    showToast(`Opened printable ${reportTitle}`);
  }, [tableData, columns, selectedReportType, startDate, endDate, summary]);

  const clearDates = useCallback(() => {
    setStartDate('');
    setEndDate('');
  }, []);

  if (loading && !reportData) {
    return (
      <div className="space-y-6">
        <div>
          <div className="h-8 bg-slate-100 rounded-lg w-40"></div>
          <div className="h-4 bg-slate-100 rounded w-64 mt-2"></div>
        </div>
        <LoadingSkeleton type="statgrid" />
        <LoadingSkeleton type="chart" />
        <LoadingSkeleton type="table" />
      </div>
    );
  }

  if (error && !reportData) {
    return (
      <ErrorState
        title="Failed to load analytics reports"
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
          <CheckCircle className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold font-display text-slate-900">Analytics & Reports</h1>
          <p className="text-sm text-slate-500 mt-1">Cross-platform business analytics, revenue reports, and KPIs in INR (₹).</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={handleExportCSV}>
            <Download className="h-4 w-4 mr-1.5" />
            Export CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={handleExportPDF}>
            <Printer className="h-4 w-4 mr-1.5" />
            Print / PDF
          </Button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Bookings"
          value={summary.totalBookings.toLocaleString('en-IN')}
          icon={Calendar}
          accentColor="blue"
        />
        <StatCard
          title="Gross Platform Revenue"
          value={formatINR(summary.totalRevenue)}
          icon={IndianRupee}
          accentColor="emerald"
        />
        <StatCard
          title="Active Customers"
          value={summary.activeUsers.toLocaleString('en-IN')}
          icon={Users}
          accentColor="teal"
        />
        <StatCard
          title="Verified Vehicles"
          value={summary.verifiedCars.toLocaleString('en-IN')}
          icon={Car}
          accentColor="indigo"
        />
      </div>

      {/* Filter and Date Range Card */}
      <Card className="bg-white rounded-2xl ring-1 ring-slate-200 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
          <div>
            <FilterDropdown
              label="Select Dataset"
              options={reportTypeOptions}
              value={selectedReportType}
              onChange={setSelectedReportType}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>
          <div>
            {(startDate || endDate) && (
              <Button variant="ghost" size="sm" onClick={clearDates} className="w-full py-2.5 text-slate-600 hover:text-slate-900 border border-slate-200">
                <X className="h-4 w-4 mr-1.5" />
                Clear Dates
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Analytics Visualizations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Volume Trend Analysis" subtitle="Performance over time">
          <LineChart
            data={chartData.lineData}
            xAxisKey="month"
            series={trendLineConfig}
            height={280}
          />
        </Card>
        <Card title="Settlements & Net Metric" subtitle="Breakdown of volume">
          <BarChart
            data={chartData.barData}
            xAxisKey="month"
            series={overviewBarConfig}
            height={280}
          />
        </Card>
      </div>

      {/* Tabular Data Breakdown */}
      <div className="bg-white rounded-2xl ring-1 ring-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-base font-semibold font-display text-slate-900">
            {reportTypeOptions.find(o => o.value === selectedReportType)?.label} Ledger
          </h3>
          {(startDate || endDate) && (
            <span className="text-xs font-medium text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
              Filtered: {startDate || 'Start'} to {endDate || 'End'}
            </span>
          )}
        </div>
        <DataTable
          data={tableData}
          columns={columns}
          searchable={true}
          pagination={true}
          pageSize={10}
        />
      </div>
    </div>
  );
};

export default Reports;
