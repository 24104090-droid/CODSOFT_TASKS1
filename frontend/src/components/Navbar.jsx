import React, { useState, useRef, useEffect } from 'react';
import { Home, LayoutDashboard, Bot, ShoppingBag, MousePointerClick, Search, HelpCircle, Sparkles, RefreshCw, LogOut, ChevronDown, User, Shield } from 'lucide-react';

export default function Navbar({
  activeTab,
  setActiveTab,
  onResetSession,
  apiStatus,
  aiStatus,
  onOpenAiConfig,
  currentUser,
  onOpenAuthModal,
  onSignOut,
  onViewMyBookings,
  onOpenAdminPortal,
  adminUser
}) {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'catalog', label: 'Catalog', icon: ShoppingBag },
    { id: 'chat', label: 'AI Assistant', icon: Bot, badge: 'NLP' },
    { id: 'wizard', label: 'Book Gear', icon: MousePointerClick, badge: 'Direct' },
    { id: 'track', label: 'Track Booking', icon: Search, badge: 'GPS' },
    { id: 'faq', label: 'Policies & FAQs', icon: HelpCircle },
  ];

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="navbar-container">
      <div className="navbar-content">
        {/* Brand */}
        <div className="brand-wrapper" onClick={() => setActiveTab('home')} style={{ cursor: 'pointer' }} title="EquipAI Rentals Home">
          <div className="brand-logo-icon">
            <Sparkles size={22} className="logo-sparkle" />
          </div>
          <div>
            <div className="brand-title">EquipAI <span className="brand-highlight">Rentals</span></div>
            <div className="brand-subtitle">Smart AI Equipment Rental & Booking</div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="nav-tabs">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`nav-tab-btn ${isActive ? 'active' : ''}`}
                id={`tab-${item.id}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.badge && <span className="nav-pill-badge">{item.badge}</span>}
              </button>
            );
          })}
        </nav>

        {/* Right Actions & User Profile */}
        <div className="navbar-actions">
          {/* AI Engine Status Pill & Config Modal Opener */}
          <button
            onClick={onOpenAiConfig}
            className={`status-pill ${aiStatus?.configured ? 'online' : 'checking'}`}
            style={{ cursor: 'pointer', border: 'none', background: 'transparent' }}
            title="Configure Real-Time AI API Key (Google Gemini 1.5 Flash)"
          >
            <Sparkles size={14} className={aiStatus?.configured ? 'text-emerald-400' : 'text-indigo-400'} />
            <span>{aiStatus?.configured ? 'Gemini AI' : 'Hybrid NLP'}</span>
          </button>

          <div className={`status-pill ${apiStatus ? 'online' : 'checking'}`}>
            <span className="status-dot"></span>
            <span>{apiStatus ? 'Backend' : 'Connecting...'}</span>
          </div>

          <button
            onClick={onResetSession}
            className="btn btn-secondary btn-sm"
            title="Start a fresh chat conversation"
          >
            <RefreshCw size={14} />
            <span>New Chat</span>
          </button>

          {/* Separate Admin Portal Gateway Button */}
          <button
            onClick={onOpenAdminPortal}
            className={`btn btn-sm ${adminUser ? 'btn-primary' : 'btn-secondary'} nav-admin-btn flex items-center gap-1.5`}
            title={adminUser ? 'Open Admin Console (Authenticated)' : 'Restricted Admin Console (Password: Admin@123)'}
            id="nav-admin-portal-btn"
          >
            <Shield size={14} className={adminUser ? 'text-white' : 'text-cyan-400'} />
            <span className="font-semibold">{adminUser ? 'Admin Hub' : 'Admin Portal'}</span>
            <span className="text-[11px]">{adminUser ? '⚡' : '🔒'}</span>
          </button>

          {/* User Auth Section */}
          {currentUser ? (
            <div className="user-profile-menu-wrapper" ref={userMenuRef}>
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="user-profile-pill"
                id="user-profile-btn"
              >
                <img
                  src={currentUser.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser.email}`}
                  alt={currentUser.name}
                  className="user-nav-avatar"
                />
                <span className="user-nav-name">{currentUser.name.split(' ')[0]}</span>
                <ChevronDown size={14} className={`dropdown-chevron ${userMenuOpen ? 'open' : ''}`} />
              </button>

              {userMenuOpen && (
                <div className="user-dropdown-card glass-card animate-fade-in">
                  <div className="dropdown-user-info">
                    <div className="font-bold text-sm text-white">{currentUser.name}</div>
                    <div className="text-xs text-muted truncate">{currentUser.email}</div>
                    <span className="provider-tag mt-2">
                      {currentUser.provider === 'google' ? 'Google Account' : 'Verified Email'}
                    </span>
                  </div>

                  <div className="dropdown-menu-list">
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        setActiveTab('dashboard');
                      }}
                      className="dropdown-item"
                    >
                      <LayoutDashboard size={15} />
                      <span>My Dashboard</span>
                    </button>

                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        onViewMyBookings();
                      }}
                      className="dropdown-item"
                    >
                      <ShoppingBag size={15} />
                      <span>My Bookings</span>
                    </button>

                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        onOpenAdminPortal();
                      }}
                      className="dropdown-item"
                    >
                      <Shield size={15} className="text-cyan-400" />
                      <span>Admin Operations 🔒</span>
                    </button>

                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        onSignOut();
                      }}
                      className="dropdown-item text-rose"
                      id="nav-sign-out-btn"
                    >
                      <LogOut size={15} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={onOpenAuthModal}
              className="btn btn-primary btn-sm nav-login-btn"
              id="nav-login-btn"
            >
              {/* Google G logo */}
              <svg width="15" height="15" viewBox="0 0 48 48" className="mr-1">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.28-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
              </svg>
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
