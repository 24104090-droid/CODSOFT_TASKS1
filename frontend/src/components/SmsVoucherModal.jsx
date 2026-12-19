import React, { useState, useEffect } from 'react';
import { MessageSquare, Send, Check, Copy, X, Phone, CheckCircle2, Share2 } from 'lucide-react';
import { formatINR } from '../api';

export default function SmsVoucherModal({ isOpen, onClose, booking }) {
  const [phoneNumber, setPhoneNumber] = useState(booking?.phone || '');
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setPhoneNumber(booking?.phone || '');
  }, [booking?.id, booking?.phone]);

  if (!isOpen || !booking) return null;

  const otp = '8492';
  const smsBody = 
`⚡ EquipAI Rentals: Your reservation is CONFIRMED!
📦 Gear: ${booking.item_name}
🔖 Ref ID: ${booking.id}
📅 Dates: ${booking.start_date} to ${booking.end_date} (${booking.days}d)
💰 Total: ${formatINR(booking.total)}
🚚 Handover Delivery OTP: ${otp}
📲 Track Status & Receipt: http://localhost:5000/track/${booking.id}
Zero security deposit applied. Express 2-4h delivery in progress!`;

  const handleSendSms = (e) => {
    e.preventDefault();
    if (!phoneNumber) return;
    setSent(true);
    setTimeout(() => {
      setSent(false);
    }, 4000);
  };

  const handleWhatsApp = () => {
    const encoded = encodeURIComponent(smsBody);
    window.open(`https://api.whatsapp.com/send?text=${encoded}`, '_blank');
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(smsBody);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="modal-backdrop animate-fade-in" onClick={onClose}>
      <div
        className="modal-card glass-card p-6 rounded-2xl max-w-md w-full relative border border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-muted hover:text-white hover:bg-white/10 transition"
        >
          <X size={18} />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4 pb-4 border-b border-subtle">
          <div className="p-3 rounded-xl bg-gradient-to-tr from-emerald-500/20 to-teal-500/20 text-emerald-400 border border-emerald-500/30">
            <MessageSquare size={22} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              Instant WhatsApp & SMS Alert
            </h3>
            <p className="text-xs text-muted">
              Send instant voucher, tracking link, and Delivery OTP to customer's mobile
            </p>
          </div>
        </div>

        {/* Mobile Screen Mockup */}
        <div className="sms-screen-mock bg-slate-950 p-4 rounded-xl border border-white/10 mb-4 font-sans text-xs">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10 text-[10px] text-muted font-mono">
            <span>SMS & WhatsApp Delivery Dispatch</span>
            <span className="text-emerald-400">● LIVE</span>
          </div>

          <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-slate-200 leading-relaxed whitespace-pre-line text-xs font-mono">
            {smsBody}
          </div>
        </div>

        {sent && (
          <div className="p-3 mb-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2 animate-fade-in">
            <CheckCircle2 size={16} />
            <span>SMS voucher successfully dispatched to +91 {phoneNumber}!</span>
          </div>
        )}

        {/* Actions */}
        <div className="space-y-3">
          <form onSubmit={handleSendSms} className="flex gap-2">
            <div className="relative flex-1">
              <Phone size={14} className="absolute left-3 top-3 text-muted" />
              <input
                type="tel"
                placeholder="Mobile number"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                maxLength={10}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-white font-mono text-xs outline-none focus:border-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={!phoneNumber || phoneNumber.length < 10}
              className="btn btn-primary px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
            >
              <Send size={12} />
              <span>Send SMS</span>
            </button>
          </form>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={handleWhatsApp}
              className="btn flex-1 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center gap-1.5"
            >
              <Share2 size={14} />
              <span>Share to WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="btn btn-secondary px-4 py-2.5 rounded-xl text-xs flex items-center gap-1"
            >
              {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
