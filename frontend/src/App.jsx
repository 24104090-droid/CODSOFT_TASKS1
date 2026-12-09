import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import HomeTab from './components/HomeTab';
import DashboardTab from './components/DashboardTab';
import ChatTab from './components/ChatTab';
import CatalogTab from './components/CatalogTab';
import BookingWizardTab from './components/BookingWizardTab';
import TrackBookingTab from './components/TrackBookingTab';
import FaqTab from './components/FaqTab';
import AdminPortalTab from './components/AdminPortalTab';
import AdminLoginPage from './components/AdminLoginPage';
import AuthModal from './components/AuthModal';
import LoginPage from './components/LoginPage';
import AiConfigModal from './components/AiConfigModal';
import { api } from './api';
import './App.css';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [sessionId, setSessionId] = useState(() => {
    return 'sess_' + Math.random().toString(36).substring(2, 12);
  });
  const [apiOnline, setApiOnline] = useState(false);
  const [aiStatus, setAiStatus] = useState(null);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [preselectedItem, setPreselectedItem] = useState(null);
  const [resetCounter, setResetCounter] = useState(0);

  // Cross-tab parameters
  const [catalogSearchQuery, setCatalogSearchQuery] = useState('');
  const [catalogCategoryFilter, setCatalogCategoryFilter] = useState('');
  const [trackingBookingId, setTrackingBookingId] = useState('');

  // Authentication State (defaults to Guest exploration allowed so Home & Dashboard always load!)
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('equipai_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Dedicated Admin Authentication State
  const [adminUser, setAdminUser] = useState(() => {
    try {
      const saved = sessionStorage.getItem('equipai_admin_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Check Backend & AI Health
  useEffect(() => {
    async function checkHealth() {
      try {
        await api.getCategories();
        setApiOnline(true);
      } catch (err) {
        console.warn('Backend check failed:', err);
        setApiOnline(false);
      }
      try {
        const aiData = await api.getAiStatus();
        setAiStatus(aiData);
      } catch (e) {}
    }
    checkHealth();
    const interval = setInterval(checkHealth, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    setAuthModalOpen(false);
    try {
      localStorage.setItem('equipai_user', JSON.stringify(user));
    } catch (e) {
      console.warn('Failed to persist user:', e);
    }
  };

  const handleSignOut = () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem('equipai_user');
    } catch (e) {
      console.warn('Failed to clear user:', e);
    }
  };

  const handleResetSession = () => {
    const newId = 'sess_' + Math.random().toString(36).substring(2, 12);
    setSessionId(newId);
    setResetCounter((prev) => prev + 1);
    setActiveTab('chat');
  };

  const handleSelectEquipmentForWizard = (item) => {
    setPreselectedItem(item);
    setActiveTab('wizard');
  };

  const handleSearchCatalog = (query = '', category = '') => {
    setCatalogSearchQuery(query);
    setCatalogCategoryFilter(category);
    setActiveTab('catalog');
  };

  const handleSelectBookingForTracking = (bid) => {
    setTrackingBookingId(bid);
    setActiveTab('track');
  };

  const handleAskAiAboutItem = (item) => {
    setActiveTab('chat');
    setTimeout(() => {
      const input = document.getElementById('chat-user-input');
      const sendBtn = document.getElementById('chat-send-btn');
      if (input) {
        input.value = `Tell me about ${item.name} specifications and pricing`;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        if (sendBtn) sendBtn.click();
      }
    }, 150);
  };

  const handleAskAiAboutTopic = (topic) => {
    setActiveTab('chat');
    setTimeout(() => {
      const input = document.getElementById('chat-user-input');
      const sendBtn = document.getElementById('chat-send-btn');
      if (input) {
        input.value = `Can you explain ${topic}?`;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        if (sendBtn) sendBtn.click();
      }
    }, 150);
  };

  const handleViewMyBookings = () => {
    setActiveTab('dashboard');
  };

  const handleOpenAdminPortal = () => {
    if (adminUser) {
      setActiveTab('admin');
    } else {
      setActiveTab('admin-login');
    }
  };

  const handleAdminLoginSuccess = (admin) => {
    setAdminUser(admin);
    setActiveTab('admin');
  };

  const handleAdminSignOut = () => {
    setAdminUser(null);
    try {
      sessionStorage.removeItem('equipai_admin_user');
      sessionStorage.removeItem('equipai_admin_token');
    } catch (e) {
      console.warn('Failed to clear admin session:', e);
    }
    setActiveTab('home');
  };

  return (
    <div className="app-root animate-fade-in">
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onResetSession={handleResetSession}
        apiStatus={apiOnline}
        aiStatus={aiStatus}
        onOpenAiConfig={() => setAiModalOpen(true)}
        currentUser={currentUser}
        onOpenAuthModal={() => setAuthModalOpen(true)}
        onSignOut={handleSignOut}
        onViewMyBookings={handleViewMyBookings}
        onOpenAdminPortal={handleOpenAdminPortal}
        adminUser={adminUser}
      />

      {/* Main Tab Panels */}
      <main className="main-content">
        {/* Home Tab */}
        {activeTab === 'home' && (
          <HomeTab
            onNavigateTab={setActiveTab}
            onSelectEquipmentForWizard={handleSelectEquipmentForWizard}
            onAskAiAboutItem={handleAskAiAboutItem}
            onSearchCatalog={handleSearchCatalog}
          />
        )}

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <DashboardTab
            currentUser={currentUser}
            onNavigateTab={setActiveTab}
            onOpenAuthModal={() => setAuthModalOpen(true)}
            onOpenAdminPortal={handleOpenAdminPortal}
            onSelectBookingForTracking={handleSelectBookingForTracking}
          />
        )}

        {/* ChatTab is maintained mounted to ensure 100% preservation of all messages, user typing, and scroll */}
        <div style={{ display: activeTab === 'chat' ? 'block' : 'none' }}>
          <ChatTab
            sessionId={sessionId}
            onSelectEquipmentForWizard={handleSelectEquipmentForWizard}
            onOpenManualBooking={() => setActiveTab('wizard')}
            resetCounter={resetCounter}
            currentUser={currentUser}
          />
        </div>

        {activeTab === 'catalog' && (
          <CatalogTab
            onSelectEquipmentForWizard={handleSelectEquipmentForWizard}
            onAskAiAboutItem={handleAskAiAboutItem}
            initialSearchTerm={catalogSearchQuery}
            initialCategory={catalogCategoryFilter}
          />
        )}

        {activeTab === 'wizard' && (
          <BookingWizardTab
            preselectedItem={preselectedItem}
            onResetPreselected={() => setPreselectedItem(null)}
            currentUser={currentUser}
            onBookingCreated={(booking) => {
              setActiveTab('dashboard');
            }}
          />
        )}

        {activeTab === 'track' && (
          <TrackBookingTab
            currentUser={currentUser}
            initialBookingId={trackingBookingId}
          />
        )}

        {activeTab === 'faq' && (
          <FaqTab
            onAskAiAboutTopic={handleAskAiAboutTopic}
          />
        )}

        {activeTab === 'login' && (
          <LoginPage
            onLoginSuccess={handleLoginSuccess}
            onExploreAsGuest={() => setActiveTab('home')}
            onOpenAdmin={() => setActiveTab('admin-login')}
          />
        )}

        {activeTab === 'admin-login' && (
          <AdminLoginPage
            onAdminLoginSuccess={handleAdminLoginSuccess}
            onBackToStore={() => setActiveTab('home')}
          />
        )}

        {activeTab === 'admin' && (
          !adminUser ? (
            <AdminLoginPage
              onAdminLoginSuccess={handleAdminLoginSuccess}
              onBackToStore={() => setActiveTab('home')}
            />
          ) : (
            <AdminPortalTab
              currentUser={currentUser}
              adminUser={adminUser}
              onExitAdmin={() => setActiveTab('home')}
              onAdminSignOut={handleAdminSignOut}
            />
          )
        )}
      </main>

      {/* App Footer */}
      <footer className="py-6 border-t border-subtle text-center text-xs text-muted">
        <p>⚡ <strong>EquipAI Rentals</strong> — AI-Powered Multi-Equipment Rental & Automated Booking System</p>
        <p className="mt-1">Zero Security Deposit on Verified ID • Express 2-4h Doorstep Delivery • 100% Refundable Cancellations</p>
      </footer>

      {/* Auth Modal for switching accounts / signing in from Navbar or Dashboard */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />

      {/* AI Key & Real-Time Intelligence Modal */}
      <AiConfigModal
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        onAiStatusChanged={(status) => setAiStatus(status)}
      />
    </div>
  );
}
