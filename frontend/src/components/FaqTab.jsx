import React, { useState, useEffect } from 'react';
import { HelpCircle, ChevronDown, ChevronUp, MessageSquare, Shield, FileText, Truck, RefreshCcw, CreditCard, LifeBuoy, Clock, Wrench } from 'lucide-react';
import { api } from '../api';

export default function FaqTab({ onAskAiAboutTopic }) {
  const [faqs, setFaqs] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [loading, setLoading] = useState(true);

  const getFaqIcon = (id) => {
    switch (id) {
      case 'deposit': return <Shield className="text-primary" size={22} />;
      case 'documents': return <FileText className="text-accent-purple" size={22} />;
      case 'delivery': return <Truck className="text-accent-cyan" size={22} />;
      case 'cancellation': return <RefreshCcw className="text-accent-rose" size={22} />;
      case 'damage': return <Wrench className="text-accent-amber" size={22} />;
      case 'payment': return <CreditCard className="text-accent-emerald" size={22} />;
      case 'duration_extension': return <Clock className="text-primary" size={22} />;
      default: return <LifeBuoy className="text-muted" size={22} />;
    }
  };

  useEffect(() => {
    async function loadFaqs() {
      try {
        setLoading(true);
        const data = await api.getFaqs();
        setFaqs(data);
        if (data.length > 0) setOpenId(data[0].id);
      } catch (err) {
        console.error("Failed to load FAQs:", err);
      } finally {
        setLoading(false);
      }
    }
    loadFaqs();
  }, []);

  const toggleAccordion = (id) => {
    setOpenId(openId === id ? null : id);
  };

  return (
    <div className="faq-container animate-fade-in max-w-4xl mx-auto px-4 py-8">
      {/* Hero Card */}
      <div className="faq-hero-card glass-card text-center p-8 mb-8">
        <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto mb-4">
          <HelpCircle size={32} className="text-primary" />
        </div>
        <h2 className="text-3xl font-extrabold text-white">Frequently Asked Questions & Policies</h2>
        <p className="text-muted mt-2 max-w-xl mx-auto text-sm leading-relaxed">
          Everything you need to know about our equipment rental process, zero security deposit policy, 100% instant refund guarantee, and doorstep delivery.
        </p>
      </div>

      {loading ? (
        <div className="catalog-loading-state glass-card p-12 text-center">
          <div className="loading-spinner mx-auto mb-4"></div>
          <p className="text-muted">Loading rental policies...</p>
        </div>
      ) : (
        <div className="faq-accordion-list space-y-4">
          {faqs.map((faq) => {
            const isOpen = openId === faq.id;
            return (
              <div
                key={faq.id}
                className={`faq-accordion-card glass-card overflow-hidden transition-all duration-200 ${isOpen ? 'open border-indigo-500/50 shadow-lg shadow-indigo-500/5' : 'hover:border-white/20'}`}
              >
                <div
                  className="faq-question-row flex items-center justify-between p-5 cursor-pointer select-none"
                  onClick={() => toggleAccordion(faq.id)}
                >
                  <div className="faq-left flex items-center gap-4">
                    <div className="faq-icon-wrapper flex-shrink-0 w-11 h-11 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
                      {getFaqIcon(faq.id)}
                    </div>
                    <span className="faq-title font-semibold text-base sm:text-lg text-white">
                      {faq.title}
                    </span>
                  </div>

                  <div className="faq-right flex items-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAskAiAboutTopic(faq.title);
                      }}
                      className="btn btn-secondary btn-sm flex items-center gap-1.5 py-1.5 px-3 rounded-lg text-xs"
                      title="Ask the AI Assistant about this"
                    >
                      <MessageSquare size={14} className="text-accent-cyan" />
                      <span className="hidden sm:inline">Ask AI</span>
                    </button>

                    <div className="accordion-arrow w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-muted">
                      {isOpen ? <ChevronUp size={18} className="text-primary" /> : <ChevronDown size={18} />}
                    </div>
                  </div>
                </div>

                {isOpen && (
                  <div className="faq-answer-body p-5 pt-0 border-t border-white/5 mt-1 animate-fade-in">
                    <div
                      className="faq-answer-text text-sm text-gray-300 leading-relaxed space-y-2 mt-4"
                      dangerouslySetInnerHTML={{
                        __html: faq.answer
                          .replace(/\*\*(.+?)\*\*/g, '<strong class="text-white">$1</strong>')
                          .replace(/\*(.+?)\*/g, '<em class="text-indigo-300">$1</em>')
                          .replace(/•/g, '<span class="text-indigo-400 font-bold mr-1">•</span>')
                          .replace(/\n/g, '<br />')
                      }}
                    />

                    {faq.quick && faq.quick.length > 0 && (
                      <div className="faq-quick-prompts mt-5 pt-4 border-t border-subtle">
                        <span className="text-xs text-muted font-medium">Ask AI related follow-ups:</span>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {faq.quick.map((q, idx) => (
                            <button
                              key={idx}
                              onClick={() => onAskAiAboutTopic(q)}
                              className="chip-btn text-xs py-1 px-2.5 rounded-full bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/10 transition"
                            >
                              <span>{q}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
