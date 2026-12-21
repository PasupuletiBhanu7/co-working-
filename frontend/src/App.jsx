import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ShortlistProvider } from './context/ShortlistContext';
import ServerGate from './components/ServerGate';
import Navbar from './components/Navbar';
import SupportChatWidget from './components/SupportChatWidget';
import HomePage from './pages/HomePage';
import SpacesPage from './pages/SpacesPage';
import SpaceDetailPage from './pages/SpaceDetailPage';
import BookingsPage from './pages/BookingsPage';
import CheckoutPage from './pages/CheckoutPage';
import CustomerPortalPage from './pages/CustomerPortalPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

export default function App() {
  return (
    <ServerGate>
      <BrowserRouter>
        <ToastProvider>
          <ShortlistProvider>
            <AuthProvider>
              <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', color: '#0f172a', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
                <Navbar />
                <main>
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/spaces" element={<SpacesPage />} />
                    <Route path="/spaces/:id" element={<SpaceDetailPage />} />
                    <Route path="/bookings" element={<BookingsPage />} />
                    <Route path="/checkout/:bookingId" element={<CheckoutPage />} />
                    <Route path="/my-bookings" element={<CustomerPortalPage />} />
                    <Route path="/admin" element={<AdminDashboardPage />} />
                  </Routes>
                </main>
                <SupportChatWidget />
              </div>
            </AuthProvider>
          </ShortlistProvider>
        </ToastProvider>
      </BrowserRouter>
    </ServerGate>
  );
}
