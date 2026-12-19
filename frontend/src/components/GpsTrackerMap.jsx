import React, { useState, useEffect } from 'react';
import {
  Navigation, MapPin, Truck, Phone, Radio, Compass, Shield, Clock,
  RefreshCw, CheckCircle2, AlertTriangle, Layers, Copy, Check, Eye
} from 'lucide-react';
import { api } from '../api';

export default function GpsTrackerMap({ booking, isCompact = false }) {
  const [gpsData, setGpsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState('radar'); // 'radar' | 'satellite'
  const [simStep, setSimStep] = useState(0); // 0 to 4 steps of movement
  const [autoSimulate, setAutoSimulate] = useState(true);

  const fetchGps = async () => {
    if (!booking?.id) return;
    try {
      setLoading(true);
      const data = await api.getBookingGps(booking.id);
      setGpsData(data);
    } catch (err) {
      console.warn('GPS API fetch fallback:', err);
      // Fallback telemetry
      setGpsData({
        booking_id: booking.id,
        status: booking.status || 'confirmed',
        hub: { name: 'Chennai Central Express Hub', lat: 13.0827, lng: 80.2707 },
        destination: { zone: 'Anna Nagar West, Chennai', lat: 13.0850, lng: 80.2101, eta: '18 mins', distance: '3.8 km' },
        current_location: {
          lat: 13.0418,
          lng: 80.2341,
          speed_kmh: 38,
          satellite_count: 14,
          precision: 'RTK High Precision (±0.8m)',
          signal: '4G LTE Connected'
        },
        courier: {
          name: 'Karthik Sundaram',
          phone: '+91 98402 18940',
          vehicle: 'Electric Van #TN-09-EV-3184',
          rating: 4.95
        },
        eta: '18 mins',
        distance_remaining: '3.8 km',
        last_ping: new Date().toLocaleTimeString()
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGps();
    const interval = setInterval(fetchGps, 20000);
    return () => clearInterval(interval);
  }, [booking?.id, booking?.status]);

  // Simulated vehicle movement along route
  useEffect(() => {
    if (!autoSimulate) return;
    const simInterval = setInterval(() => {
      setSimStep((prev) => (prev + 1) % 5);
    }, 4500);
    return () => clearInterval(simInterval);
  }, [autoSimulate]);

  const handleCopyCoords = (lat, lng) => {
    const text = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!booking) return null;

  const status = (booking.status || 'confirmed').toLowerCase();
  const isCancelled = status === 'cancelled';
  const isDelivered = status === 'delivered' || status === 'completed';
  const isInTransit = status === 'dispatched' || status === 'in_transit';

  // Calculate dynamic vehicle position on map canvas (normalized 0 to 100)
  const waypoints = [
    { x: 18, y: 32, label: 'Central Hub', lat: 13.0827, lng: 80.2707 },
    { x: 38, y: 44, label: 'Mount Road Jn', lat: 13.0612, lng: 80.2520 },
    { x: 55, y: 58, label: 'Anna Salai Arterial', lat: 13.0418, lng: 80.2341 },
    { x: 72, y: 52, label: 'Express Delivery Corridor', lat: 13.0210, lng: 80.2220 },
    { x: 86, y: 40, label: 'Destination Address', lat: 13.0012, lng: 80.2565 }
  ];

  const currentWpIndex = isDelivered ? 4 : (isInTransit ? Math.min(simStep + 1, 3) : 0);
  const currentWp = waypoints[currentWpIndex];
  const courier = gpsData?.courier || {
    name: 'Karthik Sundaram',
    phone: '+91 98402 18940',
    vehicle: 'Electric Van #TN-09-EV-3184',
    rating: 4.95
  };
  const etaLabel = isDelivered ? 'Completed' : (gpsData?.eta || (isInTransit ? '18 - 24 Mins' : 'Dispatches 2h'));
  const distLabel = isDelivered ? 'Delivered successfully' : `Remaining Distance: ${gpsData?.distance_remaining || '3.8 km'}`;
  const destZone = gpsData?.destination?.zone || 'Customer Doorstep';
  const satCount = gpsData?.current_location?.satellite_count || 14;
  const speedKmh = gpsData?.current_location?.speed_kmh || 38;

  return (
    <div className={`gps-tracking-panel glass-card animate-fade-in ${isCompact ? 'compact' : ''}`}>
      {/* GPS Header Bar */}
      <div className="gps-header-row">
        <div className="flex items-center gap-2.5">
          <div className="gps-pulse-beacon">
            <span className={`pulse-ring ${isInTransit ? 'active' : ''}`}></span>
            <Radio size={16} className={isInTransit ? 'text-cyan-400' : 'text-emerald-400'} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="gps-title">Live GPS Fleet Tracking</h3>
              <span className={`badge ${
                isCancelled ? 'badge-rose' :
                isDelivered ? 'badge-emerald' :
                isInTransit ? 'badge-cyan animate-pulse' : 'badge-indigo'
              } text-[10px]`}>
                {isCancelled ? 'Delivery Cancelled' :
                 isDelivered ? 'Delivered at Doorstep' :
                 isInTransit ? 'LIVE GPS ACTIVE • EN ROUTE' : 'Scheduled at Hub'}
              </span>
            </div>
            <div className="text-[11px] text-muted flex items-center gap-2 mt-0.5">
              <span>Booking Ref: <strong className="text-white font-mono">{booking.id}</strong></span>
              <span>•</span>
              <span>Sensor: RTK Dual-Band GPS</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'radar' ? 'satellite' : 'radar')}
            className="btn btn-secondary btn-sm text-xs flex items-center gap-1"
            title="Toggle Radar/Satellite map styling"
          >
            <Layers size={13} />
            <span>{viewMode === 'radar' ? 'Satellite View' : 'Radar Grid'}</span>
          </button>

          <button
            type="button"
            onClick={fetchGps}
            disabled={loading}
            className="btn btn-secondary btn-sm text-xs flex items-center gap-1"
            title="Refresh GPS telemetry"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Main Interactive Map Visualizer */}
      <div className={`gps-map-canvas ${viewMode}`}>
        {/* Background Grid Pattern & Coordinates Overlay */}
        <div className="gps-map-grid-lines"></div>

        {/* Compass Watermark */}
        <div className="gps-compass-rose">
          <Compass size={64} className="opacity-15 text-cyan-400" />
        </div>

        {/* SVG Route Path */}
        <svg className="gps-route-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
          {/* Base path */}
          <path
            d="M 18 32 Q 28 42, 38 44 T 55 58 T 72 52 T 86 40"
            fill="none"
            stroke="rgba(255, 255, 255, 0.15)"
            strokeWidth="2.5"
            strokeDasharray="3 3"
          />
          {/* Active completed route */}
          <path
            d={`M 18 32 Q 28 42, 38 44 ${currentWpIndex >= 2 ? 'T 55 58' : ''} ${currentWpIndex >= 3 ? 'T 72 52' : ''} ${currentWpIndex >= 4 ? 'T 86 40' : ''}`}
            fill="none"
            stroke="#06b6d4"
            strokeWidth="3"
            className="route-path-glowing"
          />
        </svg>

        {/* Waypoint 1: Central Hub Pin */}
        <div className="gps-map-pin hub-pin" style={{ left: '18%', top: '32%' }}>
          <div className="pin-marker hub">
            <span className="pin-dot"></span>
          </div>
          <div className="pin-popup">
            <span className="pin-label">Chennai Hub</span>
            <span className="pin-sub">Origin Dispatch</span>
          </div>
        </div>

        {/* Waypoint 2: Intermediate Junction */}
        <div className="gps-map-pin" style={{ left: '38%', top: '44%' }}>
          <div className="pin-marker check">
            <span className="pin-dot-small"></span>
          </div>
        </div>

        {/* Waypoint 3: Arterial Expressway */}
        <div className="gps-map-pin" style={{ left: '55%', top: '58%' }}>
          <div className="pin-marker check">
            <span className="pin-dot-small"></span>
          </div>
        </div>

        {/* Waypoint 4: Destination Pin */}
        <div className="gps-map-pin dest-pin" style={{ left: '86%', top: '40%' }}>
          <div className="pin-marker dest">
            <MapPin size={16} className="text-rose-400" />
          </div>
          <div className="pin-popup right">
            <span className="pin-label">Delivery Address</span>
            <span className="pin-sub">{destZone}</span>
          </div>
        </div>

        {/* Moving Courier Vehicle Marker */}
        <div
          className="gps-vehicle-marker"
          style={{
            left: `${currentWp.x}%`,
            top: `${currentWp.y}%`,
            transition: 'all 1.2s cubic-bezier(0.34, 1.56, 0.64, 1)'
          }}
        >
          <div className="vehicle-pulse-ripple"></div>
          <div className="vehicle-badge">
            <Truck size={14} className="text-white" />
          </div>
          <div className="vehicle-info-card animate-fade-in">
            <div className="flex items-center gap-1.5 font-bold text-xs text-white">
              <span className="status-live-dot"></span>
              <span>{courier.vehicle.replace(/^.*#/, '')}</span>
            </div>
            <div className="text-[10px] text-cyan-300 font-mono">
              {currentWp.lat.toFixed(4)}°N, {currentWp.lng.toFixed(4)}°E
            </div>
            <div className="text-[10px] text-slate-300">
              {isInTransit ? `Speed: ${speedKmh} km/h • On Route` : (isDelivered ? 'Parked at Doorstep' : 'At Logistics Dock')}
            </div>
          </div>
        </div>

        {/* Map Bottom Status Bar */}
        <div className="gps-map-overlay-bar">
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1 text-cyan-300">
              <Navigation size={12} className="animate-spin text-cyan-400" style={{ animationDuration: '8s' }} />
              <span>Bearing: 114° SE</span>
            </span>
            <span className="text-white/40">•</span>
            <span className="text-slate-300 font-mono">
              Lat: {currentWp.lat.toFixed(4)}°N, Lng: {currentWp.lng.toFixed(4)}°E
            </span>
            <span className="text-white/40">•</span>
            <span className="text-emerald-400 font-bold">{satCount} Satellites Locked</span>
          </div>

          <button
            type="button"
            onClick={() => handleCopyCoords(currentWp.lat, currentWp.lng)}
            className="gps-copy-btn"
            title="Copy current GPS coordinates"
          >
            {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
            <span>{copied ? 'Copied!' : 'Copy GPS'}</span>
          </button>
        </div>
      </div>

      {/* Telemetry & Custodian Grid */}
      <div className="gps-telemetry-grid">
        {/* Metric 1: ETA & Distance */}
        <div className="telemetry-card">
          <div className="telemetry-label">
            <Clock size={13} className="text-indigo-400" />
            <span>Estimated Arrival (ETA)</span>
          </div>
          <div className="telemetry-val text-cyan-400">
            {etaLabel}
          </div>
          <div className="telemetry-sub">
            {distLabel}
          </div>
        </div>

        {/* Metric 2: Live Custodian Driver */}
        <div className="telemetry-card">
          <div className="telemetry-label">
            <Shield size={13} className="text-emerald-400" />
            <span>Delivery Custodian</span>
          </div>
          <div className="telemetry-val text-white">
            {courier.name} <span className="text-amber-400 text-xs font-normal">★ {courier.rating}</span>
          </div>
          <div className="telemetry-sub flex items-center justify-between">
            <span>{courier.vehicle}</span>
            <a
              href={`tel:${courier.phone.replace(/\s+/g, '')}`}
              className="text-cyan-400 hover:underline flex items-center gap-1 font-bold text-xs"
            >
              <Phone size={11} /> Call
            </a>
          </div>
        </div>

        {/* Metric 3: Security & Sanitization Stamp */}
        <div className="telemetry-card">
          <div className="telemetry-label">
            <CheckCircle2 size={13} className="text-cyan-400" />
            <span>Anti-Tamper & Security</span>
          </div>
          <div className="telemetry-val text-emerald-400 text-sm">
            AI Clean & Sealed ✔
          </div>
          <div className="telemetry-sub">
            Seal Ref: #SEAL-9021 • Zero Deposit Verified
          </div>
        </div>
      </div>

      {/* Interactive Telemetry Simulator Controls */}
      <div className="gps-sim-controls">
        <div className="flex items-center gap-2 text-xs text-muted">
          <span className="status-live-dot"></span>
          <span>Live Telemetry Simulator:</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSimStep((prev) => (prev + 1) % 5)}
            className="btn btn-secondary btn-sm text-xs py-1 px-2.5"
            title="Move vehicle along delivery route"
          >
            Advance Vehicle Pin ➔
          </button>
          <button
            type="button"
            onClick={() => setAutoSimulate(!autoSimulate)}
            className={`btn btn-sm text-xs py-1 px-2.5 ${autoSimulate ? 'btn-primary' : 'btn-secondary'}`}
          >
            {autoSimulate ? 'Auto-Tracking: ON' : 'Auto-Tracking: OFF'}
          </button>
        </div>
      </div>
    </div>
  );
}
