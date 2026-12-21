import React, { useState, useEffect, useRef } from 'react';
import {
  Send, Bot, User, Mic, MicOff, Sparkles, Brain, CheckCircle2, ChevronRight,
  Layers, ArrowRight, Copy, Check, MousePointerClick, RefreshCw, FileText,
  Clock, XCircle, ShieldCheck, Tag, AlertTriangle, Truck, Volume2, VolumeX,
  Share2, Camera, MessageSquare
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { api, formatINR } from '../api';
import { downloadBookingReceipt } from '../utils/receiptGenerator';
import { getEquipmentImage, handleImageFallback } from '../utils/equipmentImages';
import RefundModal from './RefundModal';
import SmsVoucherModal from './SmsVoucherModal';
import ConditionScannerModal from './ConditionScannerModal';

export default function ChatTab({
  sessionId,
  onSelectEquipmentForWizard,
  onOpenManualBooking,
  resetCounter,
  currentUser,
  pendingPrompt,
  onConsumePendingPrompt
}) {
  const [messages, setMessages] = useState(() => {
    try {
      const saved = sessionStorage.getItem('equipai_chat_msgs_' + sessionId);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Failed to load saved chat messages:', e);
    }
    return [];
  });
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [quickChips, setQuickChips] = useState([]);
  const [showSidePanel, setShowSidePanel] = useState(true);
  const [sideTab, setSideTab] = useState('history'); // 'history' | 'nlp'
  const [latestNlp, setLatestNlp] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  // Voice Assistant TTS, SMS and Condition Scanner state
  const [speakingId, setSpeakingId] = useState(null);
  const [smsModalBooking, setSmsModalBooking] = useState(null);
  const [scannerModalData, setScannerModalData] = useState(null);

  // Bookings History & Expiry Alerts state
  const [bookingsHistory, setBookingsHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [refundModalBooking, setRefundModalBooking] = useState(null);
  const [expiryAlerts, setExpiryAlerts] = useState([]);
  const [extendingId, setExtendingId] = useState(null);
  const [alertsExpanded, setAlertsExpanded] = useState(false);
  const [alertsDismissed, setAlertsDismissed] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Tamil & English Text-to-Speech (TTS) Voice Engine
  const toggleSpeakMessage = (msgId, text) => {
    if (!window.speechSynthesis) {
      alert('Speech synthesis is not supported on this browser.');
      return;
    }

    if (speakingId === msgId) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const cleanText = text
      .replace(/[*_#`•]/g, ' ')
      .replace(/₹\s*(\d+)/g, 'Rs $1 ')
      .replace(/\s+/g, ' ')
      .trim();

    const utterance = new SpeechSynthesisUtterance(cleanText);
    const hasTamil = /[\u0B80-\u0BFF]/.test(cleanText);
    const voices = window.speechSynthesis.getVoices();

    if (hasTamil) {
      const tamilVoice = voices.find(v => v.lang.startsWith('ta')) || voices.find(v => v.lang.includes('IN'));
      if (tamilVoice) utterance.voice = tamilVoice;
      utterance.lang = 'ta-IN';
    } else {
      const indianVoice = voices.find(v => v.lang === 'en-IN') || voices.find(v => v.lang.startsWith('en'));
      if (indianVoice) utterance.voice = indianVoice;
      utterance.lang = 'en-IN';
    }

    utterance.rate = 0.95;
    utterance.pitch = 1.0;

    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);

    setSpeakingId(msgId);
    window.speechSynthesis.speak(utterance);
  };

  // Load Bookings History & Expiry Alerts from Backend
  const loadBookingsHistory = async () => {
    try {
      setLoadingHistory(true);
      const [historyData, alertsData] = await Promise.all([
        api.getRecentBookings(currentUser?.email || ''),
        api.getBookingAlerts(currentUser?.email || '')
      ]);
      setBookingsHistory(historyData || []);
      setExpiryAlerts(alertsData || []);
    } catch (err) {
      console.warn('Failed to load bookings or alerts:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleExtendBooking = async (bookingId, extraDays = 3) => {
    try {
      setExtendingId(bookingId);
      const res = await api.extendBooking(bookingId, extraDays);
      if (res.success) {
        alert(`✅ Rental extended! Your new end date is ${res.booking.end_date}.`);
        loadBookingsHistory();
        window.dispatchEvent(new CustomEvent('equipai_booking_updated'));
      }
    } catch (err) {
      alert(err.message || 'Failed to extend rental');
    } finally {
      setExtendingId(null);
    }
  };

  useEffect(() => {
    setAlertsDismissed(false);
    setAlertsExpanded(false);
    loadBookingsHistory();
  }, [currentUser]);

  // Listen to cross-component booking events (e.g. Manual Booking created, cancelled, extended)
  useEffect(() => {
    const handleUpdate = () => {
      loadBookingsHistory();
    };
    window.addEventListener('equipai_booking_updated', handleUpdate);
    return () => window.removeEventListener('equipai_booking_updated', handleUpdate);
  }, []);

  // Save chat messages to sessionStorage whenever updated
  useEffect(() => {
    if (messages.length > 0) {
      try {
        sessionStorage.setItem('equipai_chat_msgs_' + sessionId, JSON.stringify(messages));
      } catch (e) {
        console.warn('Failed to save chat messages to session:', e);
      }
    }
  }, [messages, sessionId]);

  // Initialize or restore Welcome Message
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem('equipai_chat_msgs_' + sessionId);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
          const lastBot = [...parsed].reverse().find(m => m.sender === 'bot');
          if (lastBot && lastBot.quick && lastBot.quick.length > 0) {
            setQuickChips(lastBot.quick);
          }
          return;
        }
      }
    } catch (e) {}

    const welcomeMsg = {
      id: 'welcome',
      sender: 'bot',
      text: "👋 **Vanakkam & Welcome!** I'm your **EquipAI Rental Assistant**.\n\n" +
            "I can answer your questions, suggest **active discount offers**, check live availability, and **book equipment** in seconds!\n\n" +
            "💡 *Ask in Tamil, Tanglish, or English:*\n" +
            "• *“எல்லா லேப்டாப் லிஸ்ட்டும் காட்டு”* (List all laptops)\n" +
            "• *“offer irukka?”* (Check active discount promos)\n" +
            "• *“MacBook Air M2 rate evlo?”* / *“Specs enna?”*\n" +
            "• *“Canon camera for 3 days for wedding shoot”*\n" +
            "• *“cancel panna refund varuma?”* (Zero-fee refund policy)\n\n" +
            "📋 *Tip: All your bookings (Chat & Manual) are listed on the **Bookings History** panel on the side!*",
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      cards: [],
      quick: [
        "🎉 Active Offers & Promos",
        "💻 All Available Laptops",
        "📸 All Available Cameras",
        "Security deposit policy?",
        "How to book equipment?",
        "What documents are required?",
        "MacBook Air M2 rate evlo?",
        "🖱️ Manual Booking Form"
      ]
    };
    setMessages([welcomeMsg]);
    setQuickChips(welcomeMsg.quick);
    setLatestNlp(null);
  }, [sessionId, resetCounter]);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Speech Recognition Setup
  const toggleListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser. Please use Chrome or Edge.');
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setInputValue(transcript);
          handleSend(transcript);
        }
      };

      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  const handleSend = async (customText) => {
    const textToSend = (customText !== undefined ? customText : inputValue).trim();
    if (!textToSend || loading) return;

    setInputValue('');

    const userMsg = {
      id: 'usr_' + Date.now(),
      sender: 'user',
      text: textToSend,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await api.sendChat(textToSend, sessionId);

      const botMsg = {
        id: 'bot_' + Date.now(),
        sender: 'bot',
        text: res.reply || '',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        cards: res.cards || [],
        comparison: res.comparison || null,
        booking: res.booking || null,
        nlp: res.nlp || null,
        quick: res.quick || []
      };

      setMessages((prev) => [...prev, botMsg]);
      setQuickChips(res.quick || []);

      if (res.nlp) {
        setLatestNlp(res.nlp);
      }

      // Trigger Confetti & Refresh History if booking confirmed!
      if (res.booking) {
        confetti({
          particleCount: 130,
          spread: 85,
          origin: { y: 0.6 }
        });
        loadBookingsHistory();
        window.dispatchEvent(new CustomEvent('equipai_booking_updated', { detail: { booking: res.booking } }));
      }
    } catch (err) {
      const rawMsg = err.message || '';
      const is404 = rawMsg.includes('404');
      const hint = is404
        ? 'API endpoint `/api/chat` not found (HTTP 404). Make sure the **EquipAI Flask backend** (`python app.py`) is running on port **5000** (not another app) and refresh.'
        : (rawMsg || 'Failed to connect to assistant. Make sure Flask backend is running on port 5000.');
      const errorMsg = {
        id: 'err_' + Date.now(),
        sender: 'bot',
        text: `⚠️ **Error:** ${hint}`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isError: true
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  const copyBookingId = (id) => {
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Consume cross-tab "Ask AI" prompts reliably via React state (no DOM hacks)
  useEffect(() => {
    if (pendingPrompt && pendingPrompt.text) {
      handleSend(pendingPrompt.text);
      if (onConsumePendingPrompt) onConsumePendingPrompt();
    }
  }, [pendingPrompt?.id]);

  // Helper to parse simple markdown to clean HTML
  const formatMarkdown = (content) => {
    if (!content) return '';
    let html = content
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    html = html.replace(/`([^`]+)`/g, '<code style="background:rgba(255,255,255,0.1);padding:1px 5px;border-radius:4px;font-family:monospace;font-size:0.9em">$1</code>');
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
    html = html.replace(/(^|\s)_(.+?)_(?=\s|$|[.,!?])/g, '$1<em>$2</em>');
    html = html.replace(/^[•-]\s*(.+)$/gm, '<li>$1</li>');
    html = html.replace(/(?:<li>.*<\/li>\n?)+/g, (match) => `<ul>${match.replace(/\n/g, '')}</ul>`);
    html = html.replace(/\n/g, '<br />');

    return html;
  };

  return (
    <div className="chat-layout">
      {/* Main Chat Conversation Container */}
      <div className="chat-main-container glass-card">
        {/* Chat Header */}
        <div className="chat-header">
          <div className="chat-header-info">
            <div className="bot-avatar-pulse">
              <Bot size={20} className="bot-icon" />
            </div>
            <div>
              <div className="chat-title-row">
                <span className="chat-bot-name">EquipAI Assistant</span>
                <span className="online-indicator-pill">Online</span>
              </div>
              <div className="chat-bot-subtitle">
                Natural Language • Tamil, Tanglish & English • Live Availability
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenManualBooking}
              className="btn btn-sm btn-secondary"
              title="Open Manual Booking Wizard"
            >
              <MousePointerClick size={14} />
              <span className="hidden sm:inline">Manual Booking</span>
            </button>

            <button
              onClick={() => setShowSidePanel(!showSidePanel)}
              className={`btn btn-sm ${showSidePanel ? 'btn-primary' : 'btn-secondary'}`}
              title="Toggle Bookings History & NLP"
            >
              <FileText size={14} />
              <span>{showSidePanel ? 'Hide Panel' : `History (${bookingsHistory.length})`}</span>
            </button>
          </div>
        </div>

        {/* Equipment Rental Duration Expiry Alert Banner (compact & collapsible) */}
        {!alertsDismissed && expiryAlerts && expiryAlerts.length > 0 && (
          <div className="chat-expiry-alerts-wrapper">
            <div className="chat-expiry-summary-row">
              <div className="chat-expiry-alert-left">
                <span className="chat-expiry-pulse-dot" />
                <AlertTriangle size={16} className="text-amber-400 flex-shrink-0" />
                <div className="chat-expiry-text">
                  <div className="chat-expiry-title">
                    {expiryAlerts.length === 1 ? (
                      <>
                        <strong>Rental Ending Soon:</strong> {expiryAlerts[0].item_name} ({expiryAlerts[0].id})
                      </>
                    ) : (
                      <>
                        <strong>{expiryAlerts.length} Rental Alerts</strong> — {expiryAlerts[0].item_name} &amp; {expiryAlerts.length - 1} more
                      </>
                    )}
                  </div>
                  <div className="chat-expiry-sub">
                    Scheduled End Date: <strong>{expiryAlerts[0].end_date}</strong> •{' '}
                    {expiryAlerts[0].is_overdue
                      ? '⚠️ Overdue'
                      : expiryAlerts[0].is_today
                      ? '🔥 Ends Today'
                      : expiryAlerts[0].is_tomorrow
                      ? '⏰ Ends Tomorrow'
                      : `${expiryAlerts[0].days_remaining} Days Remaining`}
                  </div>
                </div>
              </div>

              <div className="chat-expiry-actions">
                {expiryAlerts.length === 1 ? (
                  <>
                    <button
                      type="button"
                      disabled={extendingId === expiryAlerts[0].id}
                      onClick={() => handleExtendBooking(expiryAlerts[0].id, 3)}
                      className="btn btn-sm btn-primary chat-expiry-btn"
                    >
                      <Clock size={13} />
                      <span>{extendingId === expiryAlerts[0].id ? 'Extending...' : 'Extend (+3d)'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSend(`Schedule pickup return for booking ${expiryAlerts[0].id}`)}
                      className="btn btn-sm btn-secondary chat-expiry-btn"
                    >
                      <Truck size={13} />
                      <span>Pickup</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAlertsExpanded((v) => !v)}
                    className="btn btn-sm btn-secondary chat-expiry-btn"
                  >
                    <span>{alertsExpanded ? 'Hide Alerts' : `View All (${expiryAlerts.length})`}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setAlertsDismissed(true)}
                  className="btn btn-sm btn-secondary chat-expiry-dismiss-btn"
                  title="Dismiss rental alerts"
                  aria-label="Dismiss rental alerts"
                >
                  <XCircle size={14} />
                </button>
              </div>
            </div>

            {alertsExpanded && expiryAlerts.length > 1 && (
              <div className="chat-expiry-alerts-list">
                {expiryAlerts.map((alt) => (
                  <div key={alt.id} className="chat-expiry-alert-item animate-fade-in">
                    <div className="chat-expiry-alert-left">
                      <div className="chat-expiry-text">
                        <div className="chat-expiry-title">
                          <strong>{alt.item_name}</strong> ({alt.id})
                        </div>
                        <div className="chat-expiry-sub">
                          End: <strong>{alt.end_date}</strong> •{' '}
                          {alt.is_overdue
                            ? '⚠️ Overdue'
                            : alt.is_today
                            ? '🔥 Ends Today'
                            : alt.is_tomorrow
                            ? '⏰ Ends Tomorrow'
                            : `${alt.days_remaining} Days Remaining`}
                        </div>
                      </div>
                    </div>

                    <div className="chat-expiry-actions">
                      <button
                        type="button"
                        disabled={extendingId === alt.id}
                        onClick={() => handleExtendBooking(alt.id, 3)}
                        className="btn btn-sm btn-primary chat-expiry-btn"
                      >
                        <Clock size={13} />
                        <span>{extendingId === alt.id ? 'Extending...' : 'Extend (+3d)'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSend(`Schedule pickup return for booking ${alt.id}`)}
                        className="btn btn-sm btn-secondary chat-expiry-btn"
                      >
                        <Truck size={13} />
                        <span>Pickup</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Message Log */}
        <div className="chat-messages-scroll">
          {messages.map((msg) => (
            <div key={msg.id} className={`message-row ${msg.sender === 'user' ? 'user-row' : 'bot-row'}`}>
              <div className="message-avatar">
                {msg.sender === 'user' ? <User size={18} /> : <Bot size={18} />}
              </div>

              <div className="message-bubble-wrapper">
                <div
                  className={`message-bubble ${msg.sender === 'user' ? 'user-bubble' : 'bot-bubble'} ${msg.isError ? 'error-bubble' : ''}`}
                  dangerouslySetInnerHTML={{ __html: formatMarkdown(msg.text) }}
                />

                {/* Embedded Equipment Cards */}
                {msg.cards && msg.cards.length > 0 && (
                  <div className="chat-cards-carousel">
                    {msg.cards.map((card, idx) => (
                      <div key={card.id || idx} className="chat-equipment-card glass-card">
                        <div className="chat-card-img-wrap">
                          <img
                            src={getEquipmentImage(card)}
                            alt={card.name}
                            onError={(e) => handleImageFallback(e, card.category)}
                            className="chat-card-img"
                          />
                        </div>
                        <div className="card-top-row">
                          <span className="card-brand-badge">{card.brand}</span>
                          <span className="card-rating">⭐ {card.rating}</span>
                        </div>

                        <div className="card-item-title">{card.name}</div>

                        <div className="card-price-row">
                          <span className="card-price-main">{formatINR(card.price_per_day)}</span>
                          <span className="card-price-unit">/day</span>
                          {card.total && (
                            <span className="card-total-badge">
                              Total: {formatINR(card.total)} ({card.days}d)
                            </span>
                          )}
                        </div>

                        {card.available !== undefined && (
                          <div className={`card-stock-pill ${card.available > 0 ? 'in-stock' : 'out-of-stock'}`}>
                            {card.available > 0 ? `✔ ${card.available} Available in Hub` : '✖ Currently Booked'}
                          </div>
                        )}

                        {/* Specs Mini List */}
                        {card.specs && (
                          <div className="card-specs-list">
                            {Object.entries(card.specs).slice(0, 3).map(([k, v]) => (
                              <div key={k} className="card-spec-item">
                                <span className="spec-k">{k}:</span>
                                <span className="spec-v">{v}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Card Actions */}
                        <div className="card-actions-row">
                          <button
                            type="button"
                            onClick={() => handleSend(`Book ${card.name}`)}
                            className="btn btn-primary btn-sm flex-1"
                          >
                            <span>Book with AI</span>
                            <ArrowRight size={13} />
                          </button>

                          <button
                            type="button"
                            onClick={() => onSelectEquipmentForWizard(card)}
                            className="btn btn-secondary btn-sm"
                            title="Fill details manually in the booking form"
                          >
                            <MousePointerClick size={14} />
                            <span>Form</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Embedded Comparison Table */}
                {msg.comparison && (
                  <div className="chat-comparison-table-wrapper glass-card">
                    <div className="comparison-header">
                      <Layers size={16} />
                      <span>Side-by-Side Equipment Comparison</span>
                    </div>
                    <div className="table-responsive">
                      <table className="comparison-table">
                        <thead>
                          <tr>
                            {msg.comparison.headers.map((h, i) => (
                              <th key={i}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {msg.comparison.rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                cIdx === 0 ? <th key={cIdx} className="row-header">{cell}</th> : <td key={cIdx}>{cell}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Embedded Booking Confirmation Card */}
                {msg.booking && (
                  <div className="chat-booking-success-card glass-card">
                    <div className="booking-success-header">
                      <CheckCircle2 size={24} className="text-emerald" />
                      <div>
                        <div className="booking-success-title">Booking Confirmed!</div>
                        <div className="booking-success-sub">Digital confirmation sent to {msg.booking.email}</div>
                      </div>
                    </div>

                    <div className="booking-voucher-details">
                      <div className="voucher-row">
                        <span className="voucher-label">Booking Reference ID:</span>
                        <div className="booking-id-copy-badge" onClick={() => copyBookingId(msg.booking.id)}>
                          <span>{msg.booking.id}</span>
                          {copiedId === msg.booking.id ? <Check size={14} /> : <Copy size={14} />}
                        </div>
                      </div>

                      <div className="voucher-row">
                        <span className="voucher-label">Equipment:</span>
                        <span className="voucher-value font-bold">{msg.booking.item_name}</span>
                      </div>

                      <div className="voucher-row">
                        <span className="voucher-label">Rental Duration:</span>
                        <span className="voucher-value">{msg.booking.start_date} → {msg.booking.end_date} ({msg.booking.days} days)</span>
                      </div>

                      <div className="voucher-row">
                        <span className="voucher-label">Total Payable:</span>
                        <span className="voucher-value font-bold text-emerald">{formatINR(msg.booking.total)}</span>
                      </div>

                      <div className="voucher-row">
                        <span className="voucher-label">Customer:</span>
                        <span className="voucher-value">{msg.booking.name} • {msg.booking.phone}</span>
                      </div>

                      {/* Trust Shield & Return Guarantee Badges */}
                      <div className="mt-2.5 pt-2 border-t border-white/5 flex flex-wrap gap-1.5 text-[11px]">
                        <span className="badge badge-emerald py-0.5 px-2 flex items-center gap-1">
                          <CheckCircle2 size={12} /> DigiLocker KYC Verified
                        </span>
                        <span className="badge badge-indigo py-0.5 px-2 flex items-center gap-1">
                          <Check size={12} /> E-Signed (IPC 405/406)
                        </span>
                        {msg.booking.deposit_amount > 0 ? (
                          <span className="badge badge-emerald py-0.5 px-2">
                            Deposit: {formatINR(msg.booking.deposit_amount)} (Refundable)
                          </span>
                        ) : (
                          <span className="badge badge-indigo py-0.5 px-2">
                            Deposit: ₹0 (VIP Waived)
                          </span>
                        )}
                      </div>

                      {/* Booking Action Buttons */}
                      <div className="mt-4 pt-3 border-t border-subtle flex flex-wrap gap-2">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm flex-1 flex items-center justify-center gap-1.5"
                          onClick={() => downloadBookingReceipt(msg.booking)}
                        >
                          <FileText size={14} className="text-primary" />
                          <span>PDF Receipt</span>
                        </button>

                        <button
                          type="button"
                          className="btn btn-secondary btn-sm flex items-center justify-center gap-1.5 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10"
                          onClick={() => {
                            const text = `⚡ EquipAI Booking Confirmed!\nGear: ${msg.booking.item_name}\nRef: ${msg.booking.id}\nDuration: ${msg.booking.start_date} to ${msg.booking.end_date}\nAmount: ₹${msg.booking.total}\nDelivery in progress!`;
                            window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
                          }}
                          title="Share confirmation to WhatsApp"
                        >
                          <Share2 size={13} />
                          <span>WhatsApp</span>
                        </button>

                        <button
                          type="button"
                          className="btn btn-secondary btn-sm flex items-center justify-center gap-1.5"
                          onClick={() => setSmsModalBooking(msg.booking)}
                          title="Dispatch instant SMS voucher & OTP"
                        >
                          <MessageSquare size={13} className="text-cyan-400" />
                          <span>SMS Alert</span>
                        </button>

                        <button
                          type="button"
                          className="btn btn-secondary btn-sm flex items-center justify-center gap-1.5"
                          onClick={() => setScannerModalData({ bookingId: msg.booking.id, item: { name: msg.booking.item_name } })}
                          title="Verify equipment condition via camera / photo upload"
                        >
                          <Camera size={13} className="text-indigo-400" />
                          <span>AI Scan</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2 mt-1">
                  <span className="message-timestamp">{msg.time}</span>
                  {msg.sender === 'bot' && !msg.isError && (
                    <button
                      type="button"
                      onClick={() => toggleSpeakMessage(msg.id, msg.text)}
                      className={`text-xs p-1 rounded-md transition flex items-center gap-1 ${speakingId === msg.id ? 'bg-indigo-500/30 text-indigo-300 animate-pulse font-bold' : 'text-muted hover:text-white'}`}
                      title={speakingId === msg.id ? 'Stop audio' : 'Listen in Tamil / English Voice'}
                    >
                      {speakingId === msg.id ? <VolumeX size={14} /> : <Volume2 size={14} />}
                      <span className="text-[10px] font-sans">{speakingId === msg.id ? 'Stop' : 'Listen'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}

          {/* Typing Indicator */}
          {loading && (
            <div className="message-row bot-row">
              <div className="message-avatar">
                <Bot size={18} />
              </div>
              <div className="message-bubble bot-bubble typing-bubble">
                <span className="typing-dot"></span>
                <span className="typing-dot"></span>
                <span className="typing-dot"></span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestion Chips */}
        {quickChips.length > 0 && (
          <div className="chat-quick-chips">
            {quickChips.map((chip, idx) => (
              <button
                key={idx}
                onClick={() => {
                  if (chip.toLowerCase().includes('manual booking') && onOpenManualBooking) {
                    onOpenManualBooking();
                    return;
                  }
                  handleSend(chip);
                }}
                className="chip-btn"
                disabled={loading}
              >
                <span>{chip}</span>
                <ChevronRight size={13} />
              </button>
            ))}
          </div>
        )}

        {/* Chat Input Bar */}
        <div className="chat-input-bar">
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask anything in Tamil, Tanglish, or English (e.g. 'offer irukka?', 'laptop list sollu', 'MacBook specs')..."
            className="chat-text-input"
            disabled={loading}
            id="chat-user-input"
            autoFocus
          />

          <button
            type="button"
            onClick={toggleListening}
            className={`mic-button ${isListening ? 'listening' : ''}`}
            title={isListening ? 'Listening... click to stop' : 'Voice input (Tamil / English)'}
          >
            {isListening ? <MicOff size={18} /> : <Mic size={18} />}
          </button>

          <button
            type="button"
            onClick={() => handleSend()}
            disabled={!inputValue.trim() || loading}
            className="btn btn-primary send-button"
            id="chat-send-btn"
          >
            <Send size={18} />
            <span>Send</span>
          </button>
        </div>
      </div>

      {/* Side Panel: Bookings History & NLP Inspector */}
      {showSidePanel && (
        <div className="nlp-inspector-drawer glass-card animate-fade-in">
          {/* Side Tabs Header */}
          <div className="nlp-header p-3 pb-2 border-b border-subtle flex items-center justify-between">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSideTab('history')}
                className={`py-1.5 px-3 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${sideTab === 'history' ? 'bg-primary text-white' : 'text-muted hover:text-white'}`}
              >
                <FileText size={14} />
                <span>Bookings ({bookingsHistory.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setSideTab('nlp')}
                className={`py-1.5 px-3 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${sideTab === 'nlp' ? 'bg-primary text-white' : 'text-muted hover:text-white'}`}
              >
                <Brain size={14} />
                <span>NLP Engine</span>
              </button>
            </div>

            {sideTab === 'history' && (
              <button
                type="button"
                onClick={loadBookingsHistory}
                disabled={loadingHistory}
                className="btn btn-secondary btn-sm p-1.5"
                title="Refresh Bookings History"
              >
                <RefreshCw size={13} className={loadingHistory ? 'animate-spin' : ''} />
              </button>
            )}
          </div>

          <div className="nlp-body p-3 overflow-y-auto max-h-[calc(100vh-220px)]">
            {/* Tab 1: Bookings History Panel */}
            {sideTab === 'history' && (
              <div className="bookings-history-side-container space-y-3">
                <div className="flex items-center justify-between text-xs text-muted mb-1">
                  <span>Chat & Manual Bookings</span>
                  <span className="text-[10px] text-accent-cyan">Real-time DB Sync</span>
                </div>

                {loadingHistory && bookingsHistory.length === 0 ? (
                  <div className="p-8 text-center text-muted text-xs">
                    <div className="loading-spinner small mx-auto mb-2"></div>
                    Loading your bookings...
                  </div>
                ) : bookingsHistory.length === 0 ? (
                  <div className="p-6 text-center glass-card border border-dashed border-white/10 rounded-xl my-4">
                    <FileText size={32} className="text-muted mx-auto mb-2 opacity-50" />
                    <p className="text-xs text-muted leading-relaxed">
                      No equipment bookings found yet.
                    </p>
                    <button
                      type="button"
                      onClick={onOpenManualBooking}
                      className="btn btn-secondary btn-sm mt-3 text-xs"
                    >
                      Book Equipment Now
                    </button>
                  </div>
                ) : (
                  bookingsHistory.map((b) => {
                    const isConfirmed = b.status === 'confirmed';
                    const isRefunded = b.refund_status === 'COMPLETED' || b.status === 'cancelled';
                    const alertInfo = expiryAlerts.find((a) => a.id === b.id);

                    return (
                      <div
                        key={b.id}
                        className="booking-history-card glass-card p-3 rounded-xl border border-white/10 hover:border-indigo-500/40 transition"
                      >
                        {/* Top: Booking ID & Badges */}
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-bold text-accent-cyan">{b.id}</span>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${b.source === 'chatbot' ? 'bg-indigo-500/20 text-indigo-300' : 'bg-cyan-500/20 text-cyan-300'}`}>
                              {b.source === 'chatbot' ? '🤖 Chat' : '✍️ Manual'}
                            </span>
                            {alertInfo && isConfirmed && (
                              <span className="badge badge-amber text-[9px] py-0.5 px-1.5">
                                {alertInfo.is_today ? '🔥 Today' : alertInfo.is_tomorrow ? '⏰ Tomorrow' : '⏳ Ending'}
                              </span>
                            )}
                          </div>

                          <span className={`badge text-[10px] ${isConfirmed ? 'badge-emerald' : 'badge-rose'}`}>
                            {isConfirmed ? 'Confirmed' : 'Cancelled / Refunded'}
                          </span>
                        </div>

                        {/* Item Name */}
                        <div className="font-bold text-sm text-white leading-snug mb-1">
                          {b.item_name}
                        </div>

                        {/* Dates & Duration */}
                        <div className="text-[11px] text-muted flex items-center gap-1.5 mb-1.5">
                          <Clock size={12} className="text-muted" />
                          <span>{b.start_date} → {b.end_date} ({b.days} days)</span>
                        </div>

                        {/* Financial summary */}
                        <div className="flex items-center justify-between text-xs py-1 border-t border-subtle mb-2">
                          <span className="text-muted">Total Paid:</span>
                          <span className="font-bold text-accent-emerald text-sm">{formatINR(b.total)}</span>
                        </div>

                        {/* If Refund Details exist */}
                        {b.refund_status === 'COMPLETED' && (
                          <div className="p-2 rounded bg-rose-500/10 border border-rose-500/20 text-[10px] text-rose-300 mb-2">
                            <strong>Refunded:</strong> {formatINR(b.refund_amount || b.total)} via {b.refund_method || 'UPI'}
                            <div className="font-mono text-[9px] text-muted mt-0.5">Ref: {b.refund_ref}</div>
                          </div>
                        )}

                        {/* Action Buttons */}
                        <div className="flex items-center gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() => downloadBookingReceipt(b)}
                            className="btn btn-secondary btn-sm py-1 px-2 text-[11px] flex-1 flex items-center justify-center gap-1"
                            title="Download Official Tax Invoice PDF"
                          >
                            <FileText size={12} />
                            <span>Receipt</span>
                          </button>

                          {isConfirmed && (
                            <button
                              type="button"
                              disabled={extendingId === b.id}
                              onClick={() => handleExtendBooking(b.id, 3)}
                              className="btn btn-primary btn-sm py-1 px-2 text-[11px] flex items-center justify-center gap-1"
                              title="Extend rental duration by +3 days"
                            >
                              <Clock size={12} />
                              <span>{extendingId === b.id ? '...' : '+3d'}</span>
                            </button>
                          )}

                          {isConfirmed && (
                            <button
                              type="button"
                              onClick={() => setRefundModalBooking(b)}
                              className="btn btn-sm py-1 px-2 text-[11px] flex items-center justify-center gap-1 text-rose-300 hover:text-white bg-rose-500/20 hover:bg-rose-600/40 rounded border border-rose-500/30"
                              title="Cancel reservation and process instant refund"
                            >
                              <XCircle size={12} />
                              <span>Refund</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleSend(`What is the status of booking ${b.id}?`)}
                            className="btn btn-secondary btn-sm py-1 px-2 text-[11px]"
                            title="Ask chatbot about this booking"
                          >
                            💬
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* Tab 2: NLP Inspector Panel */}
            {sideTab === 'nlp' && (
              <div className="nlp-engine-side-container">
                {latestNlp ? (
                  <>
                    <div className="nlp-section mb-3">
                      <div className="nlp-section-label text-xs font-semibold text-muted mb-1">Detected Intent</div>
                      <div className="intent-box flex justify-between items-center p-2 rounded-lg bg-white/5 border border-white/10">
                        <span className="intent-name font-bold text-accent-cyan text-sm">{latestNlp.intent}</span>
                        <span className="intent-conf text-xs text-muted">
                          {Math.round((latestNlp.confidence || 0) * 100)}% Confidence
                        </span>
                      </div>
                    </div>

                    <div className="nlp-section mb-3">
                      <div className="nlp-section-label text-xs font-semibold text-muted mb-1">Extracted Entities</div>
                      {latestNlp.entities && Object.keys(latestNlp.entities).length > 0 ? (
                        <div className="entities-chips-container flex flex-wrap gap-1.5">
                          {Object.entries(latestNlp.entities).map(([key, val]) => (
                            <div key={key} className="entity-tag text-[11px] py-1 px-2 rounded bg-indigo-500/20 border border-indigo-500/30 text-indigo-300">
                              <span className="font-semibold">{key}: </span>
                              <span>{typeof val === 'object' ? JSON.stringify(val) : String(val)}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="nlp-empty-text text-xs text-muted">No entities extracted.</div>
                      )}
                    </div>

                    {latestNlp.scores && Object.keys(latestNlp.scores).length > 0 && (
                      <div className="nlp-section">
                        <div className="nlp-section-label text-xs font-semibold text-muted mb-1">Scoring Distribution</div>
                        <div className="scores-list space-y-1">
                          {Object.entries(latestNlp.scores)
                            .sort((a, b) => b[1] - a[1])
                            .slice(0, 5)
                            .map(([intent, score]) => (
                              <div key={intent} className="score-row flex justify-between text-xs p-1.5 rounded bg-white/5">
                                <span className="score-intent">{intent}</span>
                                <span className="score-val font-mono text-accent-cyan">{score} pts</span>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="nlp-empty-state text-center py-8 text-muted text-xs">
                    <Brain size={32} className="mx-auto mb-2 opacity-40" />
                    <p>Send a message to see live intent recognition and entity scoring.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Refund Modal Popup */}
      <RefundModal
        isOpen={Boolean(refundModalBooking)}
        onClose={() => setRefundModalBooking(null)}
        booking={refundModalBooking}
        onRefundSuccess={(updatedBooking) => {
          loadBookingsHistory();
          window.dispatchEvent(new CustomEvent('equipai_booking_updated', { detail: { booking: updatedBooking } }));
        }}
      />

      {/* SMS & WhatsApp Dispatch Modal */}
      <SmsVoucherModal
        isOpen={Boolean(smsModalBooking)}
        onClose={() => setSmsModalBooking(null)}
        booking={smsModalBooking}
      />

      {/* AI Equipment Condition & Damage Scanner Modal */}
      <ConditionScannerModal
        isOpen={Boolean(scannerModalData)}
        onClose={() => setScannerModalData(null)}
        equipmentItem={scannerModalData?.item}
        bookingId={scannerModalData?.bookingId}
      />
    </div>
  );
}
