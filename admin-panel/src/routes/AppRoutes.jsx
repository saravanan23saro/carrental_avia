import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AdminLayout from '../layouts/AdminLayout';
import LoadingSkeleton from '../components/common/LoadingSkeleton';

// Lazy loading pages for optimal bundle performance
const Login = lazy(() => import('../pages/auth/Login'));
const Dashboard = lazy(() => import('../pages/dashboard/Dashboard'));
const Users = lazy(() => import('../pages/users/Users'));
const Hosts = lazy(() => import('../pages/hosts/Hosts'));
const Cars = lazy(() => import('../pages/cars/Cars'));
const DocumentVerification = lazy(() => import('../pages/documents/DocumentVerification'));
const DocumentDetails = lazy(() => import('../pages/documents/DocumentDetails'));
const Bookings = lazy(() => import('../pages/bookings/Bookings'));
const Payments = lazy(() => import('../pages/payments/Payments'));
const Reports = lazy(() => import('../pages/reports/Reports'));
const Settings = lazy(() => import('../pages/settings/Settings'));
const Policies = lazy(() => import('../pages/policies/Policies'));

const ProtectedRoute = () => {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return <AdminLayout />;
};

const PageFallback = () => (
  <div className="p-6 space-y-6 animate-pulse">
    <div className="h-8 bg-slate-200 rounded-xl w-48 mb-4"></div>
    <LoadingSkeleton type="statgrid" />
    <LoadingSkeleton type="table" />
  </div>
);

const AppRoutes = () => {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/auth/login" element={<Navigate to="/login" replace />} />
        <Route element={<ProtectedRoute />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="users" element={<Users />} />
          <Route path="hosts" element={<Hosts />} />
          <Route path="cars" element={<Cars />} />
          <Route path="documents" element={<DocumentVerification />} />
          <Route path="documents/:id" element={<DocumentDetails />} />
          <Route path="bookings" element={<Bookings />} />
          <Route path="payments" element={<Payments />} />
          <Route path="reports" element={<Reports />} />
          <Route path="policies" element={<Policies />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;
