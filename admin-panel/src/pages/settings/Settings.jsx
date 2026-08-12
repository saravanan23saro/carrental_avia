import { useState, useCallback, memo } from 'react';
import authService from '../../services/authService';
import { useNavigate } from 'react-router-dom';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { User, Bell, Shield, Settings as SettingsIcon, LogOut, FileText } from 'lucide-react';

const tabs = [
  { id: 'profile', label: 'Admin Profile', icon: User },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'verification', label: 'Verification', icon: FileText },
  { id: 'application', label: 'Application', icon: SettingsIcon },
];

const Settings = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('profile');
  const [message, setMessage] = useState('');
  
  const [adminProfile, setAdminProfile] = useState({
    name: 'Admin User',
    email: 'admin@carrental.in',
    phone: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  
  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    bookingAlerts: true,
    paymentAlerts: true,
    documentAlerts: true
  });
  
  const [generalSettings, setGeneralSettings] = useState({
    appName: 'DriveAdmin Fleet Management',
    supportEmail: 'support@carrental.in',
    contactPhone: '+91 9626149938'
  });
  
  const [verificationSettings, setVerificationSettings] = useState({
    autoApproveDocuments: false,
    requireExpiryCheck: true,
    expiryWarningDays: 30,
    supportedDocumentTypes: ['RC', 'Insurance', 'FC', 'PUC', 'Permit']
  });

  const handleProfileUpdate = useCallback((e) => {
    e.preventDefault();
    if (adminProfile.newPassword && adminProfile.newPassword !== adminProfile.confirmPassword) {
      setMessage('New passwords do not match');
      return;
    }
    setMessage('Profile updated successfully');
    setTimeout(() => setMessage(''), 3000);
  }, [adminProfile]);

  const handleLogout = useCallback(() => {
    authService.logout();
    navigate('/auth/login');
  }, [navigate]);

  const handleNotificationToggle = useCallback((key) => {
    setNotificationSettings(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  }, []);

  const handleSaveSettings = useCallback((section) => {
    setMessage(`${section} settings saved successfully`);
    setTimeout(() => setMessage(''), 3000);
  }, []);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold font-display text-slate-900">Settings</h1>
        <p className="text-slate-600 mt-1">Manage administrative accounts, verification criteria, and preferences.</p>
      </div>

      {message && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-sm font-medium animate-fadeIn">
          {message}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar Navigation */}
        <div className="lg:w-64 shrink-0">
          <Card padding="p-2">
            <nav className="space-y-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                      activeTab === tab.id
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </Card>
        </div>

        {/* Content Area */}
        <div className="flex-1">
          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <Card>
              <h2 className="text-lg font-semibold font-display text-slate-900 mb-6">Admin Profile</h2>
              
              <div className="flex items-center space-x-4 mb-6">
                <div className="h-16 w-16 rounded-2xl bg-blue-50 flex items-center justify-center">
                  <span className="text-2xl font-bold text-blue-600">A</span>
                </div>
                <div>
                  <Button variant="secondary" size="sm">Change Avatar</Button>
                </div>
              </div>

              <form onSubmit={handleProfileUpdate} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Name"
                    value={adminProfile.name}
                    onChange={(e) => setAdminProfile(prev => ({...prev, name: e.target.value}))}
                    placeholder="Your Name"
                  />
                  <Input
                    label="Email"
                    type="email"
                    value={adminProfile.email}
                    onChange={(e) => setAdminProfile(prev => ({...prev, email: e.target.value}))}
                    placeholder="Your Email"
                  />
                  <Input
                    label="Phone"
                    type="tel"
                    value={adminProfile.phone}
                    onChange={(e) => setAdminProfile(prev => ({...prev, phone: e.target.value}))}
                    placeholder="Your Phone"
                  />
                </div>

                <div className="border-t border-slate-100 pt-5 mt-5">
                  <h3 className="text-sm font-semibold text-slate-900 mb-4">Change Password</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Input
                      label="Current Password"
                      type="password"
                      value={adminProfile.currentPassword}
                      onChange={(e) => setAdminProfile(prev => ({...prev, currentPassword: e.target.value}))}
                      placeholder="Current Password"
                    />
                    <Input
                      label="New Password"
                      type="password"
                      value={adminProfile.newPassword}
                      onChange={(e) => setAdminProfile(prev => ({...prev, newPassword: e.target.value}))}
                      placeholder="New Password"
                    />
                    <Input
                      label="Confirm New Password"
                      type="password"
                      value={adminProfile.confirmPassword}
                      onChange={(e) => setAdminProfile(prev => ({...prev, confirmPassword: e.target.value}))}
                      placeholder="Confirm Password"
                    />
                  </div>
                </div>

                <div className="flex justify-between pt-5">
                  <Button type="submit">Save Changes</Button>
                  <Button variant="danger" onClick={handleLogout} className="flex items-center">
                    <LogOut className="h-4 w-4 mr-2" />
                    Logout
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {/* Security Tab */}
          {activeTab === 'security' && (
            <Card>
              <h2 className="text-lg font-semibold font-display text-slate-900 mb-6">Security Settings</h2>
              
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">Active Sessions</h3>
                  <div className="bg-slate-50 rounded-xl p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-900">Current Session</p>
                        <p className="text-xs text-slate-500">Active now • Chrome on Windows</p>
                      </div>
                      <Button variant="ghost" size="sm">Revoke</Button>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">Password Policy</h3>
                  <ul className="text-xs text-slate-600 space-y-2">
                    <li className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full"></span>
                      Minimum 8 characters length
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full"></span>
                      At least one uppercase letter & one digit
                    </li>
                  </ul>
                </div>

                <Button onClick={() => handleSaveSettings('Security')}>Save Security Settings</Button>
              </div>
            </Card>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <Card>
              <h2 className="text-lg font-semibold font-display text-slate-900 mb-6">Notification Preferences</h2>
              <div className="space-y-4">
                {[
                  { key: 'emailNotifications', label: 'Email Notifications', desc: 'Receive daily summary digests' },
                  { key: 'bookingAlerts', label: 'New Booking Alerts', desc: 'Instant alerts on new customer reservations' },
                  { key: 'paymentAlerts', label: 'Payment Alerts', desc: 'Alerts when funds are captured or refunds requested' },
                  { key: 'documentAlerts', label: 'Document Queue Alerts', desc: 'Notifications when host files are waiting' },
                ].map((item) => (
                  <div key={item.key} className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{item.label}</p>
                      <p className="text-xs text-slate-500">{item.desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={notificationSettings[item.key]}
                      onChange={() => handleNotificationToggle(item.key)}
                      className="h-5 w-5 rounded text-amber-600 focus:ring-amber-500 border-slate-300"
                    />
                  </div>
                ))}
                <div className="pt-4">
                  <Button onClick={() => handleSaveSettings('Notification')}>Save Preferences</Button>
                </div>
              </div>
            </Card>
          )}

          {/* Verification Tab */}
          {activeTab === 'verification' && (
            <Card>
              <h2 className="text-lg font-semibold font-display text-slate-900 mb-6">Verification System Rules</h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between py-3 border-b border-slate-100">
                  <div>
                    <p className="text-sm font-medium text-slate-900">Enforce Expiry Date Check</p>
                    <p className="text-xs text-slate-500">Automatically flag documents expiring within warning window</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={verificationSettings.requireExpiryCheck}
                    onChange={(e) => setVerificationSettings(prev => ({ ...prev, requireExpiryCheck: e.target.checked }))}
                    className="h-5 w-5 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
                  />
                </div>
                <div className="pt-4">
                  <Button onClick={() => handleSaveSettings('Verification Rules')}>Save Rules</Button>
                </div>
              </div>
            </Card>
          )}

          {/* Application Tab */}
          {activeTab === 'application' && (
            <Card>
              <h2 className="text-lg font-semibold font-display text-slate-900 mb-6">Application Settings</h2>
              <div className="space-y-4">
                <Input
                  label="Platform Application Name"
                  value={generalSettings.appName}
                  onChange={(e) => setGeneralSettings(prev => ({ ...prev, appName: e.target.value }))}
                />
                <Input
                  label="Support Email"
                  value={generalSettings.supportEmail}
                  onChange={(e) => setGeneralSettings(prev => ({ ...prev, supportEmail: e.target.value }))}
                />
                <div className="pt-4">
                  <Button onClick={() => handleSaveSettings('Application')}>Save Application Settings</Button>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default memo(Settings);