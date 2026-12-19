import React, { useState, useEffect } from 'react';
import {
  Sparkles, ShieldCheck, Truck, RefreshCcw, Search, ArrowRight,
  Star, Zap, CheckCircle2, Bot, ShoppingBag, LayoutDashboard,
  Clock, Award, ChevronRight, Tag, Shield, Compass, Headphones,
  Camera, Laptop, Gamepad2, Smartphone, Projector, Mic
} from 'lucide-react';
import { api, formatINR } from '../api';
import { getEquipmentImage, handleImageFallback } from '../utils/equipmentImages';

export default function HomeTab({
  onNavigateTab,
  onSelectEquipmentForWizard,
  onAskAiAboutItem,
  onSearchCatalog
}) {
  const [featuredEquipment, setFeaturedEquipment] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState('all');

  useEffect(() => {
    async function loadInitialData() {
      try {
        setLoading(true);
        const [cats, items] = await Promise.all([
          api.getCategories(),
          api.getEquipment()
        ]);
        setCategories(cats || []);
        setFeaturedEquipment(items || []);
      } catch (err) {
        console.warn('Failed to load home page data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadInitialData();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (onSearchCatalog) {
      onSearchCatalog(searchQuery);
    } else {
      onNavigateTab('catalog');
    }
  };

  const categoryIcons = {
    laptop: Laptop,
    camera: Camera,
    gaming: Gamepad2,
    audio: Mic,
    headphones: Headphones,
    smartphone: Smartphone,
    projector: Projector
  };

  // Filter items for showcase
  const displayedItems = featuredEquipment
    .filter((item) => activeCategoryFilter === 'all' || item.category === activeCategoryFilter)
    .slice(0, 6);

  return (
    <div className="home-container animate-fade-in">
      {/* Hero Showcase Section */}
      <section className="home-hero-section glass-card">
        <div className="home-hero-content">
          <div className="home-hero-badge">
            <Sparkles size={16} className="text-cyan-400 animate-pulse" />
            <span>Next-Gen AI Equipment Rental • Zero Security Deposit</span>
          </div>

          <h1 className="home-hero-title">
            Rent Pro Tech, Cameras & Gear <br />
            <span className="hero-gradient-text">Delivered In 2–4 Hours</span>
          </h1>

          <p className="home-hero-subtitle">
            Experience Sony Cinema Cameras, Apple M3 MacBooks, PS5 Consoles, and Studio Audio Gear with
            instant DigiLocker KYC verification, AI condition scanning, and live GPS doorstep delivery.
          </p>

          {/* Quick Search Input */}
          <form onSubmit={handleSearchSubmit} className="home-search-bar">
            <div className="home-search-input-wrapper">
              <Search size={20} className="home-search-icon" />
              <input
                type="text"
                placeholder="Search MacBook Pro, Sony A7 IV, PS5, iPhone 15 Pro..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="home-search-field"
              />
            </div>
            <button type="submit" className="btn btn-primary home-search-btn">
              <span>Find Gear</span>
              <ArrowRight size={16} />
            </button>
          </form>

          {/* Action CTAs */}
          <div className="home-cta-actions">
            <button
              onClick={() => onNavigateTab('catalog')}
              className="btn btn-primary btn-lg flex items-center gap-2"
              id="home-btn-catalog"
            >
              <ShoppingBag size={18} />
              <span>Browse 150+ Fleet Items</span>
            </button>

            <button
              onClick={() => onNavigateTab('chat')}
              className="btn btn-secondary btn-lg flex items-center gap-2"
              id="home-btn-ai-chat"
            >
              <Bot size={18} className="text-cyan-400" />
              <span>Ask AI Concierge (Tamil/English)</span>
            </button>

            <button
              onClick={() => onNavigateTab('dashboard')}
              className="btn btn-secondary btn-lg flex items-center gap-2"
              id="home-btn-dashboard"
            >
              <LayoutDashboard size={18} className="text-indigo-400" />
              <span>Open Dashboard</span>
            </button>
          </div>

          {/* Key Trust Highlights */}
          <div className="home-trust-badges">
            <div className="trust-pill">
              <ShieldCheck size={16} className="text-emerald-400" />
              <span>Zero Security Deposit</span>
            </div>
            <div className="trust-pill">
              <Truck size={16} className="text-cyan-400" />
              <span>2–4h Express Delivery</span>
            </div>
            <div className="trust-pill">
              <RefreshCcw size={16} className="text-indigo-400" />
              <span>100% Instant Refund</span>
            </div>
            <div className="trust-pill">
              <Star size={16} className="text-amber-400" />
              <span>4.9/5 Rating (10K+ Orders)</span>
            </div>
          </div>
        </div>
      </section>

      {/* Live Metrics Row */}
      <section className="home-stats-strip">
        <div className="stats-strip-item glass-card">
          <div className="stats-number text-cyan-400">150+</div>
          <div className="stats-label">Pro Fleet Devices</div>
          <div className="stats-sub">Checked & Mint Condition</div>
        </div>

        <div className="stats-strip-item glass-card">
          <div className="stats-number text-emerald-400">2–4h</div>
          <div className="stats-label">Express Delivery</div>
          <div className="stats-sub">Live RTK GPS Tracking</div>
        </div>

        <div className="stats-strip-item glass-card">
          <div className="stats-number text-amber-400">₹0</div>
          <div className="stats-label">Security Deposit</div>
          <div className="stats-sub">With Verified Govt ID</div>
        </div>

        <div className="stats-strip-item glass-card">
          <div className="stats-number text-purple-400">100%</div>
          <div className="stats-label">Instant UPI Refund</div>
          <div className="stats-sub">Anytime Hassle-free</div>
        </div>
      </section>

      {/* Category Navigation Pills */}
      <section className="home-section">
        <div className="section-header-flex">
          <div>
            <h2 className="section-title">Explore by Category</h2>
            <p className="section-subtitle">Pick from professional grade electronics configured for creators, engineers and gamers.</p>
          </div>
          <button
            onClick={() => onNavigateTab('catalog')}
            className="view-all-link"
          >
            <span>View All Categories</span>
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="category-cards-grid">
          {categories.map((cat) => {
            const Icon = categoryIcons[cat.id] || ShoppingBag;
            return (
              <div
                key={cat.id}
                onClick={() => {
                  if (onSearchCatalog) onSearchCatalog('', cat.id);
                  else onNavigateTab('catalog');
                }}
                className="category-showcase-card glass-card"
              >
                <div className="category-icon-wrapper">
                  <Icon size={24} className="category-icon" />
                </div>
                <div className="category-details">
                  <h3 className="category-title">{cat.label || cat.name}</h3>
                  <span className="category-count">10+ Models Available</span>
                </div>
                <ArrowRight size={16} className="category-arrow" />
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured / Trending Gear Grid */}
      <section className="home-section">
        <div className="section-header-flex">
          <div>
            <div className="flex items-center gap-2">
              <span className="badge badge-indigo">Featured Hardware</span>
              <span className="badge badge-emerald">In Stock & Ready</span>
            </div>
            <h2 className="section-title mt-1">Trending Rental Gear</h2>
          </div>

          {/* Category filter tabs */}
          <div className="category-filter-pills">
            <button
              onClick={() => setActiveCategoryFilter('all')}
              className={`filter-pill-btn ${activeCategoryFilter === 'all' ? 'active' : ''}`}
            >
              All Gear
            </button>
            {categories.slice(0, 4).map((c) => (
              <button
                key={c.id}
                onClick={() => setActiveCategoryFilter(c.id)}
                className={`filter-pill-btn ${activeCategoryFilter === c.id ? 'active' : ''}`}
              >
                {c.label || c.name}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="loading-state-card glass-card">
            <div className="loading-spinner"></div>
            <p>Loading fleet inventory...</p>
          </div>
        ) : (
          <div className="featured-hardware-grid">
            {displayedItems.map((item) => {
              const imgUrl = getEquipmentImage(item);
              return (
                <div key={item.id} className="hardware-card glass-card">
                  {/* Image & Badges */}
                  <div className="hardware-image-container">
                    <img
                      src={imgUrl}
                      alt={item.name}
                      onError={(e) => handleImageFallback(e, item.category)}
                      className="hardware-product-img"
                    />
                    <div className="hardware-overlay-tags">
                      <span className="tag-brand">{item.brand}</span>
                      <span className="tag-rating">
                        <Star size={12} fill="#f59e0b" color="#f59e0b" />
                        {item.rating || 4.9}
                      </span>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="hardware-card-body">
                    <div className="hardware-id-row">
                      <span className="hardware-category">{item.category?.toUpperCase()}</span>
                      <span className="hardware-id">{item.id}</span>
                    </div>

                    <h4 className="hardware-title">{item.name}</h4>

                    {/* Specs snippet */}
                    {item.specs && (
                      <div className="hardware-specs-list">
                        {Object.entries(item.specs).slice(0, 2).map(([k, v]) => (
                          <span key={k} className="hardware-spec-badge">
                            {k}: {String(v)}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Pricing & Booking Row */}
                    <div className="hardware-footer-row">
                      <div className="hardware-price-wrap">
                        <div className="price-label">Rental Price</div>
                        <div className="price-amount">
                          {formatINR(item.price_per_day)}
                          <span className="price-unit">/day</span>
                        </div>
                      </div>

                      <div className="hardware-actions-wrap">
                        <button
                          onClick={() => onAskAiAboutItem(item)}
                          className="btn btn-secondary btn-sm"
                          title="Ask AI questions about this item"
                        >
                          <Bot size={15} className="text-cyan-400" />
                          <span>AI Info</span>
                        </button>

                        <button
                          onClick={() => onSelectEquipmentForWizard(item)}
                          className="btn btn-primary btn-sm font-semibold"
                          title="Instant Booking Wizard"
                        >
                          <Zap size={14} />
                          <span>Book</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Exclusive Promo Offers Banner */}
      <section className="home-promo-banner glass-card">
        <div className="promo-banner-content">
          <div className="promo-badge">
            <Tag size={16} />
            <span>Limited Time Rental Promos</span>
          </div>
          <h3 className="promo-title">Save Up to 25% On Your Next Booking</h3>
          <p className="promo-desc">
            Use exclusive discount coupon codes on checkout for instant savings. Zero security deposit applies to all eligible orders.
          </p>

          <div className="promo-codes-row">
            <div className="promo-code-card">
              <span className="code-text">FIRSTRENT</span>
              <span className="code-benefit">Flat 15% OFF (up to ₹1,000)</span>
            </div>
            <div className="promo-code-card">
              <span className="code-text">WEEKEND20</span>
              <span className="code-benefit">20% OFF on 2+ Days Rental</span>
            </div>
            <div className="promo-code-card">
              <span className="code-text">LONGSTAY25</span>
              <span className="code-benefit">25% OFF on 5+ Days Rental</span>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose EquipAI Grid */}
      <section className="home-section">
        <div className="text-center mb-8">
          <h2 className="section-title">Why Rent With EquipAI?</h2>
          <p className="section-subtitle max-w-2xl mx-auto">
            We eliminated the friction of old-school rental services with artificial intelligence, digital KYC, and automated fleet dispatch.
          </p>
        </div>

        <div className="why-us-grid">
          <div className="why-us-card glass-card">
            <div className="why-icon-box icon-emerald">
              <ShieldCheck size={28} />
            </div>
            <h3>Zero Security Deposit</h3>
            <p>
              Forget locking thousands of rupees in deposit. Complete digital Aadhaar/Passport verification via DigiLocker in 30 seconds.
            </p>
          </div>

          <div className="why-us-card glass-card">
            <div className="why-icon-box icon-cyan">
              <Truck size={28} />
            </div>
            <h3>Express Doorstep Delivery</h3>
            <p>
              Your hardware is packaged in tamper-evident security bags and dispatched via express courier with live high-precision GPS tracking.
            </p>
          </div>

          <div className="why-us-card glass-card">
            <div className="why-icon-box icon-indigo">
              <Sparkles size={28} />
            </div>
            <h3>AI Condition Scanner</h3>
            <p>
              Every device passes our 5-point optical & sensor clarity check. Get an automated mint-condition digital certificate before dispatch.
            </p>
          </div>

          <div className="why-us-card glass-card">
            <div className="why-icon-box icon-purple">
              <RefreshCcw size={28} />
            </div>
            <h3>Instant 100% Refunds</h3>
            <p>
              Change of plans? Cancel anytime before delivery and receive an automated 100% refund directly to your UPI ID or bank account.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works (3 Steps) */}
      <section className="home-section how-it-works-section glass-card">
        <h2 className="section-title text-center">How It Works in 3 Simple Steps</h2>
        <div className="steps-grid">
          <div className="step-card">
            <div className="step-number">1</div>
            <h4>Select Your Equipment</h4>
            <p>Browse our catalog or ask our Multilingual AI Assistant to configure the right equipment bundle for your project.</p>
          </div>

          <div className="step-connector">→</div>

          <div className="step-card">
            <div className="step-number">2</div>
            <h4>30-Second KYC & E-Sign</h4>
            <p>Verify your Government ID for Zero Deposit approval and sign the rental agreement with a one-time OTP.</p>
          </div>

          <div className="step-connector">→</div>

          <div className="step-card">
            <div className="step-number">3</div>
            <h4>Doorstep Handover</h4>
            <p>Track your delivery rider on live GPS radar. Inspect the security seal, test the gear, and start creating!</p>
          </div>
        </div>
      </section>

      {/* Quick Launch CTA Strip */}
      <section className="home-bottom-cta glass-card">
        <div className="bottom-cta-content">
          <h2>Ready to rent pro equipment today?</h2>
          <p>Over 10,000 creators, cinematographers and developers trust EquipAI.</p>
        </div>
        <div className="bottom-cta-buttons">
          <button
            onClick={() => onNavigateTab('catalog')}
            className="btn btn-primary btn-lg"
          >
            <ShoppingBag size={18} />
            <span>Explore Catalog</span>
          </button>
          <button
            onClick={() => onNavigateTab('wizard')}
            className="btn btn-secondary btn-lg"
          >
            <Zap size={18} />
            <span>Book Instantly</span>
          </button>
        </div>
      </section>
    </div>
  );
}
