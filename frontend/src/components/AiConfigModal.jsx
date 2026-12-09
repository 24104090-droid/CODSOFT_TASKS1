import React, { useState, useEffect } from 'react';
import { Sparkles, Key, CheckCircle2, AlertCircle, X, Shield, Cpu, ExternalLink, RefreshCw } from 'lucide-react';
import { api } from '../api';

export default function AiConfigModal({ isOpen, onClose, onAiStatusChanged }) {
  const [apiKey, setApiKey] = useState('');
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const fetchStatus = async () => {
    try {
      setLoading(true);
      const data = await api.getAiStatus();
      setStatus(data);
      if (onAiStatusChanged) onAiStatusChanged(data);
    } catch (err) {
      console.warn('Failed to load AI status:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setMessage(null);
      setError(null);
      fetchStatus();
    }
  }, [isOpen]);

  const handleSaveKey = async (keyToSave) => {
    try {
      setSaving(true);
      setError(null);
      setMessage(null);
      const res = await api.configureAiKey(keyToSave !== undefined ? keyToSave : apiKey);
      if (res.success) {
        setMessage(res.message || 'AI Key updated successfully!');
        setApiKey('');
        await fetchStatus();
      }
    } catch (err) {
      setError(err.message || 'Failed to update AI API key');
    } finally {
      setSaving(false);
    }
  };

  const handleClearKey = () => {
    handleSaveKey('');
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop animate-fade-in" onClick={onClose}>
      <div
        className="modal-card glass-card p-6 rounded-2xl max-w-lg w-full relative border border-white/10"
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
          <div className="p-3 rounded-xl bg-gradient-to-tr from-indigo-500/20 to-purple-500/20 text-indigo-400 border border-indigo-500/30">
            <Sparkles size={24} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              Real-Time AI & NLP Engine
              <span className="badge badge-indigo text-xs">Gemini 1.5 Flash</span>
            </h3>
            <p className="text-xs text-muted">
              Configure Google Gemini API key for advanced human-level comprehension in Tamil, Tanglish & English
            </p>
          </div>
        </div>

        {/* Current Engine Status */}
        <div className="status-box p-4 rounded-xl bg-white/5 border border-white/10 mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-muted font-medium">Active Intelligence Mode</span>
            <button
              onClick={fetchStatus}
              disabled={loading}
              className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
            >
              <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${status?.configured ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.6)]' : 'bg-indigo-400 shadow-[0_0_10px_rgba(99,102,241,0.6)]'}`} />
            <div>
              <div className="text-sm font-bold text-white">
                {status?.configured ? 'Google Gemini AI (Real-Time)' : 'Local Hybrid NLP Engine'}
              </div>
              <div className="text-xs text-muted">
                {status?.configured
                  ? `Active API Key: ${status.key_preview || 'Configured'} · Model: ${status.model}`
                  : 'Fast local intent parser & Tamil/Tanglish semantic catalog matching'}
              </div>
            </div>
          </div>
        </div>

        {/* Feedback message / error */}
        {message && (
          <div className="p-3 mb-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2 animate-fade-in">
            <CheckCircle2 size={16} />
            <span>{message}</span>
          </div>
        )}

        {error && (
          <div className="p-3 mb-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2 animate-fade-in">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {/* API Key Input */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Key size={14} className="text-indigo-400" />
              <span>Google Gemini API Key</span>
            </label>
            <input
              type="password"
              placeholder={status?.configured ? `Update existing key (${status.key_preview || '***'})` : 'Paste your API Key (e.g. AIzaSy...)'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-slate-900/80 border border-white/10 text-white font-mono text-xs outline-none focus:border-indigo-500 transition"
            />
            <div className="flex items-center justify-between mt-1 text-[11px] text-muted">
              <span>Zero external dependencies · Stored securely in backend config</span>
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noreferrer"
                className="text-indigo-400 hover:underline flex items-center gap-1"
              >
                <span>Get free Gemini key</span>
                <ExternalLink size={10} />
              </a>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={() => handleSaveKey()}
              disabled={!apiKey.trim() || saving}
              className="btn btn-primary flex-1 py-2.5 rounded-xl text-xs font-bold"
            >
              <span>{saving ? 'Saving...' : 'Save & Activate Key'}</span>
            </button>

            {status?.configured && (
              <button
                onClick={handleClearKey}
                disabled={saving}
                className="btn btn-secondary py-2.5 px-4 rounded-xl text-xs text-rose-400 border border-rose-500/30 hover:bg-rose-500/10"
              >
                <span>Remove Key</span>
              </button>
            )}
          </div>
        </div>

        {/* Feature Highlights */}
        <div className="mt-5 pt-4 border-t border-subtle grid grid-cols-2 gap-2 text-[11px] text-muted">
          <div className="flex items-center gap-1.5">
            <Shield size={12} className="text-emerald-400" />
            <span>Automatic Local Fallback</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Cpu size={12} className="text-indigo-400" />
            <span>Tamil & Tanglish Adaptive</span>
          </div>
        </div>
      </div>
    </div>
  );
}
