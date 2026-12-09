import React, { useState } from 'react';
import { X, Mail, Lock, User, Phone, LogIn, UserPlus, Sparkles, AlertCircle, CheckCircle2 } from 'lucide-react';
import { api } from '../api';

export default function AuthModal({ isOpen, onClose, onLoginSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'google_picker'
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    customGoogleEmail: ''
  });
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  if (!isOpen) return null;

  const handleGoogleSignIn = async (chosenEmail, chosenName, chosenAvatar) => {
    setLoading(true);
    setErrorMessage('');

    const email = chosenEmail || formData.customGoogleEmail || 'user.equipai@gmail.com';
    const name = chosenName || email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const avatar = chosenAvatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${email}`;

    try {
      const res = await api.loginWithGoogle(email, name, avatar);
      setSuccessMessage(`Signed in as ${res.user.name}!`);
      setTimeout(() => {
        onLoginSuccess(res.user);
        onClose();
      }, 400);
    } catch (err) {
      setErrorMessage(err.message || 'Google Sign-In failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      if (mode === 'login') {
        const res = await api.login(formData.email, formData.password);
        setSuccessMessage(`Welcome back, ${res.user.name}!`);
        setTimeout(() => {
          onLoginSuccess(res.user);
          onClose();
        }, 400);
      } else {
        const res = await api.register(formData.name, formData.email, formData.password, formData.phone);
        setSuccessMessage(`Account created for ${res.user.name}!`);
        setTimeout(() => {
          onLoginSuccess(res.user);
          onClose();
        }, 400);
      }
    } catch (err) {
      setErrorMessage(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = () => {
    handleGoogleSignIn('valar.dev@gmail.com', 'Valar Developer', 'https://api.dicebear.com/7.x/bottts/svg?seed=valar');
  };

  return (
    <div className="auth-modal-overlay animate-fade-in" onClick={onClose}>
      <div className="auth-modal-card glass-card" onClick={(e) => e.stopPropagation()}>
        {/* Close Button */}
        <button onClick={onClose} className="auth-close-btn" title="Close">
          <X size={20} />
        </button>

        {/* Modal Header */}
        <div className="auth-modal-header text-center">
          <div className="auth-logo-badge">
            <Sparkles size={22} className="text-white" />
          </div>
          <h2 className="text-2xl font-bold mt-2">
            {mode === 'login' ? 'Sign In to EquipAI' : 'Create Your Account'}
          </h2>
          <p className="text-muted text-xs mt-1">
            Access your reservations, auto-fill checkout, and rent equipment effortlessly.
          </p>
        </div>

        {/* Error / Success Notifications */}
        {errorMessage && (
          <div className="wizard-error-banner mt-3">
            <AlertCircle size={16} />
            <span>{errorMessage}</span>
          </div>
        )}
        {successMessage && (
          <div className="cancel-success-banner mt-3">
            <CheckCircle2 size={16} />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Google Sign-In Main Button */}
        <div className="auth-social-buttons mt-5">
          <button
            type="button"
            onClick={() => handleGoogleSignIn()}
            disabled={loading}
            className="google-sign-in-btn"
          >
            {/* Official Google 'G' SVG Logo */}
            <svg width="20" height="20" viewBox="0 0 48 48" className="google-icon">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.28-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
            </svg>
            <span>Continue with Google</span>
          </button>

          {/* Quick Demo Login Option */}
          <button
            type="button"
            onClick={handleDemoLogin}
            disabled={loading}
            className="demo-quick-login-btn mt-2"
          >
            <span>⚡ Quick Demo Login (Valar Developer)</span>
          </button>
        </div>

        {/* Divider */}
        <div className="auth-divider">
          <span>or continue with email</span>
        </div>

        {/* Email & Password Form */}
        <form onSubmit={handleSubmit} className="auth-form mt-4">
          {mode === 'register' && (
            <div className="form-group">
              <label className="form-label"><User size={14} /> Full Name</label>
              <input
                type="text"
                placeholder="e.g. Ramesh Kumar"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="form-input"
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label"><Mail size={14} /> Email Address</label>
            <input
              type="email"
              placeholder="e.g. user@example.com"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="form-input"
            />
          </div>

          {mode === 'register' && (
            <div className="form-group">
              <label className="form-label"><Phone size={14} /> Mobile Number (10 digits)</label>
              <input
                type="tel"
                placeholder="e.g. 9876543210"
                maxLength={10}
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '') })}
                className="form-input"
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label"><Lock size={14} /> Password</label>
            <input
              type="password"
              placeholder="••••••••"
              required
              minLength={4}
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="form-input"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary w-full mt-4 auth-submit-btn"
          >
            {mode === 'login' ? <LogIn size={16} /> : <UserPlus size={16} />}
            <span>{loading ? 'Processing...' : (mode === 'login' ? 'Sign In with Email' : 'Create My Account')}</span>
          </button>
        </form>

        {/* Mode Switcher */}
        <div className="auth-footer-toggle text-center mt-5">
          {mode === 'login' ? (
            <p className="text-muted text-xs">
              Don't have an account?{' '}
              <button
                type="button"
                onClick={() => { setMode('register'); setErrorMessage(''); }}
                className="text-primary font-bold hover:underline bg-transparent border-none cursor-pointer"
              >
                Sign Up
              </button>
            </p>
          ) : (
            <p className="text-muted text-xs">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => { setMode('login'); setErrorMessage(''); }}
                className="text-primary font-bold hover:underline bg-transparent border-none cursor-pointer"
              >
                Sign In
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
