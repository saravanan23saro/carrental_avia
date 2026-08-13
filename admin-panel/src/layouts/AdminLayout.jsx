import { useState, useMemo } from 'react';
import Sidebar from '../components/common/Sidebar';
import TopNavbar from '../components/common/TopNavbar';
import { Outlet, useLocation } from 'react-router-dom';

const AdminLayout = () => {
  const [isCollapsed, setIsCollapsed] = useState(() => {
    return localStorage.getItem('sidebar_collapsed') === 'true';
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const handleToggleCollapse = () => {
    setIsCollapsed(prev => {
      const next = !prev;
      localStorage.setItem('sidebar_collapsed', String(next));
      return next;
    });
  };

  const breadcrumbItems = useMemo(() => {
    const labelMap = {
      '/dashboard': 'Dashboard',
      '/users': 'Users',
      '/hosts': 'Hosts',
      '/cars': 'Cars',
      '/documents': 'Document Verification',
      '/bookings': 'Bookings',
      '/payments': 'Payments',
      '/reports': 'Reports',
      '/policies': 'Policies Management',
      '/settings': 'Settings',
    };

    const pathname = location.pathname;
    const currentLabel = labelMap[pathname];

    if (!currentLabel) return undefined;

    return [
      { label: 'Home', href: '/dashboard' },
      { label: currentLabel },
    ];
  }, [location.pathname]);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50">
      <Sidebar 
        isCollapsed={isCollapsed} 
        setIsCollapsed={setIsCollapsed} 
        mobileOpen={mobileOpen} 
        setMobileOpen={setMobileOpen} 
      />
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <TopNavbar
          onMenuClick={() => setMobileOpen(true)}
          onToggleCollapse={handleToggleCollapse}
          isCollapsed={isCollapsed}
          breadcrumbItems={breadcrumbItems}
        />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 pb-16">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
