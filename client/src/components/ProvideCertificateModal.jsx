import React, { useState } from 'react';
import {
  X,
  Award,
  ShieldCheck,
  Building2,
  Laptop,
  CheckCircle,
  AlertCircle,
  FileCheck2,
  ArrowRight,
} from 'lucide-react';
import { recyclingService } from '../services/api';

const ProvideCertificateModal = ({ isOpen, onClose, asset, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [remarks, setRemarks] = useState('');

  if (!isOpen || !asset) return null;

  const orgName = asset.organization?.name || asset.organization || 'Originating Organization';
  const orgId = asset.organization?.organizationId || 'ORG-REF';

  const handleGenerateCertificate = async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await recyclingService.generateCertificate(asset._id, { remarks });
      const success = res?.success ?? res?.data?.success ?? true;
      const certificate = res?.certificate ?? res?.data?.certificate ?? res;

      if (success && certificate) {
        onSuccess(certificate);
      } else {
        setError(res?.message || res?.data?.message || 'Failed to generate certificate.');
      }
    } catch (err) {
      console.error('Certificate generation error:', err);
      setError(err.message || err.response?.data?.message || 'Server error while generating digital certificate.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl w-full max-w-lg shadow-2xl shadow-emerald-950/50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Provide Digital Certificate</h3>
              <p className="text-xs text-slate-400">Validate chain-of-custody & issue official digital certificate</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Asset Summary Card */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-xs">
              <span className="text-slate-400">Target Asset:</span>
              <span className="font-mono font-semibold text-emerald-400">{asset.assetId}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-slate-400">Name:</span>
                <p className="font-medium text-white">{asset.name}</p>
              </div>
              <div>
                <span className="text-slate-400">Type:</span>
                <p className="font-medium text-white">{asset.type}</p>
              </div>
              <div className="col-span-2">
                <span className="text-slate-400">Organization:</span>
                <p className="font-medium text-white">{orgName} ({orgId})</p>
              </div>
              <div className="col-span-2">
                <span className="text-slate-400">Current Status:</span>
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 mt-1 rounded-md bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 font-semibold text-[11px]">
                  <CheckCircle className="w-3.5 h-3.5" /> RECYCLED (Ready for Certification)
                </div>
              </div>
            </div>
          </div>

          {/* System Validation Notice */}
          <div className="p-3.5 rounded-lg bg-emerald-950/20 border border-emerald-500/20 text-xs space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-semibold">
              <ShieldCheck className="w-4 h-4" /> Automatic Chain-of-Custody Validation
            </div>
            <p className="text-slate-300 text-[11px] leading-relaxed">
              Upon clicking generate, the system validates the complete 20-point chain of custody (maintenance recommendation, retirement approval, pickup handover, physical receipt, and recycling completion) and issues an authentic digital certificate with an HMAC-SHA256 signature and QR code.
            </p>
          </div>

          {/* Optional Remarks */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Certification Remarks (Optional)
            </label>
            <textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Certified electronic scrap recycling completed under ISO-14001 guidelines"
              rows={2}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleGenerateCertificate}
            disabled={loading}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition disabled:opacity-50 shadow-md shadow-emerald-950"
          >
            <FileCheck2 className="w-4 h-4" />
            {loading ? 'Validating & Generating...' : 'Generate Official Certificate'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProvideCertificateModal;
