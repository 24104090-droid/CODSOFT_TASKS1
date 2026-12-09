import React, { useState, useEffect } from 'react';
import { Search, Filter, ShoppingBag, Star, Zap, MessageSquare, CheckCircle, AlertTriangle } from 'lucide-react';
import { api, formatINR } from '../api';
import { getEquipmentImage, handleImageFallback } from '../utils/equipmentImages';

export default function CatalogTab({
  onSelectEquipmentForWizard,
  onAskAiAboutItem,
  initialSearchTerm = '',
  initialCategory = ''
}) {
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory || '');
  const [equipmentList, setEquipmentList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(initialSearchTerm || '');
  const [sortBy, setSortBy] = useState('recommended');

  useEffect(() => {
    if (initialSearchTerm !== undefined) setSearchTerm(initialSearchTerm);
    if (initialCategory !== undefined) setSelectedCategory(initialCategory);
  }, [initialSearchTerm, initialCategory]);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [cats, items] = await Promise.all([
          api.getCategories(),
          api.getEquipment()
        ]);
        setCategories(cats);
        setEquipmentList(items);
      } catch (err) {
        console.error("Failed to load catalog:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Filter & Sort
  const filteredItems = equipmentList.filter((item) => {
    const matchesCat = !selectedCategory || item.category === selectedCategory;
    const q = searchTerm.toLowerCase();
    const matchesSearch = !q ||
      item.name.toLowerCase().includes(q) ||
      item.brand.toLowerCase().includes(q) ||
      (item.tags && item.tags.some((t) => t.toLowerCase().includes(q))) ||
      (item.specs && Object.values(item.specs).some((v) => String(v).toLowerCase().includes(q)));
    return matchesCat && matchesSearch;
  });

  const sortedItems = [...filteredItems].sort((a, b) => {
    if (sortBy === 'rating') return b.rating - a.rating;
    if (sortBy === 'price_asc') return a.price_per_day - b.price_per_day;
    if (sortBy === 'price_desc') return b.price_per_day - a.price_per_day;
    return b.rating - a.rating; // recommended default
  });

  return (
    <div className="catalog-container animate-fade-in">
      {/* Top Search & Filter Bar */}
      <div className="catalog-header-bar glass-card">
        <div className="catalog-search-wrapper">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search equipment by name, brand (Sony, Apple, Canon...), or feature (4K, OLED, RTX, coding)..."
            className="catalog-search-input"
          />
          {searchTerm && (
            <button onClick={() => setSearchTerm('')} className="clear-search-btn">✕</button>
          )}
        </div>

        <div className="catalog-sort-wrapper">
          <Filter size={16} className="text-muted" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="catalog-sort-select"
          >
            <option value="recommended">⭐ Recommended (Top Rated)</option>
            <option value="rating">★ Highest Rating</option>
            <option value="price_asc">💰 Price: Low to High</option>
            <option value="price_desc">💎 Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Categories Filter Pills */}
      <div className="category-pills-bar">
        <button
          onClick={() => setSelectedCategory('')}
          className={`category-pill ${selectedCategory === '' ? 'active' : ''}`}
        >
          <span>✨ All Equipment</span>
          <span className="pill-count">{equipmentList.length}</span>
        </button>

        {categories.map((c) => {
          const count = equipmentList.filter((i) => i.category === c.id).length;
          return (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c.id)}
              className={`category-pill ${selectedCategory === c.id ? 'active' : ''}`}
            >
              <span>{c.icon} {c.label}</span>
              <span className="pill-count">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Equipment Grid */}
      {loading ? (
        <div className="catalog-loading-state glass-card">
          <div className="loading-spinner"></div>
          <p>Loading equipment catalog...</p>
        </div>
      ) : sortedItems.length === 0 ? (
        <div className="catalog-empty-state glass-card">
          <ShoppingBag size={48} className="text-muted" />
          <h3>No equipment found</h3>
          <p>Try searching for a different keyword or relaxing category filters.</p>
          <button onClick={() => { setSearchTerm(''); setSelectedCategory(''); }} className="btn btn-secondary btn-sm mt-3">
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="equipment-grid">
          {sortedItems.map((item) => (
            <div key={item.id} className="equipment-grid-card glass-card">
              {/* Product Real-Time Image Media */}
              <div className="equipment-card-media">
                <img
                  src={getEquipmentImage(item)}
                  alt={item.name}
                  loading="lazy"
                  onError={(e) => handleImageFallback(e, item.category)}
                  className="equipment-card-img"
                />
                <div className="equipment-card-media-overlay">
                  <span className="media-category-badge">{item.category}</span>
                  <span className={`media-stock-tag ${item.available > 0 ? 'available' : 'booked'}`}>
                    {item.available > 0 ? `${item.available} in Hub` : 'Reserved'}
                  </span>
                </div>
              </div>

              <div className="card-top">
                <span className="badge badge-indigo">{item.brand}</span>
                <div className="rating-pill">
                  <Star size={13} className="text-amber fill-amber" />
                  <span>{item.rating}</span>
                </div>
              </div>

              <div className="item-title">{item.name}</div>

              {/* Price Row */}
              <div className="price-tag-row">
                <span className="price-number">{formatINR(item.price_per_day)}</span>
                <span className="price-period">/ day</span>
                <span className={`stock-status ${item.available > 0 ? 'available' : 'booked'}`}>
                  {item.available > 0 ? (
                    <><CheckCircle size={12} /> {item.available} in Stock</>
                  ) : (
                    <><AlertTriangle size={12} /> Out of Stock</>
                  )}
                </span>
              </div>

              {/* Specs Chips */}
              <div className="specs-container">
                {Object.entries(item.specs || {}).map(([key, val]) => (
                  <div key={key} className="spec-badge">
                    <span className="spec-label">{key}:</span> {val}
                  </div>
                ))}
              </div>

              {/* Tags */}
              {item.tags && (
                <div className="tags-container">
                  {item.tags.map((tag) => (
                    <span key={tag} className="tag-pill">#{tag}</span>
                  ))}
                </div>
              )}

              {/* Action Buttons */}
              <div className="card-footer-actions">
                <button
                  onClick={() => onSelectEquipmentForWizard(item)}
                  className="btn btn-primary btn-sm flex-1"
                >
                  <Zap size={14} />
                  <span>Rent Now</span>
                </button>

                <button
                  onClick={() => onAskAiAboutItem(item)}
                  className="btn btn-secondary btn-sm"
                  title="Ask AI Assistant about this item"
                >
                  <MessageSquare size={14} />
                  <span>Ask AI</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
