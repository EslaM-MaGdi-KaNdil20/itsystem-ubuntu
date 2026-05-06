import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Layout from './components/Layout';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Products from './components/Products';
import ProductDetails from './components/ProductDetails';
import Inventory from './components/Inventory';
import Categories from './components/Categories';
import InventoryReport from './components/InventoryReport';
import Reports from './components/Reports';
import Departments from './components/Departments';
import Employees from './components/Employees';
import Devices from './components/Devices';
import DeviceAssignments from './components/DeviceAssignments';
import Maintenance from './components/Maintenance';
import AccessoryStock from './components/AccessoryStock';

// IT Management
import Subscriptions from './components/ITManagement/Subscriptions';
import PasswordVault from './components/ITManagement/PasswordVault';
import Servers from './components/ITManagement/Servers';
import NetworkIPs from './components/ITManagement/NetworkIPs';
import EmailAccounts from './components/ITManagement/EmailAccounts';
import UserGuides from './components/ITManagement/UserGuides';
import ProxmoxMonitor from './components/ITManagement/ProxmoxMonitor';
import WirelessManagement from './components/ITManagement/WirelessManagement';
import SwitchManagement from './components/ITManagement/SwitchManagement';
import CameraMonitoring from './components/ITManagement/CameraMonitoring';
import Settings from './components/Settings';
import EmailBroadcast from './components/EmailBroadcast';
import Licenses from './components/Licenses';
import Vendors from './components/Vendors';
import ActivityLogs from './components/ActivityLogs';
import Profile from './components/Profile';
import Tickets from './components/Tickets';
import UserTicketPortal from './components/UserTicketPortal';
import TicketFeedback from './components/TicketFeedback';
import DevicePublicPage from './components/DevicePublicPage';
import UserManagement from './components/UserManagement';
import Tasks from './components/Tasks';
import EmployeeProfile from './components/EmployeeProfile';
import MaintenanceSchedules from './components/MaintenanceSchedules';
import ActiveDirectory from './components/ActiveDirectory';
import ADComputers from './components/ADComputers';
import Attendance from './components/Attendance';
import VoIP from './components/ITManagement/VoIP';
import PrintManagement from './components/ITManagement/PrintManagement';
import Onboarding from './components/Onboarding/Onboarding';
import ForceChangePassword from './components/ForceChangePassword';
import InitialSetup from './components/InitialSetup';
import ErrorBoundary from './components/ErrorBoundary';
import PrivateRoute from './components/PrivateRoute';

