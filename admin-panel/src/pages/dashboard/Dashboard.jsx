import { useState, useEffect, useMemo, memo } from 'react';
import { Link } from 'react-router-dom';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import LineChart from '../../components/charts/LineChart';
import BarChart from '../../components/charts/BarChart';
import dashboardService from '../../services/dashboardService';
import { formatINR, formatINRCompact } from '../../utils/formatters';
import { 
  Users, UserCircle, Car, FileText, Calendar, 
  CheckCircle, XCircle, Clock, Download, 
  IndianRupee, ShieldCheck 
} from 'lucide-react';

const Dashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    let isMounted = true;

    const loadStats = async () => {
      try {
        const res = await dashboardService.getDashboardStats({  });
        if (isMounted && res.data) {
          setDashboardData(res.data);
        }
      } catch {
        // Fallback handled in service
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadStats();
    return () => {
      isMounted = false;
      controller.abort();
    };
  }, []);

  const stats = {
    totalUsers: 0,
    totalHosts: 0,
    totalCars: 0,
    pendingCarApprovals: 0,
    pendingDocumentVerification: 0,
    activeBookings: 0,
    completedBookings: 0,
    cancelledBookings: 0,
    totalRevenue: 0,
    ...(dashboardData?.stats || {})
  };

  const bookingTrends = dashboardData?.bookingTrends || [];
  const userGrowth = dashboardData?.userGrowth || [];
  const carRegistration = dashboardData?.carRegistration || [];

  const bookingLineSeries = useMemo(() => [
    { key: 'bookings', name: 'Monthly Bookings', color: '#f59e0b' }
  ], []);

  const revenueBarSeries = useMemo(() => [
    { key: 'revenue', name: 'Gross Revenue (₹ INR)', color: '#059669' }
  ], []);

  const userGrowthSeries = useMemo(() => [
    { key: 'users', name: 'Customer Registrations', color: '#0d9488' }
  ], []);

  const carRegSeries = useMemo(() => [
    { key: 'cars', name: 'Vehicle Onboardings', color: '#6366f1' }
  ], []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-slate-100 rounded w-48 animate-pulse"></div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-28 bg-slate-100 rounded-2xl animate-pulse"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">Platform Overview</span>
          <h1 className="text-2xl font-bold font-display text-slate-900 mt-0.5">Welcome back, Admin</h1>
          <p className="text-sm text-slate-500 mt-1">Real-time performance metrics, reservations, and compliance status.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/reports">
            <Button variant="secondary">
              <Download className="h-4 w-4 mr-2" />
              Download Report
            </Button>
          </Link>
          <Link to="/cars">
            <Button variant="primary">
              <Car className="h-4 w-4 mr-2" />
              Manage Inventory
            </Button>
          </Link>
        </div>
      </div>

      {/* Main KPI Stat Cards in INR */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Users"
          value={stats.totalUsers.toLocaleString('en-IN')}
          icon={Users}
          accentColor="slate"
        />
        <StatCard
          title="Total Fleet"
          value={stats.totalCars.toLocaleString('en-IN')}
          icon={Car}
          accentColor="indigo"
        />
        <StatCard
          title="Pending Documents"
          value={stats.pendingDocumentVerification}
          icon={FileText}
          accentColor="rose"
        />
        <StatCard
          title="Gross Platform Revenue"
          value={formatINR(stats.totalRevenue)}
          icon={IndianRupee}
          accentColor="emerald"
        />
      </div>

      {/* Secondary Operational Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Pending Car Approvals</p>
            <p className="text-xl font-bold font-display text-blue-600 mt-1">{stats.pendingCarApprovals}</p>
          </div>
          <Clock className="h-8 w-8 text-blue-400/60" />
        </div>
        <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Active Bookings</p>
            <p className="text-xl font-bold font-display text-teal-600 mt-1">{stats.activeBookings}</p>
          </div>
          <Calendar className="h-8 w-8 text-teal-400/60" />
        </div>
        <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Completed Trips</p>
            <p className="text-xl font-bold font-display text-emerald-600 mt-1">{stats.completedBookings}</p>
          </div>
          <CheckCircle className="h-8 w-8 text-emerald-400/60" />
        </div>
        <div className="bg-white rounded-2xl ring-1 ring-slate-200 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Cancelled Trips</p>
            <p className="text-xl font-bold font-display text-rose-600 mt-1">{stats.cancelledBookings}</p>
          </div>
          <XCircle className="h-8 w-8 text-rose-400/60" />
        </div>
      </div>

      {/* Quick Action Navigation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/documents" className="block group">
          <Card className="hover:shadow-md hover:border-blue-300 transition-all duration-150 p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 group-hover:bg-blue-500 group-hover:text-white transition-colors">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold font-display text-slate-900 truncate">Review Documents</p>
                <p className="text-xs text-slate-500 truncate">Verification queue</p>
              </div>
            </div>
          </Card>
        </Link>

        <Link to="/cars" className="block group">
          <Card className="hover:shadow-md hover:border-amber-300 transition-all duration-150 p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-teal-50 text-teal-600 group-hover:bg-teal-600 group-hover:text-white transition-colors">
                <Car className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold font-display text-slate-900 truncate">Approve Cars</p>
                <p className="text-xs text-slate-500 truncate">Approval queue</p>
              </div>
            </div>
          </Card>
        </Link>

        <Link to="/bookings" className="block group">
          <Card className="hover:shadow-md hover:border-amber-300 transition-all duration-150 p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <Calendar className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold font-display text-slate-900 truncate">View Bookings</p>
                <p className="text-xs text-slate-500 truncate">All reservations</p>
              </div>
            </div>
          </Card>
        </Link>

        <Link to="/users" className="block group">
          <Card className="hover:shadow-md hover:border-amber-300 transition-all duration-150 p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600 group-hover:bg-rose-600 group-hover:text-white transition-colors">
                <Users className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold font-display text-slate-900 truncate">Manage Users</p>
                <p className="text-xs text-slate-500 truncate">Customer directory</p>
              </div>
            </div>
          </Card>
        </Link>
      </div>

      {/* Primary Analytics Charts (Revenue in INR) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold font-display text-slate-900">Bookings Trend</h2>
              <p className="text-xs text-slate-500">Monthly reservation volume</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700">
              6 Months
            </span>
          </div>
          <LineChart data={bookingTrends} dataKey="month" series={bookingLineSeries} height={260} />
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold font-display text-slate-900">Revenue Analysis (₹ INR)</h2>
              <p className="text-xs text-slate-500">Monthly gross earnings in Indian Rupees</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700">
              ₹ INR
            </span>
          </div>
          <BarChart 
            data={bookingTrends} 
            dataKey="month" 
            series={revenueBarSeries} 
            height={260} 
            valueFormatter={(v) => formatINRCompact(v)}
          />
        </Card>
      </div>

      {/* Secondary Charts: Growth and Fleet Onboarding */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold font-display text-slate-900">Customer Growth</h2>
              <p className="text-xs text-slate-500">New user registrations per month</p>
            </div>
          </div>
          <LineChart data={userGrowth} dataKey="month" series={userGrowthSeries} height={220} />
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold font-display text-slate-900">Car Registration Trends</h2>
              <p className="text-xs text-slate-500">New vehicle listings approved per month</p>
            </div>
          </div>
          <BarChart data={carRegistration} dataKey="month" series={carRegSeries} height={220} />
        </Card>
      </div>
    </div>
  );
};

export default memo(Dashboard);
