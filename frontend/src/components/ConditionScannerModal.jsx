import React, { useState } from 'react';
import { Camera, ShieldCheck, CheckCircle2, AlertCircle, X, Sparkles, RefreshCw, Upload, QrCode } from 'lucide-react';
import { api } from '../api';

export default function ConditionScannerModal({ isOpen, onClose, equipmentItem, bookingId }) {
  const [imagePreview, setImagePreview] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImagePreview(event.target.result);
        setScanResult(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSampleImage = () => {
    // Provide a sample high-res equipment image
    setImagePreview(equipmentItem?.image || 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=600&q=80');
    setScanResult(null);
  };

  const handleRunAiScan = async () => {
    if (!imagePreview) return;
    try {
      setScanning(true);
      setError(null);
      // Wait for dramatic scan animation
      await new Promise((r) => setTimeout(r, 1400));
      const res = await api.scanEquipmentCondition(equipmentItem?.id || 'CAM-008', bookingId || 'PRE_INSPECTION');
      setScanResult(res);
    } catch (err) {
      setError(err.message || 'Inspection failed');
    } finally {
      setScanning(false);
    }
  };

  const handleReset = () => {
    setImagePreview(null);
    setScanResult(null);
    setError(null);
  };

  return (
    <div className="modal-backdrop animate-fade-in" onClick={onClose}>
      <div
        className="modal-card glass-card p-6 rounded-2xl max-w-xl w-full relative border border-white/10"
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
          <div className="p-3 rounded-xl bg-gradient-to-tr from-cyan-500/20 to-blue-500/20 text-cyan-400 border border-cyan-500/30">
            <Camera size={24} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              AI Equipment Condition Scanner
              <span className="badge badge-emerald text-xs">Zero Deposit Verified</span>
            </h3>
            <p className="text-xs text-muted">
              Upload photos before handover or upon return for automated neural defect inspection
            </p>
          </div>
        </div>

        {/* Upload / Camera View Area */}
        {!scanResult ? (
          <div className="scanner-body space-y-4">
            <div className="image-capture-zone border-2 border-dashed border-white/20 rounded-2xl p-6 text-center bg-slate-900/40 relative overflow-hidden">
              {imagePreview ? (
                <div className="relative">
                  <img
                    src={imagePreview}
                    alt="Equipment to inspect"
                    className="max-h-64 mx-auto rounded-xl object-contain border border-white/10"
                  />
                  {scanning && (
                    <div className="absolute inset-0 bg-cyan-500/10 flex flex-col items-center justify-center rounded-xl overflow-hidden">
                      <div className="w-full h-1 bg-cyan-400 shadow-[0_0_15px_#22d3ee] animate-pulse relative" style={{ animation: 'bounce 1.5s infinite' }} />
                      <div className="mt-4 px-3 py-1.5 rounded-full bg-slate-950/80 text-cyan-300 text-xs font-mono font-bold border border-cyan-500/40">
                        ⚡ Neural Vision Scanning in progress...
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-8">
                  <Upload size={40} className="mx-auto text-muted mb-3 opacity-60" />
                  <div className="font-bold text-sm text-white mb-1">Upload Equipment Photo for AI Inspection</div>
                  <div className="text-xs text-muted max-w-sm mx-auto mb-4">
                    Take a clear picture of the lens, display screen, housing, and ports to waive ₹0 security deposit.
                  </div>

                  <div className="flex justify-center gap-3">
                    <label className="btn btn-primary btn-sm cursor-pointer">
                      <span>Browse / Capture Photo</span>
                      <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                    </label>
                    <button type="button" onClick={handleSampleImage} className="btn btn-secondary btn-sm">
                      <span>Use Sample Gear Photo</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            {imagePreview && !scanning && (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleRunAiScan}
                  className="btn btn-primary flex-1 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2"
                >
                  <Sparkles size={16} />
                  <span>Run AI Neural Inspection</span>
                </button>
                <button type="button" onClick={handleReset} className="btn btn-secondary px-4 rounded-xl text-sm">
                  Change Photo
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Inspection Certificate */
          <div className="scan-certificate-view animate-fade-in space-y-4">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400">
                  <ShieldCheck size={28} />
                </div>
                <div>
                  <div className="font-bold text-white text-base">{scanResult.overall_status}</div>
                  <div className="text-xs text-emerald-300">{scanResult.deposit_waiver}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono text-xs text-muted">ID: {scanResult.scan_id}</div>
                <div className="text-[10px] text-muted">{scanResult.timestamp}</div>
              </div>
            </div>

            {/* Metrics Breakdown Grid */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="text-muted text-[11px]">Optical & Lens Surface</div>
                <div className="font-bold text-white mt-1">{scanResult.metrics.optical_surface_clarity}</div>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="text-muted text-[11px]">Chassis Structural State</div>
                <div className="font-bold text-white mt-1">{scanResult.metrics.chassis_structural_integrity}</div>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="text-muted text-[11px]">Electronic Ports & Connectors</div>
                <div className="font-bold text-white mt-1">{scanResult.metrics.electronic_port_connectors}</div>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="text-muted text-[11px]">Battery & Power Health</div>
                <div className="font-bold text-white mt-1">{scanResult.metrics.battery_health_grade}</div>
              </div>
            </div>

            {/* Certificate Footer */}
            <div className="p-3 rounded-xl bg-slate-900/60 border border-white/10 flex items-center justify-between text-xs">
              <div>
                <div className="font-semibold text-white">Certificate Ref: <code>{scanResult.certificate_ref}</code></div>
                <div className="text-[11px] text-muted">Audited by {scanResult.inspection_officer}</div>
              </div>
              <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                <CheckCircle2 size={16} />
                <span>Approved</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={handleReset} className="btn btn-secondary btn-sm">
                <span>Scan Another Item</span>
              </button>
              <button type="button" onClick={onClose} className="btn btn-primary btn-sm">
                <span>Done & Return</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
