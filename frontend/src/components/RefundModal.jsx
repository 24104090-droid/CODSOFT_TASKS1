import React, { useState } from 'react';
import { X, RefreshCcw, CheckCircle, AlertCircle, ShieldCheck, Wallet, CreditCard, Smartphone } from 'lucide-react';
import { api, formatINR } from '../api';
import { downloadBookingReceipt } from '../utils/receiptGenerator';

export default function RefundModal({ isOpen, onClose, booking, onRefundSuccess }) {
  const [method, setMethod] = useState('UPI');
  const [destination, setDestination] = useState('');
  const [reason, setReason] = useState('Change of schedule / event postponed');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [completedBooking, setCompletedBooking] = useState(null);

  if (!isOpen || !booking) return null;

  const handleProcessRefund = async (e) => {
    e.preventDefault();
    if (method === 'UPI' && !destination.trim()) {
      setError('Please enter a valid UPI ID (e.g. yourname@okaxis)');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const res = await api.cancelAndRefundBooking(booking.id, method, destination, reason);
      if (res.success && res.booking) {
        setCompletedBooking(res.booking);
        if (onRefundSuccess) onRefundSuccess(res.booking);
      } else {
        setError('Refund request failed. Please try again.');
      }
    } catch (err) {
      setError(err.message || 'Failed to process refund.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setCompletedBooking(null);
    setError('');
    setDestination('');
    onClose();
  };

  return (
    <div className="modal-backdrop animate-fade-in" onClick={handleClose}>
      <div className="modal-dialog glass-card refund-modal-dialog" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <RefreshCcw className="text-accent-rose" size={24} />
            <div>
              <h3 className="text-xl font-bold">Cancel Booking & Process Refund</h3>
              <p className="text-xs text-muted">100% Full Refund Guarantee • Zero Cancellation Fees</p>
            </div>
          </div>
          <button type="button" className="modal-close-btn" onClick={handleClose}>
            <X size={20} />
          </button>
        </div>

        {completedBooking ? (
          /* Success Screen */
          <div className="refund-success-body text-center py-6 animate-fade-in">
            <div className="success-icon-circle mx-auto mb-4 bg-emerald-900/30 text-accent-emerald p-4 rounded-full w-16 h-16 flex items-center justify-center">
              <CheckCircle size={36} />
            </div>
            <h4 className="text-2xl font-bold text-emerald-400">Refund Processed Successfully!</h4>
            <p className="text-muted text-sm mt-2 max-w-md mx-auto">
              Your booking <strong>{completedBooking.id}</strong> has been cancelled. A 100% full refund of{' '}
              <strong className="text-white">{formatINR(completedBooking.refund_amount || completedBooking.total)}</strong> has been initiated.
            </p>

            <div className="refund-receipt-details glass-card mt-5 p-4 text-left max-w-md mx-auto text-sm">
              <div className="flex justify-between py-1 border-b border-subtle">
                <span className="text-muted">Refund Reference:</span>
                <span className="font-mono font-bold text-accent-cyan">{completedBooking.refund_ref}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-subtle">
                <span className="text-muted">Refund Destination:</span>
                <span className="font-semibold">{completedBooking.refund_method}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-subtle">
                <span className="text-muted">Amount Credited:</span>
                <span className="font-bold text-accent-emerald">{formatINR(completedBooking.refund_amount || completedBooking.total)}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-muted">Estimated Time:</span>
                <span className="text-muted">Within 15 - 30 minutes</span>
              </div>
            </div>

            <div className="flex gap-3 justify-center mt-6">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => downloadBookingReceipt(completedBooking)}
              >
                📄 Download Refund Receipt
              </button>
              <button type="button" className="btn btn-primary" onClick={handleClose}>
                Done
              </button>
            </div>
          </div>
        ) : (
          /* Form Screen */
          <form onSubmit={handleProcessRefund} className="refund-form-body mt-4">
            {error && (
              <div className="alert-box error mb-4 flex items-center gap-2">
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
            )}

            {/* Booking Summary Box */}
            <div className="booking-summary-box glass-card p-3 mb-4">
              <div className="flex justify-between items-center">
                <div>
                  <span className="text-xs text-muted block">Booking Reference</span>
                  <span className="font-bold text-accent-cyan text-base">{booking.id}</span>
                </div>
                <div className="text-right">
                  <span className="text-xs text-muted block">Refund Amount (100%)</span>
                  <span className="font-bold text-accent-emerald text-lg">{formatINR(booking.total)}</span>
                </div>
              </div>
              <div className="mt-2 text-xs text-muted">
                Equipment: <strong className="text-white">{booking.item_name}</strong> ({booking.days} days: {booking.start_date} to {booking.end_date})
              </div>
            </div>

            {/* Refund Destination Selection */}
            <div className="form-group mb-4">
              <label className="block text-sm font-semibold mb-2">Select Refund Destination:</label>
              <div className="refund-method-options grid grid-cols-3 gap-2">
                <div
                  className={`refund-method-card ${method === 'UPI' ? 'selected' : ''}`}
                  onClick={() => setMethod('UPI')}
                >
                  <Smartphone size={20} className="text-primary mb-1" />
                  <span className="text-xs font-bold">UPI / GPay</span>
                  <span className="text-[10px] text-muted">Instant Transfer</span>
                </div>

                <div
                  className={`refund-method-card ${method === 'BANK_CARD' ? 'selected' : ''}`}
                  onClick={() => setMethod('BANK_CARD')}
                >
                  <CreditCard size={20} className="text-accent-purple mb-1" />
                  <span className="text-xs font-bold">Original Card</span>
                  <span className="text-[10px] text-muted">Direct Reverse</span>
                </div>

                <div
                  className={`refund-method-card ${method === 'WALLET' ? 'selected' : ''}`}
                  onClick={() => setMethod('WALLET')}
                >
                  <Wallet size={20} className="text-accent-amber mb-1" />
                  <span className="text-xs font-bold">Store Wallet</span>
                  <span className="text-[10px] text-accent-emerald">+5% Bonus</span>
                </div>
              </div>
            </div>

            {/* Conditional input based on method */}
            {method === 'UPI' && (
              <div className="form-group mb-4">
                <label className="block text-xs font-semibold mb-1">Enter your UPI ID (GPay / PhonePe / Paytm):</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. yourname@okhdfcbank or 9876543210@paytm"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  required
                />
              </div>
            )}

            {method === 'BANK_CARD' && (
              <div className="p-3 glass-card mb-4 text-xs text-muted">
                ℹ️ The full amount will be reversed directly back to the bank card / net banking account you used for booking.
              </div>
            )}

            {method === 'WALLET' && (
              <div className="p-3 glass-card mb-4 text-xs text-accent-emerald border border-emerald-500/30">
                ✨ <strong>Special Bonus:</strong> You will receive <strong>{formatINR(Math.round(booking.total * 1.05))}</strong> (Includes +5% bonus credit) in your EquipAI Wallet immediately for your next rental!
              </div>
            )}

            {/* Reason for Cancellation */}
            <div className="form-group mb-4">
              <label className="block text-xs font-semibold mb-1">Reason for cancellation (optional):</label>
              <select
                className="input-field text-sm"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              >
                <option value="Change of schedule / event postponed">Change of schedule / event postponed</option>
                <option value="Booked incorrect dates or equipment">Booked incorrect dates or equipment</option>
                <option value="Found alternative equipment">Found alternative equipment</option>
                <option value="Personal emergency">Personal emergency</option>
                <option value="Other reason">Other reason</option>
              </select>
            </div>

            <div className="trust-badge flex items-center gap-2 text-xs text-muted mb-4">
              <ShieldCheck size={16} className="text-accent-emerald flex-shrink-0" />
              <span>Full refund is guaranteed under EquipAI Zero-Deduction Policy.</span>
            </div>

            <div className="modal-actions flex justify-end gap-3 mt-4">
              <button type="button" className="btn btn-secondary" onClick={handleClose} disabled={loading}>
                Keep Booking
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                style={{ background: 'linear-gradient(135deg, #f43f5e 0%, #e11d48 100%)' }}
                disabled={loading}
              >
                {loading ? 'Processing Refund...' : 'Confirm & Process 100% Refund'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
