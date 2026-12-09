import React, { useState, useEffect } from 'react';
import {
  TrendingUp, Package, Truck, CheckCircle2, AlertCircle, RefreshCw, Plus,
  Trash2, DollarSign, Users, ShieldCheck, Search, Filter, ArrowUpRight,
  ExternalLink, Edit3, X, Check, Eye, Navigation, ArrowLeft, LogOut, Radio, MapPin
} from 'lucide-react';
import { api, formatINR } from '../api';
import { getEquipmentImage, handleImageFallback } from '../utils/equipmentImages';
import GpsTrackerMap from './GpsTrackerMap';

export default function AdminPortalTab({ currentUser, onExitAdmin, onAdminSignOut, adminUser }) {
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [activeSubTab, setActiveSubTab] = useState('orders'); // 'orders' | 'gps' | 'inventory'
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGpsBooking, setSelectedGpsBooking] = useState(null);

  // Add Equipment Modal State
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newEquip, setNewEquip] = useState({
    name: '',
    category: 'camera',
    brand: '',
    price_per_day: 1500,
    stock: 2,
    image: ''
  });
  const [addingEquip, setAddingEquip] = useState(false);
  const [actionSuccessMsg, setActionSuccessMsg] = useState('');

  const loadAdminData = async () => {
    try {
      setLoading(true);
      const [statsData, bookingsData, equipData] = await Promise.all([
        api.getAdminStats(),
        api.getAdminBookings(statusFilter),
        api.getEquipment()
      ]);
      setStats(statsData);
      setBookings(bookingsData || []);
      setEquipment(equipData || []);
      if (bookingsData && bookingsData.length > 0 && !selectedGpsBooking) {
        // default select first active or dispatched booking for GPS
        const active = bookingsData.find(b => b.status === 'dispatched' || b.status === 'in_transit') || bookingsData[0];
        setSelectedGpsBooking(active);
      }
    } catch (err) {
      console.warn('Failed to load admin dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [statusFilter]);

  const handleUpdateStatus = async (bid, newStatus) => {
    try {
      const res = await api.updateAdminBookingStatus(bid, newStatus);
      if (res.success) {
        setActionSuccessMsg(`Booking ${bid} updated to "${newStatus.toUpperCase()}"!`);
        setTimeout(() => setActionSuccessMsg(''), 3000);
        loadAdminData();
        if (selectedGpsBooking?.id === bid) {
          setSelectedGpsBooking({ ...selectedGpsBooking, status: newStatus });
        }
        window.dispatchEvent(new CustomEvent('equipai_booking_updated'));
      }
    } catch (err) {
      alert(err.message || 'Status update failed');
    }
  };

  const handleAddEquipment = async (e) => {
    e.preventDefault();
    if (!newEquip.name || !newEquip.brand) return;
    try {
      setAddingEquip(true);
      const res = await api.addAdminEquipment(newEquip);
      if (res.success) {
        setAddModalOpen(false);
        setNewEquip({ name: '', category: 'camera', brand: '', price_per_day: 1500, stock: 2, image: '' });
        setActionSuccessMsg(`Equipment "${res.item.name}" added to fleet catalog!`);
        setTimeout(() => setActionSuccessMsg(''), 3000);
        loadAdminData();
      }
    } catch (err) {
      alert(err.message || 'Failed to add equipment');
    } finally {
      setAddingEquip(false);
    }
  };

  const handleDeleteEquipment = async (eid) => {
    if (!window.confirm(`Are you sure you want to remove ${eid} from the rental fleet?`)) return;
    try {
      const res = await api.deleteAdminEquipment(eid);
      if (res.success) {
        loadAdminData();
      }
    } catch (err) {
      alert(err.message || 'Failed to delete equipment');
    }
  };

  const handleStockAdjust = async (eid, currentStock, delta) => {
    const newStock = Math.max(0, currentStock + delta);
    try {
      await api.updateAdminEquipment(eid, { stock: newStock });
      setEquipment((prev) => prev.map((it) => it.id === eid ? { ...it, stock: newStock } : it));
    } catch (err) {
      console.warn('Failed to adjust stock:', err);
    }
  };

  const filteredBookings = bookings.filter((b) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      b.id?.toLowerCase().includes(q) ||
      b.item_name?.toLowerCase().includes(q) ||
      b.name?.toLowerCase().includes(q) ||
      b.phone?.includes(q) ||
      b.email?.toLowerCase().includes(q)
    );
  });

  const activeDispatches = bookings.filter(b => b.status === 'dispatched' || b.status === 'in_transit');

  return (
    <div className="admin-portal-container animate-fade-in">
      {/* Top Admin Security Navbar */}
      <div className="admin-header-card glass-card">
        <div className="admin-header-title-group">
          <div className="admin-title-row">
            <h2>⚡ EquipAI Operations & Fleet Hub</h2>
            <span className="badge badge-emerald text-xs">Admin Verified</span>
            <span className="badge badge-indigo text-xs">Password: Admin@123 Verified</span>
          </div>
          <p className="text-xs text-muted">
            Authenticated Admin: <strong className="text-white">{adminUser?.name || 'Operations Super Admin'}</strong> • Chennai Central Hub • Fleet Dispatch Controls
          </p>
        </div>

        <div className="admin-header-actions">
          <button
            onClick={loadAdminData}
            disabled={loading}
            className="btn btn-secondary btn-sm flex items-center gap-1.5"
            title="Refresh database records"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Refresh Data</span>
          </button>

          <button
            onClick={() => setAddModalOpen(true)}
            className="btn btn-primary btn-sm flex items-center gap-1.5 font-bold"
          >
            <Plus size={16} />
            <span>Add Equipment</span>
          </button>

          {onExitAdmin && (
            <button
              onClick={onExitAdmin}
              className="btn btn-secondary btn-sm flex items-center gap-1.5"
              title="Return to the customer equipment store"
            >
              <ArrowLeft size={14} />
              <span>Back to Store</span>
            </button>
          )}

          {onAdminSignOut && (
            <button
              onClick={onAdminSignOut}
              className="btn btn-secondary btn-sm text-rose flex items-center gap-1.5"
              title="Lock Admin Console and sign out"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Lock / Sign Out</span>
            </button>
          )}
        </div>
      </div>

      {actionSuccessMsg && (
        <div className="admin-alert-banner animate-fade-in">
          <CheckCircle2 size={16} />
          <span>{actionSuccessMsg}</span>
        </div>
      )}

      {/* KPI Cards Row */}
      {stats && (
        <div className="admin-kpi-grid">
          <div className="admin-kpi-card glass-card">
            <div className="admin-kpi-top">
              <span>Gross Rental Revenue</span>
              <DollarSign size={16} className="text-emerald-400" />
            </div>
            <div className="admin-kpi-val text-white">{formatINR(stats.total_revenue)}</div>
            <div className="admin-kpi-sub text-emerald-400">● Active confirmed cash flow</div>
          </div>

          <div className="admin-kpi-card glass-card">
            <div className="admin-kpi-top">
              <span>Active Field Rentals</span>
              <Package size={16} className="text-indigo-400" />
            </div>
            <div className="admin-kpi-val text-white">{stats.active_rentals} units</div>
            <div className="admin-kpi-sub text-indigo-300">In customer possession</div>
          </div>

          <div className="admin-kpi-card glass-card">
            <div className="admin-kpi-top">
              <span>Total Fleet Catalog</span>
              <ShieldCheck size={16} className="text-cyan-400" />
            </div>
            <div className="admin-kpi-val text-white">{stats.total_inventory_items} items</div>
            <div className="admin-kpi-sub text-cyan-300">With Real Photography</div>
          </div>

          <div className="admin-kpi-card glass-card">
            <div className="admin-kpi-top">
              <span>Processed 100% Refunds</span>
              <RefreshCw size={16} className="text-amber-400" />
            </div>
            <div className="admin-kpi-val text-white">{formatINR(stats.refunded_revenue)}</div>
            <div className="admin-kpi-sub text-amber-300">{stats.cancelled_rentals} cancelled orders settled</div>
          </div>
        </div>
      )}

      {/* Sub-tab Navigation */}
      <div className="admin-subtabs-bar">
        <button
          onClick={() => setActiveSubTab('orders')}
          className={`admin-subtab-btn ${activeSubTab === 'orders' ? 'active' : ''}`}
        >
          <span>📦 Orders & Dispatches ({bookings.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('gps')}
          className={`admin-subtab-btn ${activeSubTab === 'gps' ? 'active' : ''}`}
        >
          <span className="flex items-center gap-1.5">
            <Radio size={14} className="text-cyan-400 animate-pulse" />
            <span>🛰️ Live GPS Fleet Dispatch ({activeDispatches.length} In-Transit)</span>
          </span>
        </button>

        <button
          onClick={() => setActiveSubTab('inventory')}
          className={`admin-subtab-btn ${activeSubTab === 'inventory' ? 'active' : ''}`}
        >
          <span>🛠️ Fleet Inventory & Images ({equipment.length})</span>
        </button>
      </div>

      {/* Tab 1: Orders Management */}
      {activeSubTab === 'orders' && (
        <div className="admin-section-card glass-card">
          <div className="admin-controls-row">
            {/* Search */}
            <div className="admin-search-box">
              <Search size={16} className="admin-search-icon" />
              <input
                type="text"
                placeholder="Search orders by ID, Customer Name, Phone, or Equipment..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Filter pills */}
            <div className="admin-filter-pills">
              {['all', 'confirmed', 'dispatched', 'delivered', 'returned', 'cancelled'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`admin-filter-pill ${statusFilter === st ? 'active' : ''}`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Orders Table */}
          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order Ref</th>
                  <th>Customer</th>
                  <th>Equipment Item</th>
                  <th>Dates</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Live GPS</th>
                  <th style={{ textAlign: 'right' }}>Dispatch Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                      No orders found matching current criteria.
                    </td>
                  </tr>
                ) : (
                  filteredBookings.map((b) => (
                    <tr key={b.id}>
                      <td className="admin-order-id">{b.id}</td>
                      <td>
                        <div className="admin-cust-name flex items-center gap-1.5">
                          <span>{b.name}</span>
                          <span className="badge badge-emerald text-[9px] py-0 px-1">KYC ✔</span>
                        </div>
                        <div className="admin-cust-contact">{b.phone} • {b.email}</div>
                      </td>
                      <td className="admin-gear-name">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={getEquipmentImage({ name: b.item_name, category: b.category || 'laptop' })}
                            alt={b.item_name}
                            onError={(e) => handleImageFallback(e, b.category)}
                            className="w-9 h-9 rounded-lg object-cover border border-white/10 flex-shrink-0"
                          />
                          <span className="truncate max-w-[160px] font-semibold text-white">{b.item_name}</span>
                        </div>
                      </td>
                      <td>
                        <span>{b.start_date} → {b.end_date}</span>
                        <span className="text-muted" style={{ marginLeft: '6px' }}>({b.days}d)</span>
                      </td>
                      <td className="admin-price-cell">{formatINR(b.total)}</td>
                      <td>
                        <span className={`badge ${
                          b.status === 'confirmed' ? 'badge-emerald' :
                          b.status === 'dispatched' ? 'badge-indigo' :
                          b.status === 'delivered' ? 'badge-cyan' :
                          b.status === 'returned' ? 'badge-slate' : 'badge-rose'
                        } text-[10px] uppercase font-mono`}>
                          {b.status}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedGpsBooking(b);
                            setActiveSubTab('gps');
                          }}
                          className="btn btn-secondary btn-sm text-xs flex items-center gap-1 text-cyan-400 hover:text-cyan-300"
                          title="Open Live GPS tracker for this order"
                        >
                          <Navigation size={12} />
                          <span>Track GPS</span>
                        </button>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {b.status === 'confirmed' && (
                          <button
                            onClick={() => handleUpdateStatus(b.id, 'dispatched')}
                            className="admin-action-btn-dispatch dispatched"
                          >
                            <span>Dispatch 🚚</span>
                          </button>
                        )}
                        {b.status === 'dispatched' && (
                          <button
                            onClick={() => handleUpdateStatus(b.id, 'delivered')}
                            className="admin-action-btn-dispatch delivered"
                          >
                            <span>Delivered 📦</span>
                          </button>
                        )}
                        {b.status === 'delivered' && (
                          <button
                            onClick={() => handleUpdateStatus(b.id, 'returned')}
                            className="admin-action-btn-dispatch returned"
                          >
                            <span>Returned ✅</span>
                          </button>
                        )}
                        {b.status === 'cancelled' && (
                          <span style={{ fontSize: '11px', color: '#fb7185', fontFamily: 'monospace' }}>
                            {b.refund_status === 'COMPLETED' ? 'Refunded' : 'Refund Needed'}
                          </span>
                        )}
                        {b.status === 'returned' && (
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Archived</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Live GPS Fleet Dispatch View */}
      {activeSubTab === 'gps' && (
        <div className="admin-gps-fleet-section animate-fade-in">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Active Dispatches Selector */}
            <div className="glass-card p-5 rounded-2xl flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Radio size={16} className="text-cyan-400 animate-pulse" />
                  <h3 className="font-bold text-white text-base">Active Fleet Couriers</h3>
                </div>
                <span className="badge badge-cyan text-xs">{bookings.length} Orders</span>
              </div>
              <p className="text-xs text-muted">
                Select an order below to inspect real-time RTK GPS telemetry, vehicle position, and driver contact.
              </p>

              <div className="admin-gps-order-list flex flex-col gap-2.5 max-h-[500px] overflow-y-auto pr-1">
                {bookings.map((b) => (
                  <div
                    key={b.id}
                    onClick={() => setSelectedGpsBooking(b)}
                    className={`p-3 rounded-xl cursor-pointer border transition ${
                      selectedGpsBooking?.id === b.id
                        ? 'border-cyan-500 bg-cyan-500/15'
                        : 'border-white/10 hover:border-white/20 bg-slate-900/40'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-mono text-xs font-bold text-cyan-400">{b.id}</span>
                      <span className={`badge ${
                        b.status === 'confirmed' ? 'badge-emerald' :
                        b.status === 'dispatched' ? 'badge-indigo' :
                        b.status === 'delivered' ? 'badge-cyan' : 'badge-slate'
                      } text-[10px]`}>
                        {b.status}
                      </span>
                    </div>

                    <div className="font-semibold text-sm text-white mt-1.5 truncate">{b.item_name}</div>
                    <div className="text-xs text-muted mt-0.5">{b.name} • {b.phone}</div>

                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/5 text-[11px]">
                      <span className="text-slate-300 font-mono">Van: TN-09-EV-3184</span>
                      <span className="text-emerald-400 font-bold">{formatINR(b.total)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Live GPS Tracker Map */}
            <div className="lg:col-span-2">
              {selectedGpsBooking ? (
                <div>
                  <div className="flex items-center justify-between mb-3 px-1">
                    <div className="flex items-center gap-2">
                      <MapPin size={16} className="text-primary" />
                      <span className="font-bold text-white text-sm">
                        Tracking Order: <strong className="font-mono text-cyan-400">{selectedGpsBooking.id}</strong> ({selectedGpsBooking.item_name})
                      </span>
                    </div>

                    {/* Quick status updater */}
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted">Update Status:</span>
                      <button
                        onClick={() => handleUpdateStatus(selectedGpsBooking.id, 'dispatched')}
                        className={`btn btn-xs py-1 px-2 ${selectedGpsBooking.status === 'dispatched' ? 'btn-primary' : 'btn-secondary'}`}
                      >
                        Dispatched
                      </button>
                      <button
                        onClick={() => handleUpdateStatus(selectedGpsBooking.id, 'delivered')}
                        className={`btn btn-xs py-1 px-2 ${selectedGpsBooking.status === 'delivered' ? 'btn-primary' : 'btn-secondary'}`}
                      >
                        Delivered
                      </button>
                    </div>
                  </div>

                  <GpsTrackerMap booking={selectedGpsBooking} />
                </div>
              ) : (
                <div className="glass-card p-12 text-center text-muted rounded-2xl">
                  Select an order on the left to monitor live GPS coordinates.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Inventory Management */}
      {activeSubTab === 'inventory' && (
        <div className="admin-section-card glass-card">
          <div className="admin-controls-row">
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#ffffff', margin: 0 }}>
              Active Equipment Fleet ({equipment.length} Units with Real Images)
            </h3>
            <button
              onClick={() => setAddModalOpen(true)}
              className="btn btn-primary btn-sm flex items-center gap-1.5 text-xs font-bold"
            >
              <Plus size={15} />
              <span>Add New Equipment</span>
            </button>
          </div>

          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Item ID</th>
                  <th>Product Photography & Name</th>
                  <th>Category</th>
                  <th>Brand</th>
                  <th>Daily Rent Rate</th>
                  <th>Hub Units Stock</th>
                  <th style={{ textAlign: 'right' }}>Delete</th>
                </tr>
              </thead>
              <tbody>
                {equipment.map((it) => (
                  <tr key={it.id}>
                    <td className="admin-order-id">{it.id}</td>
                    <td>
                      <div className="flex items-center gap-3">
                        <img
                          src={getEquipmentImage(it)}
                          alt={it.name}
                          onError={(e) => handleImageFallback(e, it.category)}
                          className="w-12 h-12 rounded-xl object-cover border border-white/10 flex-shrink-0"
                        />
                        <div>
                          <div className="font-bold text-white text-sm">{it.name}</div>
                          <div className="text-[11px] text-muted">{it.brand} • {it.category}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-indigo text-[10px] capitalize">{it.category}</span>
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>{it.brand}</td>
                    <td className="admin-price-cell">{formatINR(it.price_per_day)}/day</td>
                    <td>
                      <div className="admin-stock-control">
                        <button
                          onClick={() => handleStockAdjust(it.id, it.stock || 1, -1)}
                          className="admin-stock-btn"
                          title="Decrease Stock"
                        >
                          -
                        </button>
                        <span className="admin-stock-num">{it.stock || 1}</span>
                        <button
                          onClick={() => handleStockAdjust(it.id, it.stock || 1, 1)}
                          className="admin-stock-btn"
                          title="Increase Stock"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        onClick={() => handleDeleteEquipment(it.id)}
                        className="admin-delete-btn"
                        title="Delete Equipment"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Equipment Modal */}
      {addModalOpen && (
        <div className="admin-modal-backdrop animate-fade-in" onClick={() => setAddModalOpen(false)}>
          <div
            className="admin-modal-card glass-card"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setAddModalOpen(false)}
              className="admin-modal-close"
              title="Close Modal"
            >
              <X size={18} />
            </button>

            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#ffffff', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Plus size={20} className="text-indigo-400" />
              <span>Add Equipment to Rental Fleet</span>
            </h3>

            <form onSubmit={handleAddEquipment} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="admin-form-group">
                <label>Equipment Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sony FX6 Cinema Camera"
                  value={newEquip.name}
                  onChange={(e) => setNewEquip({ ...newEquip, name: e.target.value })}
                  className="admin-form-input"
                />
              </div>

              <div className="admin-form-grid-2">
                <div className="admin-form-group">
                  <label>Category *</label>
                  <select
                    value={newEquip.category}
                    onChange={(e) => setNewEquip({ ...newEquip, category: e.target.value })}
                    className="admin-form-input"
                    style={{ textTransform: 'capitalize' }}
                  >
                    <option value="camera">Camera</option>
                    <option value="laptop">Laptop</option>
                    <option value="gaming">Gaming</option>
                    <option value="audio">Audio</option>
                    <option value="headphones">Headphones</option>
                    <option value="projector">Projector</option>
                    <option value="smartphone">Smartphone</option>
                  </select>
                </div>

                <div className="admin-form-group">
                  <label>Brand *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sony, Apple, DJI"
                    value={newEquip.brand}
                    onChange={(e) => setNewEquip({ ...newEquip, brand: e.target.value })}
                    className="admin-form-input"
                  />
                </div>
              </div>

              <div className="admin-form-grid-2">
                <div className="admin-form-group">
                  <label>Daily Rent (₹) *</label>
                  <input
                    type="number"
                    required
                    min={100}
                    value={newEquip.price_per_day}
                    onChange={(e) => setNewEquip({ ...newEquip, price_per_day: Number(e.target.value) })}
                    className="admin-form-input font-mono"
                  />
                </div>

                <div className="admin-form-group">
                  <label>Stock Units *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newEquip.stock}
                    onChange={(e) => setNewEquip({ ...newEquip, stock: Number(e.target.value) })}
                    className="admin-form-input font-mono"
                  />
                </div>
              </div>

              <div className="admin-form-group">
                <label>Image URL (Optional - or auto-assigned)</label>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  value={newEquip.image}
                  onChange={(e) => setNewEquip({ ...newEquip, image: e.target.value })}
                  className="admin-form-input"
                />
              </div>

              <div style={{ paddingTop: '8px' }}>
                <button
                  type="submit"
                  disabled={addingEquip}
                  className="btn btn-primary w-full py-2.5 rounded-xl font-bold flex items-center justify-center gap-2"
                >
                  <span>{addingEquip ? 'Adding to Fleet...' : 'Add Equipment to Catalog'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
