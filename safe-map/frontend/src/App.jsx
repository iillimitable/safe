import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import Navbar from './components/Navbar';
import AdminRoute from './components/AdminRoute';

const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const VerifyOtp = lazy(() => import('./pages/VerifyOtp'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const WelcomePage = lazy(() => import('./pages/WelcomePage'));
const ReportForm = lazy(() => import('./pages/ReportForm'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Profile = lazy(() => import('./pages/Profile'));
const AboutUs = lazy(() => import('./pages/AboutUs'));
const Incidents = lazy(() => import('./pages/Incidents'));
const PostIncident = lazy(() => import('./pages/PostIncident'));
const Feedback = lazy(() => import('./pages/Feedback'));
const AdminPanel = lazy(() => import('./pages/Admin/AdminPanel'));
const AdminDashboard = lazy(() => import('./pages/Admin/Dashboard'));
const UserManagement = lazy(() => import('./pages/Admin/UserManagement'));
const UserDetail = lazy(() => import('./pages/Admin/UserDetail'));
const IncidentManagement = lazy(() => import('./pages/Admin/IncidentManagement'));
const ReportManagement = lazy(() => import('./pages/Admin/ReportManagement'));
const FeedbackManagement = lazy(() => import('./pages/Admin/FeedbackManagement'));

const PageLoader = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

const ProtectedRoute = ({ children }) => {
  const { token, loading } = React.useContext(AuthContext);
  if (loading) return <PageLoader />;
  return token ? children : <Navigate to="/login" />;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-bg-cream text-text-main selection:bg-primary/20 selection:text-primary-dark flex flex-col">
          <Navbar />
          <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 md:pt-6 pb-28 md:pb-16">
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/verify-otp" element={<VerifyOtp />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/about" element={<AboutUs />} />
                <Route path="/feedback" element={<Feedback />} />
                <Route path="/welcome" element={<ProtectedRoute><WelcomePage /></ProtectedRoute>} />
                <Route path="/report" element={<ProtectedRoute><ReportForm /></ProtectedRoute>} />
                <Route path="/data" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/safety" element={<Navigate to="/data" replace />} />
                <Route path="/incidents" element={<ProtectedRoute><Incidents /></ProtectedRoute>} />
                <Route path="/post-incident" element={<ProtectedRoute><PostIncident /></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

                {/* Admin Routes */}
                <Route path="/admin" element={<AdminRoute><AdminPanel /></AdminRoute>}>
                  <Route index element={<AdminDashboard />} />
                  <Route path="users" element={<UserManagement />} />
                  <Route path="users/:id" element={<UserDetail />} />
                  <Route path="incidents" element={<IncidentManagement />} />
                  <Route path="reports" element={<ReportManagement />} />
                  <Route path="feedback" element={<FeedbackManagement />} />
                </Route>

                <Route path="/" element={<Navigate to="/welcome" />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </main>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
