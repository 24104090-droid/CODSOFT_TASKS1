import React, { useState } from 'react';
import { Shield, Sparkles, Truck, RefreshCcw, ArrowRight, UserCheck, CheckCircle, Zap } from 'lucide-react';
import { api } from '../api';

export default function LoginPage({ onLoginSuccess, onExploreAsGuest, onOpenAdmin }) {
  const [tab, setTab] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (tab === 'signin') {
        const res = await api.login(email, password);
        onLoginSuccess(res.user);
      } else {
        const res = await api.register(name, email, password, phone);
        onLoginSuccess(res.user);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      const demoEmail = 'user.google@gmail.com';
      const demoName = 'Google User';
      const res = await api.loginWithGoogle(
        demoEmail,
        demoName,
        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'
      );
      onLoginSuccess(res.user);
    } catch (err) {
      setError(err.message || 'Google Sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (demoName, demoEmail, avatar) => {
    setError('');
    setLoading(true);
    try {
      const res = await api.loginWithGoogle(demoEmail, demoName, avatar);
      onLoginSuccess(res.user);
    } catch (err) {
      setError(err.message || 'Demo login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-gateway-page">
      <div className="login-gateway-container glass-card">
        {/* Left Side: Brand Visual Showcase */}
        <div className="login-showcase-panel">
          <div>
            <div className="login-brand-header">
              <span className="login-brand-icon">⚡</span>
              <span className="brand-text">EquipAI Rentals</span>
            </div>

            <h2 className="login-headline">
              Next-Gen Equipment Rental Powered by AI
            </h2>

            <p className="login-subtext">
              Rent high-end MacBooks, Sony Cameras, PS5 Consoles, and Studio Audio gear with zero deposit and instant doorstep delivery.
            </p>

            {/* Value Proposition Pills */}
            <div className="login-features-list">
              <div className="login-feature-item">
                <div className="login-feature-icon icon-indigo">
                  <Shield size={18} />
                </div>
                <div>
                  <strong>Zero Security Deposit</strong> on Verified Government ID
                </div>
              </div>

              <div className="login-feature-item">
                <div className="login-feature-icon icon-cyan">
                  <Truck size={18} />
                </div>
                <div>
                  <strong>2-4h Doorstep Delivery</strong> with sanitization & security seal
                </div>
              </div>

              <div className="login-feature-item">
                <div className="login-feature-icon icon-emerald">
                  <RefreshCcw size={18} />
                </div>
                <div>
                  <strong>100% Instant Refund</strong> on anytime cancellations
                </div>
              </div>

              <div className="login-feature-item">
                <div className="login-feature-icon icon-purple">
                  <Sparkles size={18} />
                </div>
                <div>
                  <strong>Multilingual AI Assistant</strong> (Tamil, Tanglish & English)
                </div>
              </div>
            </div>
          </div>

          <div className="login-showcase-footer">
            <span>✨ Over 10,000+ Verified Rentals</span>
            <span className="trust-score">
              <CheckCircle size={14} /> 4.9/5 TrustScore
            </span>
          </div>
        </div>

        {/* Right Side: Interactive Authentication Form */}
        <div className="login-form-panel">
          <div className="login-form-header">
            <h3>{tab === 'signin' ? 'Welcome Back!' : 'Create Your Account'}</h3>
            <p>
              {tab === 'signin'
                ? 'Sign in to access your booked equipment history and chat with AI.'
                : 'Join EquipAI for zero-deposit rentals and exclusive promos.'}
            </p>
          </div>

          {error && <div className="login-alert-error">{error}</div>}

          {/* Google Sign-in Button with fixed dimensions */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="login-google-btn"
          >
            <svg
              className="google-svg-icon"
              viewBox="0 0 24 24"
              width="20"
              height="20"
            >
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <div className="login-divider">
            <span>or with email</span>
          </div>

          {/* Tabs */}
          <div className="login-tabs-nav">
            <button
              type="button"
              className={`login-tab-btn ${tab === 'signin' ? 'active' : ''}`}
              onClick={() => {
                setTab('signin');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`login-tab-btn ${tab === 'signup' ? 'active' : ''}`}
              onClick={() => {
                setTab('signup');
                setError('');
              }}
            >
              Create Account
            </button>
          </div>

          {/* Email / Password Form */}
          <form onSubmit={handleEmailAuth} className="login-form-fields">
            {tab === 'signup' && (
              <>
                <div className="login-input-group">
                  <label className="login-input-label">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Arun Kumar"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="login-input-control"
                  />
                </div>
                <div className="login-input-group">
                  <label className="login-input-label">Mobile Number</label>
                  <input
                    type="tel"
                    placeholder="e.g. 9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="login-input-control"
                  />
                </div>
              </>
            )}

            <div className="login-input-group">
              <label className="login-input-label">Email Address</label>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="login-input-control"
              />
            </div>

            <div className="login-input-group">
              <label className="login-input-label">Password</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="login-input-control"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary login-submit-btn"
            >
              {loading ? (
                <div className="loading-spinner small"></div>
              ) : (
                <>
                  <span>
                    {tab === 'signin'
                      ? 'Sign In & Open Portal'
                      : 'Register & Claim ₹1,000 Off'}
                  </span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Accounts */}
          <div className="login-demo-section">
            <span className="demo-section-label">
              ⚡ 1-Click Instant Demo Login:
            </span>
            <div className="demo-buttons-grid">
              <button
                type="button"
                onClick={() =>
                  handleQuickDemo(
                    'Arun Kumar',
                    'arun.tech@gmail.com',
                    'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'
                  )
                }
                className="demo-btn"
              >
                <UserCheck size={14} className="text-cyan" />
                <span>👨‍💻 Arun (Engineer)</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleQuickDemo(
                    'Priya Sharma',
                    'priya.lens@gmail.com',
                    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100'
                  )
                }
                className="demo-btn"
              >
                <UserCheck size={14} className="text-purple" />
                <span>👩‍🎨 Priya (Creator)</span>
              </button>
            </div>

            <div className="guest-explore-wrapper flex flex-col gap-2 mt-4">
              <button
                type="button"
                onClick={onExploreAsGuest}
                className="btn btn-secondary btn-sm w-full font-semibold flex items-center justify-center gap-1.5"
                id="login-explore-store-btn"
              >
                <span>🏠 Explore Storefront & Catalog (Guest Mode) →</span>
              </button>

              {onOpenAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="btn btn-secondary btn-sm w-full flex items-center justify-center gap-1.5 text-cyan-400 border-subtle"
                  id="login-open-admin-btn"
                >
                  <Shield size={14} />
                  <span>Fleet Operations Admin Portal 🔒</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