function App() {
  return (
    <Router>
      <ErrorBoundary>
      <Toaster />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/setup" element={<InitialSetup />} />
        <Route path="/force-change-password" element={<ForceChangePassword />} />
        <Route path="/dashboard" element={<PrivateRoute><Layout><Dashboard /></Layout></PrivateRoute>} />
        <Route path="/products" element={<PrivateRoute><Layout><Products /></Layout></PrivateRoute>} />
        <Route path="/products/:id" element={<PrivateRoute><Layout><ProductDetails /></Layout></PrivateRoute>} />
        <Route path="/inventory" element={<PrivateRoute><Layout><Inventory /></Layout></PrivateRoute>} />
        <Route path="/categories" element={<PrivateRoute><Layout><Categories /></Layout></PrivateRoute>} />
        <Route path="/inventory-report" element={<PrivateRoute><InventoryReport /></PrivateRoute>} />
        <Route path="/reports" element={<PrivateRoute><Layout><Reports /></Layout></PrivateRoute>} />
        
        {/* IT Asset Management */}
        <Route path="/departments" element={<PrivateRoute><Layout><Departments /></Layout></PrivateRoute>} />
        <Route path="/employees" element={<PrivateRoute><Layout><Employees /></Layout></PrivateRoute>} />
        <Route path="/devices" element={<PrivateRoute><Layout><Devices /></Layout></PrivateRoute>} />
        <Route path="/assignments" element={<PrivateRoute><Layout><DeviceAssignments /></Layout></PrivateRoute>} />
        <Route path="/maintenance" element={<PrivateRoute><Layout><Maintenance /></Layout></PrivateRoute>} />
        <Route path="/accessory-stock" element={<PrivateRoute><Layout><AccessoryStock /></Layout></PrivateRoute>} />
        
        {/* IT Management */}
        <Route path="/it/subscriptions" element={<PrivateRoute><Layout><Subscriptions /></Layout></PrivateRoute>} />
        <Route path="/it/password-vault" element={<PrivateRoute><Layout><PasswordVault /></Layout></PrivateRoute>} />
        <Route path="/it/servers" element={<PrivateRoute><Layout><Servers /></Layout></PrivateRoute>} />
        <Route path="/it/network-ips" element={<PrivateRoute><Layout><NetworkIPs /></Layout></PrivateRoute>} />
        <Route path="/it/email-accounts" element={<PrivateRoute><Layout><EmailAccounts /></Layout></PrivateRoute>} />
        <Route path="/it/user-guides" element={<PrivateRoute><Layout><UserGuides /></Layout></PrivateRoute>} />
        <Route path="/it/proxmox" element={<PrivateRoute><Layout><ProxmoxMonitor /></Layout></PrivateRoute>} />
        <Route path="/wireless" element={<PrivateRoute><Layout><WirelessManagement /></Layout></PrivateRoute>} />
        <Route path="/switches" element={<PrivateRoute><Layout><SwitchManagement /></Layout></PrivateRoute>} />
        <Route path="/camera-monitoring" element={<PrivateRoute><Layout><CameraMonitoring /></Layout></PrivateRoute>} />
        <Route path="/email-broadcast" element={<PrivateRoute><Layout><EmailBroadcast /></Layout></PrivateRoute>} />
        <Route path="/licenses" element={<PrivateRoute><Layout><Licenses /></Layout></PrivateRoute>} />
        <Route path="/vendors" element={<PrivateRoute><Layout><Vendors /></Layout></PrivateRoute>} />
        <Route path="/settings" element={<PrivateRoute><Layout><Settings /></Layout></PrivateRoute>} />
        <Route path="/activity-logs" element={<PrivateRoute><Layout><ActivityLogs /></Layout></PrivateRoute>} />
        <Route path="/profile" element={<PrivateRoute><Layout><Profile /></Layout></PrivateRoute>} />
        <Route path="/tickets" element={<PrivateRoute><Layout><Tickets /></Layout></PrivateRoute>} />
        
        {/* User Management - super_admin only */}
        <Route path="/users" element={<PrivateRoute><Layout><UserManagement /></Layout></PrivateRoute>} />

        {/* Task Management */}
        <Route path="/tasks" element={<PrivateRoute><Layout><Tasks /></Layout></PrivateRoute>} />
        <Route path="/employees/:id" element={<PrivateRoute><Layout><EmployeeProfile /></Layout></PrivateRoute>} />
        <Route path="/maintenance-schedules" element={<PrivateRoute><Layout><MaintenanceSchedules /></Layout></PrivateRoute>} />
        <Route path="/active-directory" element={<PrivateRoute><Layout><ActiveDirectory /></Layout></PrivateRoute>} />
        <Route path="/ad-computers" element={<PrivateRoute><Layout><ADComputers /></Layout></PrivateRoute>} />
        <Route path="/attendance" element={<PrivateRoute><Layout><Attendance /></Layout></PrivateRoute>} />
        <Route path="/voip" element={<PrivateRoute><Layout><VoIP /></Layout></PrivateRoute>} />
        <Route path="/print-management" element={<PrivateRoute><Layout><PrintManagement /></Layout></PrivateRoute>} />
        <Route path="/onboarding" element={<PrivateRoute><Layout><Onboarding /></Layout></PrivateRoute>} />

        {/* Public User Portal - No Layout */}
        <Route path="/submit-ticket" element={<UserTicketPortal />} />
        <Route path="/feedback/:ticket_number" element={<TicketFeedback />} />
        <Route path="/device/:id"    element={<DevicePublicPage />} />
        
        <Route path="/" element={<Navigate to="/login" replace />} />
      </Routes>
      </ErrorBoundary>
    </Router>
  );
}

export default App;
