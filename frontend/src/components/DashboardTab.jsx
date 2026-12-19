import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard, ShoppingBag, Truck, CheckCircle2, Clock,
  AlertCircle, DollarSign, Calendar, RefreshCcw, ExternalLink,
  ShieldCheck, FileText, ArrowRight, UserCheck, Plus, Sparkles,
  MapPin, ShieldAlert, ChevronRight, LogIn, Navigation, Phone, Mail
} from 'lucide-react';
import { api, formatINR } from '../api';
import { getEquipmentImage, handleImageFallback } from '../utils/equipmentImages';
import { downloadBookingReceipt } from '../utils/receiptGenerator';
import RefundModal from './RefundModal';

export default function DashboardTab({
  currentUser,
  onNavigateTab,
  onOpenAuthModal,
  onOpenAdminPortal,
  onSelectBookingForTracking
}) {
  const [userBookings, setUserBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refundBooking, setRefundBooking] = useState(null);
  const [actionMsg, setActionMsg] = useState('');

  const fetchBookings = async () => {
    try {
      setLoading(true);
      let data = [];
      if (currentUser?.email) {
        data = await api.getUserBookings(currentUser.email);
      } else {
        // Fallback to recent bookings so guests/explorers still see a rich, functional dashboard!
        data = await api.getRecentBookings();
      }
      setUserBookings(data || []);
    } catch (err) {
      console.warn('Failed to load dashboard bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [currentUser]);

  // Listen for global updates (e.g. newly created booking or refund)
  useEffect(() => {
    const handleUpdate = () => fetchBookings();
    window.addEventListener('equipai_booking_updated', handleUpdate);
    return () => window.removeEventListener('equipai_booking_updated', handleUpdate);
  }, [currentUser]);

  // Derived statistics
  const activeBookings = userBookings.filter(
    (b) => b.status === 'confirmed' || b.status === 'dispatched' || b.status === 'in_transit' || b.status === 'delivered'
  );
  const completedBookings = userBookings.filter((b) => b.status === 'completed');
  const cancelledBookings = userBookings.filter((b) => b.status === 'cancelled');

  const totalSpent = activeBookings.concat(completedBookings).reduce((sum, b) => sum + (Number(b.total) || 0), 0);
  const totalRefunded = cancelledBookings.reduce((sum, b) => sum + (Number(b.refund_amount || b.total) || 0), 0);

  const handleTrackBooking = (booking) => {
    if (onSelectBookingForTracking) {
      onSelectBookingForTracking(booking.id);
    }
    onNavigateTab('track');
  };

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'dispatched':
      case 'in_transit':
        return <span className="badge badge-cyan flex items-center gap-1 animate-pulse">🚚 In Transit</span>;
      case 'delivered':
        return <span className="badge badge-emerald flex items-center gap-1">📦 Active Possession</span>;
      case 'confirmed':
        return <span className="badge badge-indigo flex items-center gap-1">✅ Confirmed (Ready)</span>;
      case 'completed':
        return <span className="badge badge-subtle flex items-center gap-1">🏁 Returned</span>;
      case 'cancelled':
        return <span className="badge badge-rose flex items-center gap-1">❌ Cancelled & Refunded</span>;
      default:
        return <span className="badge badge-subtle">{status || 'Pending'}</span>;
    }
  };

  return (
    <div className="dashboard-container animate-fade-in">
      {/* Top Welcome & Profile Card */}
      <div className="dashboard-header-card glass-card">
        <div className="dashboard-header-main">
          <div className="user-profile-header-group">
            <img
              src={currentUser?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser?.email || 'guest_user'}`}
              alt={currentUser?.name || 'Guest User'}
              className="dashboard-user-avatar"
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="dashboard-welcome-title">
                  {currentUser ? `Welcome back, ${currentUser.name}!` : 'Welcome, Guest Explorer!'}
                </h1>
                <span className="badge badge-emerald text-xs flex items-center gap-1">
                  <ShieldCheck size={13} />
                  <span>DigiLocker KYC: Zero Deposit Active</span>
                </span>
                {currentUser?.provider === 'google' && (
                  <span className="badge badge-cyan text-xs">Google Verified</span>
                )}
              </div>
              <p className="dashboard-user-sub">
                {currentUser?.email ? (
                  <span>Account: <strong>{currentUser.email}</strong> • Member since Oct 2026</span>
                ) : (
                  <span>Browsing in Instant Guest Mode • Connect an account to sync all past invoices</span>
                )}
              </p>
            </div>
          </div>

          {/* Quick Header Actions */}
          <div className="dashboard-header-actions">
            {!currentUser && (
              <button
                onClick={onOpenAuthModal}
                className="btn btn-primary btn-sm flex items-center gap-1.5"
                id="dash-btn-signin"
              >
                <LogIn size={15} />
                <span>Sign In Account</span>
              </button>
            )}

            <button
              onClick={() => onNavigateTab('wizard')}
              className="btn btn-primary btn-sm flex items-center gap-1.5 font-bold"
              id="dash-btn-new-booking"
            >
              <Plus size={16} />
              <span>New Booking</span>
            </button>

            <button
              onClick={onOpenAdminPortal}
              className="btn btn-secondary btn-sm flex items-center gap-1.5"
              title="Open Operations Admin Portal"
              id="dash-btn-admin-portal"
            >
              <ShieldAlert size={15} className="text-cyan-400" />
              <span>Admin Hub 🔒</span>
            </button>
          </div>
        </div>
      </div>

      {actionMsg && (
        <div className="admin-alert-banner animate-fade-in">
          <CheckCircle2 size={16} />
          <span>{actionMsg}</span>
        </div>
      )}

      {/* KPI Metrics Summary Strip */}
      <div className="dashboard-metrics-grid">
        <div className="metric-card glass-card">
          <div className="metric-top-row">
            <span className="metric-title">Active Field Rentals</span>
            <div className="metric-icon-box icon-emerald">
              <Truck size={18} />
            </div>
          </div>
          <div className="metric-value-row">
            <span className="metric-number text-emerald-400">{activeBookings.length}</span>
            <span className="metric-unit">devices</span>
          </div>
          <div className="metric-sub-text text-emerald-300">
            ● Live GPS dispatch tracking available
          </div>
        </div>

        <div className="metric-card glass-card">
          <div className="metric-top-row">
            <span className="metric-title">Total Orders Placed</span>
            <div className="metric-icon-box icon-indigo">
              <ShoppingBag size={18} />
            </div>
          </div>
          <div className="metric-value-row">
            <span className="metric-number text-white">{userBookings.length}</span>
            <span className="metric-unit">orders</span>
          </div>
          <div className="metric-sub-text text-indigo-300">
            Verified equipment reservations
          </div>
        </div>

        <div className="metric-card glass-card">
          <div className="metric-top-row">
            <span className="metric-title">Total Rental Volume</span>
            <div className="metric-icon-box icon-cyan">
              <DollarSign size={18} />
            </div>
          </div>
          <div className="metric-value-row">
            <span className="metric-number text-cyan-400">{formatINR(totalSpent)}</span>
          </div>
          <div className="metric-sub-text text-cyan-300">
            Zero security deposit locked
          </div>
        </div>

        <div className="metric-card glass-card">
          <div className="metric-top-row">
            <span className="metric-title">Settled Refunds</span>
            <div className="metric-icon-box icon-amber">
              <RefreshCcw size={18} />
            </div>
          </div>
          <div className="metric-value-row">
            <span className="metric-number text-amber-400">{formatINR(totalRefunded)}</span>
          </div>
          <div className="metric-sub-text text-amber-300">
            {cancelledBookings.length} 100% instant refund requests settled
          </div>
        </div>
      </div>

      {/* Main Dashboard Columns */}
      <div className="dashboard-grid-layout">
        {/* Left Column: Active Bookings & History */}
        <div className="dashboard-main-col">
          {/* Active Orders Section */}
          <div className="dashboard-card glass-card">
            <div className="dashboard-card-header">
              <div>
                <h3 className="card-heading flex items-center gap-2">
                  <Truck size={18} className="text-cyan-400" />
                  <span>Active Rentals & Deliveries</span>
                  <span className="badge badge-cyan text-xs">{activeBookings.length} Active</span>
                </h3>
                <p className="card-subheading">Hardware currently in transit or in your possession.</p>
              </div>

              <button
                onClick={fetchBookings}
                className="btn btn-secondary btn-sm"
                title="Refresh order statuses"
              >
                <RefreshCcw size={14} className={loading ? 'animate-spin' : ''} />
                <span>Refresh</span>
              </button>
            </div>

            {loading ? (
              <div className="dash-empty-state">
                <div className="loading-spinner"></div>
                <p>Loading your active rentals...</p>
              </div>
            ) : activeBookings.length === 0 ? (
              <div className="dash-empty-state">
                <ShoppingBag size={40} className="text-muted mb-2" />
                <p className="text-base font-semibold text-white">No active equipment rentals right now.</p>
                <p className="text-xs text-muted mb-4">Rent high-end MacBooks, Sony Cameras, and Audio gear with 2–4 hour delivery.</p>
                <button
                  onClick={() => onNavigateTab('catalog')}
                  className="btn btn-primary btn-sm flex items-center gap-1.5"
                >
                  <ShoppingBag size={15} />
                  <span>Browse Equipment Catalog</span>
                </button>
              </div>
            ) : (
              <div className="dash-orders-list">
                {activeBookings.map((b) => {
                  const imgUrl = getEquipmentImage({ id: b.item_id, name: b.item_name, category: b.category });
                  return (
                    <div key={b.id} className="dash-order-item glass-card">
                      <img
                        src={imgUrl}
                        alt={b.item_name || 'Equipment'}
                        onError={(e) => handleImageFallback(e, b.category)}
                        className="dash-order-thumb"
                      />

                      <div className="dash-order-info">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="dash-order-id">{b.id}</span>
                          {getStatusBadge(b.status)}
                          <span className="text-xs text-muted">• Booked on {b.created_at?.split('T')[0]?.split(' ')[0] || 'Today'}</span>
                        </div>

                        <h4 className="dash-order-title">{b.item_name || `Equipment #${b.item_id}`}</h4>

                        <div className="dash-order-meta">
                          <span className="meta-item">
                            <Calendar size={13} className="text-indigo-400" />
                            <span>{b.start_date || b.start} → {b.end_date || b.end} ({b.days || 1} Days)</span>
                          </span>
                          <span className="meta-item">
                            <DollarSign size={13} className="text-emerald-400" />
                            <span>Total Paid: <strong>{formatINR(b.total)}</strong></span>
                          </span>
                          {b.delivery_address && (
                            <span className="meta-item">
                              <MapPin size={13} className="text-cyan-400" />
                              <span className="truncate max-w-[200px]">{b.delivery_address}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="dash-order-actions">
                        <button
                          onClick={() => handleTrackBooking(b)}
                          className="btn btn-primary btn-sm flex items-center gap-1.5"
                          title="Open Live GPS Courier Radar"
                        >
                          <Navigation size={14} className="text-cyan-300" />
                          <span>Track GPS</span>
                        </button>

                        <button
                          onClick={() => downloadBookingReceipt(b)}
                          className="btn btn-secondary btn-sm flex items-center gap-1"
                          title="Download Official Tax Invoice & GST Receipt"
                        >
                          <FileText size={14} />
                          <span>Invoice</span>
                        </button>

                        <button
                          onClick={() => setRefundBooking(b)}
                          className="btn btn-secondary btn-sm text-rose flex items-center gap-1"
                          title="Cancel order and initiate 100% instant refund"
                        >
                          <RefreshCcw size={14} />
                          <span>Refund</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Past Bookings & Settlement History */}
          <div className="dashboard-card glass-card mt-6">
            <div className="dashboard-card-header">
              <div>
                <h3 className="card-heading flex items-center gap-2">
                  <Clock size={18} className="text-indigo-400" />
                  <span>All Orders & History</span>
                </h3>
                <p className="card-subheading">Complete archive of your past reservations and returns.</p>
              </div>
            </div>

            {userBookings.length === 0 ? (
              <div className="dash-empty-state">
                <p className="text-xs text-muted">No past rental transactions found.</p>
              </div>
            ) : (
              <div className="dash-history-table-wrapper">
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Booking Ref</th>
                      <th>Equipment</th>
                      <th>Rental Duration</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Receipt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {userBookings.map((b) => (
                      <tr key={b.id}>
                        <td>
                          <button
                            onClick={() => handleTrackBooking(b)}
                            className="table-link-btn"
                          >
                            {b.id}
                          </button>
                        </td>
                        <td className="font-semibold text-white">{b.item_name || b.item_id}</td>
                        <td className="text-xs text-muted">{b.start_date || b.start} to {b.end_date || b.end}</td>
                        <td className="font-bold text-emerald-400">{formatINR(b.total)}</td>
                        <td>{getStatusBadge(b.status)}</td>
                        <td>
                          <button
                            onClick={() => downloadBookingReceipt(b)}
                            className="btn btn-secondary btn-xs flex items-center gap-1"
                          >
                            <FileText size={12} />
                            <span>PDF</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Fast Navigation & Hub Status */}
        <div className="dashboard-side-col">
          {/* Quick Hub Dispatch Status */}
          <div className="dashboard-card glass-card">
            <h3 className="card-heading flex items-center gap-2">
              <MapPin size={18} className="text-cyan-400" />
              <span>Express Dispatch Hub</span>
            </h3>
            <div className="dispatch-hub-info">
              <div className="hub-status-row">
                <span className="hub-status-dot"></span>
                <span className="text-sm font-semibold text-white">Chennai Central Hub — Operational</span>
              </div>
              <p className="text-xs text-muted mt-1">
                Express electric fleet vans ready for delivery across Anna Nagar, T. Nagar, Adyar, Velachery, and OMR corridors.
              </p>

              <div className="hub-quick-stats">
                <div className="hub-stat-item">
                  <span className="hub-stat-val">28 Mins</span>
                  <span className="hub-stat-label">Avg Hub Dispatch</span>
                </div>
                <div className="hub-stat-item">
                  <span className="hub-stat-val">100%</span>
                  <span className="hub-stat-label">Sanitized Gear</span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions Shortcuts */}
          <div className="dashboard-card glass-card mt-6">
            <h3 className="card-heading flex items-center gap-2">
              <Sparkles size={18} className="text-indigo-400" />
              <span>Quick Navigation</span>
            </h3>

            <div className="quick-actions-menu">
              <button
                onClick={() => onNavigateTab('catalog')}
                className="quick-action-item"
              >
                <div className="quick-action-left">
                  <ShoppingBag size={18} className="text-indigo-400" />
                  <div>
                    <div className="quick-action-title">Hardware Catalog</div>
                    <div className="quick-action-desc">Filter 150+ cameras, laptops & audio</div>
                  </div>
                </div>
                <ChevronRight size={16} className="text-muted" />
              </button>

              <button
                onClick={() => onNavigateTab('chat')}
                className="quick-action-item"
              >
                <div className="quick-action-left">
                  <Sparkles size={18} className="text-cyan-400" />
                  <div>
                    <div className="quick-action-title">AI Assistant Concierge</div>
                    <div className="quick-action-desc">Tamil, Tanglish & English smart recommendations</div>
                  </div>
                </div>
                <ChevronRight size={16} className="text-muted" />
              </button>

              <button
                onClick={() => onNavigateTab('track')}
                className="quick-action-item"
              >
                <div className="quick-action-left">
                  <Navigation size={18} className="text-emerald-400" />
                  <div>
                    <div className="quick-action-title">Live GPS Tracking Radar</div>
                    <div className="quick-action-desc">Real-time courier route & speed monitoring</div>
                  </div>
                </div>
                <ChevronRight size={16} className="text-muted" />
              </button>

              <button
                onClick={() => onNavigateTab('faq')}
                className="quick-action-item"
              >
                <div className="quick-action-left">
                  <FileText size={18} className="text-amber-400" />
                  <div>
                    <div className="quick-action-title">Rental Policies & Refunds</div>
                    <div className="quick-action-desc">Zero deposit rules & instant UPI settlements</div>
                  </div>
                </div>
                <ChevronRight size={16} className="text-muted" />
              </button>

              <button
                onClick={onOpenAdminPortal}
                className="quick-action-item border-highlight"
              >
                <div className="quick-action-left">
                  <ShieldCheck size={18} className="text-cyan-400" />
                  <div>
                    <div className="quick-action-title text-cyan-300">Fleet Operations Admin Hub</div>
                    <div className="quick-action-desc">Restricted operations & stock controller</div>
                  </div>
                </div>
                <ChevronRight size={16} className="text-cyan-400" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Refund Modal for Cancelling & Processing 100% Refund */}
      <RefundModal
        isOpen={Boolean(refundBooking)}
        booking={refundBooking}
        onClose={() => setRefundBooking(null)}
        onRefundSuccess={(updatedBooking) => {
          setActionMsg(`Booking ${updatedBooking.id} cancelled. 100% refund initiated!`);
          setTimeout(() => setActionMsg(''), 4000);
          fetchBookings();
          window.dispatchEvent(new CustomEvent('equipai_booking_updated'));
        }}
      />
    </div>
  );
}
