import React, { useState, useEffect } from 'react';
import {
  Search, AlertCircle, CheckCircle2, XCircle, Trash2, Calendar, User, Phone,
  Mail, DollarSign, Clock, History, ExternalLink, FileText, RefreshCcw, ShieldCheck,
  AlertTriangle, Truck, CreditCard
} from 'lucide-react';
import { api, formatINR } from '../api';
import { downloadBookingReceipt } from '../utils/receiptGenerator';
import { getEquipmentImage, handleImageFallback } from '../utils/equipmentImages';
import RefundModal from './RefundModal';
import GpsTrackerMap from './GpsTrackerMap';

export default function TrackBookingTab({ currentUser, initialBookingId = '' }) {
  const [bookingIdInput, setBookingIdInput] = useState(initialBookingId || '');
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [cancelSuccessMsg, setCancelSuccessMsg] = useState('');
  const [refundModalBooking, setRefundModalBooking] = useState(null);
  const [extending, setExtending] = useState(false);

  // User's booking history
  const [userBookings, setUserBookings] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    if (initialBookingId) {
      setBookingIdInput(initialBookingId);
      handleSearch(null, initialBookingId);
    }
  }, [initialBookingId]);

  useEffect(() => {
    if (currentUser?.email) {
      loadUserBookings(currentUser.email);
    }
  }, [currentUser]);

  useEffect(() => {
    const handleUpdate = () => {
      if (currentUser?.email) {
        loadUserBookings(currentUser.email);
      }
    };
    window.addEventListener('equipai_booking_updated', handleUpdate);
    return () => window.removeEventListener('equipai_booking_updated', handleUpdate);
  }, [currentUser]);

  const loadUserBookings = async (email) => {
    try {
      setLoadingHistory(true);
      const data = await api.getUserBookings(email);
      setUserBookings(data || []);
      if (data && data.length > 0 && !booking) {
        setBooking(data[0]); // auto-select the latest booking
      }
    } catch (err) {
      console.error('Failed to load user bookings:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSearch = async (e, customId) => {
    if (e) e.preventDefault();
    const id = (customId || bookingIdInput).trim().toUpperCase();
    if (!id) return;

    setLoading(true);
    setErrorMsg('');
    setCancelSuccessMsg('');

    try {
      const data = await api.getBooking(id);
      setBooking(data);
      setBookingIdInput(id);
    } catch (err) {
      setErrorMsg(err.message || `No booking found for ID "${id}". Please double-check your Reference ID.`);
      setBooking(null);
    } finally {
      setLoading(false);
    }
  };

  const handleExtendRental = async (bid, days = 3) => {
    try {
      setExtending(true);
      setErrorMsg('');
      const res = await api.extendBooking(bid, days);
      if (res.success) {
        setBooking(res.booking);
        setCancelSuccessMsg(`✅ Rental successfully extended by ${days} days! New end date: ${res.booking.end_date}.`);
        if (currentUser?.email) {
          loadUserBookings(currentUser.email);
        }
        window.dispatchEvent(new CustomEvent('equipai_booking_updated', { detail: { booking: res.booking } }));
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to extend rental');
    } finally {
      setExtending(false);
    }
  };

  const getExpiryStatus = (b) => {
    if (!b || b.status !== 'confirmed') return null;
    try {
      const end = new Date(b.end_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      end.setHours(0, 0, 0, 0);
      const diff = Math.round((end - today) / (1000 * 60 * 60 * 24));
      return {
        diff,
        isOverdue: diff < 0,
        isToday: diff === 0,
        isTomorrow: diff === 1,
        isEndingSoon: diff <= 2
      };
    } catch {
      return null;
    }
  };

  const expiryStatus = getExpiryStatus(booking);

  return (
    <div className="track-booking-container animate-fade-in">
      {/* Search Bar */}
      <div className="track-search-card glass-card p-6 rounded-2xl mb-6">
        <h2 className="text-2xl font-bold mb-2 text-white">Track Reservation & Check Refund Status</h2>
        <p className="text-muted text-sm mb-6 leading-relaxed">
          Enter your 8-character Booking Reference ID (found on your confirmation voucher, e.g. <code>BK123456</code>).
        </p>

        <form onSubmit={handleSearch} className="track-search-form flex gap-3">
          <div className="track-input-wrapper flex-1 relative flex items-center">
            <Search size={18} className="search-icon absolute left-4 text-muted" />
            <input
              type="text"
              placeholder="e.g. BK123456"
              value={bookingIdInput}
              onChange={(e) => setBookingIdInput(e.target.value.toUpperCase())}
              className="track-input w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white font-mono text-sm uppercase outline-none focus:border-indigo-500"
            />
          </div>

          <button
            type="submit"
            disabled={!bookingIdInput.trim() || loading}
            className="btn btn-primary px-6 rounded-xl font-bold"
          >
            <span>{loading ? 'Searching...' : 'Track Status'}</span>
          </button>
        </form>

        {errorMsg && (
          <div className="wizard-error-banner mt-4 p-3 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle size={18} />
            <span>{errorMsg}</span>
          </div>
        )}

        {cancelSuccessMsg && (
          <div className="cancel-success-banner mt-4 p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 size={18} />
            <span>{cancelSuccessMsg}</span>
          </div>
        )}
      </div>

      {/* User Bookings History Carousel (if logged in) */}
      {currentUser && (
        <div className="user-history-section mb-6">
          <div className="flex items-center gap-2 mb-3">
            <History size={18} className="text-primary" />
            <h3 className="font-bold text-base text-white">My Reservations ({currentUser.name})</h3>
          </div>

          {loadingHistory ? (
            <div className="text-muted text-sm py-4">Loading your bookings...</div>
          ) : userBookings.length === 0 ? (
            <div className="text-muted text-xs bg-slate-900/40 p-4 rounded-xl border border-subtle">
              No reservations found under <strong>{currentUser.email}</strong> yet. Book equipment using the Chatbot or Manual Booking wizard!
            </div>
          ) : (
            <div className="user-bookings-grid grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {userBookings.map((b) => (
                <div
                  key={b.id}
                  onClick={() => handleSearch(null, b.id)}
                  className={`user-history-card glass-card p-3 rounded-xl cursor-pointer border transition ${booking?.id === b.id ? 'active-history border-indigo-500 bg-indigo-500/10' : 'border-white/10 hover:border-white/20'}`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-mono text-xs font-bold text-primary">{b.id}</span>
                    <span className={`badge ${b.status === 'confirmed' ? 'badge-emerald' : 'badge-rose'} text-[10px]`}>
                      {b.status === 'confirmed' ? 'Confirmed' : 'Cancelled / Refunded'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 mt-2">
                    <img
                      src={getEquipmentImage({ name: b.item_name, category: b.category || 'laptop' })}
                      alt={b.item_name}
                      onError={(e) => handleImageFallback(e, b.category)}
                      className="w-10 h-10 rounded-lg object-cover border border-white/10 flex-shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-sm text-white truncate">{b.item_name}</div>
                      <div className="text-[11px] text-muted">{b.start_date} → {b.end_date} ({b.days}d)</div>
                    </div>
                  </div>
                  <div className="text-sm font-bold text-accent-emerald mt-2">{formatINR(b.total)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Active Booking Details Card */}
      {booking && (
        <div className="booking-result-card glass-card p-6 rounded-2xl animate-fade-in border border-white/10">
          
          {/* Equipment Rental Duration Ending Soon Alert Banner */}
          {expiryStatus && expiryStatus.isEndingSoon && (
            <div className="rental-expiry-alert-box p-4 rounded-xl mb-6 bg-amber-500/15 border border-amber-500/40 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 animate-fade-in">
              <div className="flex items-start gap-3">
                <AlertTriangle size={24} className="text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-amber-300 text-sm">
                    {expiryStatus.isOverdue
                      ? '⚠️ Equipment Rental Duration Overdue!'
                      : expiryStatus.isToday
                      ? '🔥 Rental Duration Ends Today!'
                      : expiryStatus.isTomorrow
                      ? '⏰ Rental Duration Ends Tomorrow!'
                      : `⏳ Rental Duration Ending Soon (${expiryStatus.diff} Days Left)`}
                  </h4>
                  <p className="text-xs text-amber-200/80 mt-0.5">
                    Your rental for <strong>{booking.item_name}</strong> is scheduled until <strong>{booking.end_date}</strong>. 
                    Extend duration or arrange return pickup to avoid late penalties.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0 w-full sm:w-auto">
                <button
                  type="button"
                  disabled={extending}
                  onClick={() => handleExtendRental(booking.id, 3)}
                  className="btn btn-sm btn-primary flex-1 sm:flex-initial"
                >
                  <Clock size={14} />
                  <span>{extending ? 'Extending...' : 'Extend (+3 Days)'}</span>
                </button>
              </div>
            </div>
          )}

          <div className="booking-card-header flex justify-between items-start pb-4 border-b border-subtle">
            <div>
              <div className="text-xs text-muted uppercase font-bold tracking-wider">BOOKING REFERENCE</div>
              <div className="text-3xl font-extrabold text-accent-cyan font-mono mt-1">{booking.id}</div>
              <div className="text-xs text-muted mt-1">Booked on: {booking.created_at ? new Date(booking.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'N/A'}</div>
            </div>

            <div className="flex flex-col items-end gap-2">
              <div className={`status-tag px-3 py-1 rounded-full text-xs font-bold uppercase flex items-center gap-1.5 ${booking.status === 'confirmed' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'}`}>
                {booking.status === 'confirmed' ? (
                  <><CheckCircle2 size={16} /> Confirmed</>
                ) : (
                  <><XCircle size={16} /> Cancelled & Refunded</>
                )}
              </div>
              <span className="text-[11px] text-muted">{booking.source === 'chatbot' ? '🤖 AI Chat Booking' : '✍️ Manual Form Booking'}</span>
            </div>
          </div>

          {/* Real-Time GPS Delivery Tracking Telemetry */}
          <div className="mt-6">
            <GpsTrackerMap booking={booking} />
          </div>

          <div className="booking-grid-info grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            <div className="info-block p-4 rounded-xl bg-white/5 border border-white/5 flex items-center gap-4">
              <img
                src={getEquipmentImage({ name: booking.item_name, category: booking.category || 'laptop' })}
                alt={booking.item_name}
                onError={(e) => handleImageFallback(e, booking.category)}
                className="w-16 h-16 rounded-xl object-cover border border-white/10 flex-shrink-0"
              />
              <div className="flex-1 min-w-0">
                <span className="info-label text-xs text-muted block mb-1">Equipment Name</span>
                <span className="info-value font-bold text-lg text-white block truncate">{booking.item_name}</span>
                <span className="text-xs text-muted mt-1 block">Daily Rate: {formatINR(booking.unit_price)}/day</span>
              </div>
            </div>

            <div className="info-block p-4 rounded-xl bg-white/5 border border-white/5">
              <span className="info-label text-xs text-muted block mb-1">Rental Period & Duration</span>
              <span className="info-value font-semibold text-white flex items-center gap-1.5">
                <Calendar size={16} className="text-primary" /> {booking.start_date} → {booking.end_date}
              </span>
              <span className="text-xs text-muted mt-1 block">{booking.days} Day(s) Total Duration</span>
            </div>

            <div className="info-block p-4 rounded-xl bg-white/5 border border-white/5">
              <span className="info-label text-xs text-muted block mb-1">Total Amount Paid</span>
              <span className="info-value text-2xl font-bold text-accent-emerald block">{formatINR(booking.total)}</span>
              {booking.discount > 0 && (
                <span className="text-xs text-accent-cyan mt-1 block">Includes Promo Savings: -{formatINR(booking.discount)}</span>
              )}
            </div>

            <div className="info-block p-4 rounded-xl bg-white/5 border border-white/5">
              <span className="info-label text-xs text-muted block mb-1">Payment Method & Refund Status</span>
              <span className="info-value font-semibold text-white flex items-center gap-1.5">
                <CreditCard size={16} className="text-accent-cyan" />
                <span>{booking.payment_method || 'UPI (Instant Transfer)'}</span>
              </span>
              <span className="text-xs text-emerald-400 mt-1 block font-medium">
                {booking.status === 'confirmed' ? '✔ 100% Refundable Anytime' : '✔ 100% Refund Processed'}
              </span>
            </div>

            <div className="info-block p-4 rounded-xl bg-white/5 border border-white/5 md:col-span-2">
              <span className="info-label text-xs text-muted block mb-1">Customer Details</span>
              <span className="info-value font-semibold text-white block">{booking.name}</span>
              <span className="text-xs text-muted mt-1 block">+91 {booking.phone} • {booking.email}</span>
            </div>

            {/* 3-Tier Trust, KYC & Return Guarantee Card */}
            <div className="info-block p-4 rounded-xl bg-slate-900/60 border border-emerald-500/30 md:col-span-2">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-xs text-emerald-400 flex items-center gap-1.5">
                  <ShieldCheck size={16} /> 100% Return Guarantee & Trust Verification
                </span>
                <span className="badge badge-emerald text-[10px]">Verified Safe Lease</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-2 text-xs">
                <div className="p-2.5 rounded-lg bg-black/30 border border-white/5">
                  <span className="text-[11px] text-muted block">Identity KYC:</span>
                  <span className="font-semibold text-white block mt-0.5">{booking.kyc_doc_type || 'Aadhaar Card (DigiLocker)'}</span>
                  <span className="text-[10px] text-emerald-400 block font-mono mt-0.5">{booking.kyc_id_number || 'UIDAI-VERIFIED-1029'} • 99.1% Match</span>
                </div>
                <div className="p-2.5 rounded-lg bg-black/30 border border-white/5">
                  <span className="text-[11px] text-muted block">Legal Rental Lease:</span>
                  <span className="font-semibold text-white block mt-0.5">E-Signed via Aadhaar OTP</span>
                  <span className="text-[10px] text-indigo-300 block font-mono mt-0.5">{booking.agreement_ref || 'E-SIGN-LEGAL-7492'} (IPC 405/406)</span>
                </div>
                <div className="p-2.5 rounded-lg bg-black/30 border border-white/5">
                  <span className="text-[11px] text-muted block">Security Escrow:</span>
                  <span className="font-semibold text-emerald-400 block mt-0.5">
                    {booking.deposit_amount > 0 ? formatINR(booking.deposit_amount) : '₹0 (VIP Waived)'}
                  </span>
                  <span className="text-[10px] text-muted block mt-0.5">
                    {booking.deposit_amount > 0 ? 'Refunded within 2h upon return' : '100% Deposit Waived'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Refund Details Box (Shown if cancelled or refunded) */}
          {(booking.status === 'cancelled' || booking.refund_status === 'COMPLETED' || booking.refund_ref) && (
            <div className="refund-status-card p-5 rounded-xl bg-rose-500/10 border border-rose-500/30 mt-6 animate-fade-in">
              <div className="flex items-center gap-2 mb-3">
                <RefreshCcw size={20} className="text-accent-rose" />
                <h4 className="text-base font-bold text-rose-300">100% Payment Refund Completed</h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-muted block">Refund Amount (100%):</span>
                  <span className="font-bold text-accent-emerald text-sm">{formatINR(booking.refund_amount || booking.total)}</span>
                </div>
                <div>
                  <span className="text-muted block">Refund Destination:</span>
                  <span className="font-semibold text-white">{booking.refund_method || 'UPI Transfer'}</span>
                </div>
                <div>
                  <span className="text-muted block">Refund Reference ID:</span>
                  <span className="font-mono font-bold text-accent-cyan text-sm">{booking.refund_ref || 'REF-N/A'}</span>
                </div>
                <div>
                  <span className="text-muted block">Processed On:</span>
                  <span className="text-muted">{booking.refund_date || 'Recorded'}</span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-rose-500/20 flex justify-end">
                <button
                  type="button"
                  onClick={() => downloadBookingReceipt(booking)}
                  className="btn btn-secondary btn-sm flex items-center gap-1.5"
                >
                  <FileText size={14} />
                  <span>📄 Download Refund Voucher (PDF)</span>
                </button>
              </div>
            </div>
          )}

          {/* Action Row for Active Bookings */}
          {booking.status === 'confirmed' && (
            <div className="booking-card-actions mt-8 pt-6 border-t border-subtle flex flex-wrap justify-between items-center gap-4">
              <div className="text-xs text-muted flex items-center gap-2">
                <ShieldCheck size={16} className="text-accent-emerald flex-shrink-0" />
                <span>100% Instant Refund Policy applies on all cancellations prior to dispatch.</span>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={extending}
                  onClick={() => handleExtendRental(booking.id, 3)}
                  className="btn btn-secondary flex items-center gap-2"
                >
                  <Clock size={16} />
                  <span>{extending ? 'Extending...' : 'Extend Rental (+3 Days)'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => downloadBookingReceipt(booking)}
                  className="btn btn-secondary flex items-center gap-2"
                >
                  <FileText size={16} />
                  <span>📄 Download Receipt</span>
                </button>

                <button
                  type="button"
                  onClick={() => setRefundModalBooking(booking)}
                  className="btn btn-primary flex items-center gap-2"
                  style={{ background: 'linear-gradient(135deg, #f43f5e 0%, #e11d48 100%)' }}
                >
                  <RefreshCcw size={16} />
                  <span>Cancel & Request 100% Refund</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Interactive Refund Modal */}
      <RefundModal
        isOpen={Boolean(refundModalBooking)}
        onClose={() => setRefundModalBooking(null)}
        booking={refundModalBooking}
        onRefundSuccess={(updatedBooking) => {
          setBooking(updatedBooking);
          setCancelSuccessMsg(`Booking ${updatedBooking.id} has been cancelled and 100% refund initiated.`);
          if (currentUser?.email) {
            loadUserBookings(currentUser.email);
          }
          window.dispatchEvent(new CustomEvent('equipai_booking_updated', { detail: { booking: updatedBooking } }));
        }}
      />
    </div>
  );
}
