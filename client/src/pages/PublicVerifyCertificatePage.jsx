import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ShieldCheck,
  Award,
  CheckCircle2,
  XCircle,
  Building2,
  Laptop,
  Search,
  Lock,
  ArrowLeft,
  Calendar,
  Layers,
  FileCheck,
} from 'lucide-react';
import { certificateService } from '../services/api';

const PublicVerifyCertificatePage = () => {
  const { certificateNumber: paramCertNumber } = useParams();
  const [searchInput, setSearchInput] = useState(paramCertNumber || '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const fetchVerification = async (certNumber) => {
    if (!certNumber?.trim()) return;
    try {
      setLoading(true);
      setError(null);
      setResult(null);

      const res = await certificateService.verifyCertificate(certNumber.trim().toUpperCase());
      const success = res?.success ?? res?.data?.success ?? true;
      const data = res?.data || res;

      if (success && (data?.certificate || data?.verified)) {
        setResult(data);
      } else {
        setError('Invalid or non-existent certificate number.');
      }
    } catch (err) {
      console.error('Verification error:', err);
      setError(err.message || err.response?.data?.message || 'Certificate verification failed or certificate does not exist.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (paramCertNumber) {
      setSearchInput(paramCertNumber);
      fetchVerification(paramCertNumber);
    }
  }, [paramCertNumber]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchInput.trim()) {
      fetchVerification(searchInput);
    }
  };

  const cert = result?.certificate;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-emerald-500 selection:text-white">
      {/* Top Header */}
      <header className="border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-white font-bold text-lg">
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span>E-Waste<span className="text-emerald-400">Track</span></span>
          </Link>
          <div className="flex items-center gap-3 text-xs">
            <span className="hidden sm:inline text-slate-400">Digital Chain-of-Custody Verification Portal</span>
            <Link
              to="/login"
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition"
            >
              Portal Login
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-3xl mx-auto w-full px-4 py-8 sm:py-12 flex-1 space-y-8">
        {/* Title */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
            <Award className="w-4 h-4" /> Public Certificate Verification
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-white">
            Verify Digital Recycling Certificate
          </h1>
          <p className="text-sm text-slate-400 max-w-lg mx-auto">
            Validate the authenticity, chain-of-custody, and cryptographic authorization of an official Eco-Chain recycling certificate.
          </p>
        </div>

        {/* Search Input Box */}
        <form onSubmit={handleSearch} className="relative flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-xl mx-auto w-full">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Enter Certificate ID (e.g. CERT-20260818-0001)"
              className="w-full pl-10 pr-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono shadow-lg transition"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-semibold transition shadow-md shadow-emerald-950 disabled:opacity-50 text-center"
          >
            {loading ? 'Verifying...' : 'Verify'}
          </button>
        </form>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-12 space-y-3">
            <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-400">Verifying digital certificate with cryptographic records...</p>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="p-6 rounded-2xl bg-rose-950/20 border border-rose-500/30 text-center space-y-3 max-w-xl mx-auto animate-in fade-in duration-200">
            <XCircle className="w-10 h-10 text-rose-400 mx-auto" />
            <h3 className="text-base font-bold text-white">Certificate Verification Failed</h3>
            <p className="text-xs text-rose-300">{error}</p>
          </div>
        )}

        {/* Verification Success Result */}
        {cert && !loading && (
          <div className="bg-slate-900/80 border border-emerald-500/40 rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl shadow-emerald-950/40 animate-in fade-in duration-300">
            {/* Status Header */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-6 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                      Verified Authentic Certificate
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      {cert.certificateStatus || 'ACTIVE'}
                    </span>
                  </div>
                  <h2 className="text-xl font-extrabold text-white font-mono">{cert.certificateNumber}</h2>
                </div>
              </div>
              <div className="text-right text-xs text-slate-400">
                <span>Issue Date:</span>
                <p className="font-semibold text-slate-200">
                  {new Date(cert.issueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                </p>
              </div>
            </div>

            {/* Specifications Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Asset Box */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-800 text-xs font-bold text-slate-300 uppercase tracking-wider">
                  <Laptop className="w-4 h-4 text-emerald-400" /> Recycled Asset
                </div>
                <div className="space-y-1.5 text-xs">
                  <div>
                    <span className="text-slate-400">Asset ID:</span>{' '}
                    <strong className="text-white font-mono">{cert.asset.assetId}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Name & Type:</span>{' '}
                    <strong className="text-white">{cert.asset.name} ({cert.asset.type})</strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Origin Organization:</span>{' '}
                    <strong className="text-white">{cert.organization.name}</strong>
                  </div>
                </div>
              </div>

              {/* Recycler Box */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-800 text-xs font-bold text-slate-300 uppercase tracking-wider">
                  <Building2 className="w-4 h-4 text-emerald-400" /> Authorized Recycler
                </div>
                <div className="space-y-1.5 text-xs">
                  <div>
                    <span className="text-slate-400">Facility:</span>{' '}
                    <strong className="text-white">{cert.recycler.companyName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Facility Code:</span>{' '}
                    <strong className="text-white font-mono">{cert.recycler.recyclerId || cert.recycler.licenseNumber || 'RCL-VERIFIED'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Method:</span>{' '}
                    <strong className="text-white">{cert.recyclingMethod}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Official Certification Statement */}
            <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/20 text-center">
              <p className="text-xs sm:text-sm text-emerald-200/90 leading-relaxed italic">
                "{cert.statement}"
              </p>
            </div>

            {/* Digital Authorization Section */}
            <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-emerald-400 font-bold uppercase text-[11px] tracking-wider">
                <Lock className="w-3.5 h-3.5" /> Digital Authorization Integrity
              </div>
              <p className="text-slate-300">
                <span className="text-slate-400">Authorized by:</span>{' '}
                <strong className="text-white">{cert.digitalAuthorization.authorizedBy}</strong> through E-WasteTrack
              </p>
              <div>
                <span className="text-slate-400">Cryptographic Signature ({cert.digitalAuthorization.signingAlgorithm}):</span>
                <div className="mt-1 p-2 rounded bg-black/60 border border-slate-800 font-mono text-[10px] text-emerald-400 break-all select-all">
                  {cert.digitalAuthorization.digitalSignature}
                </div>
              </div>
              <p className="text-[10px] text-slate-400 italic">
                {cert.digitalAuthorization.disclaimer}
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950 py-6 text-center text-xs text-slate-400">
        <p>Eco-Chain • Digital Chain-of-Custody &amp; Safe E-Waste Disposal Platform</p>
        <p className="text-[10px] text-slate-400 mt-1">Ministry of Electronics &amp; IT (MeitY) • Smart India Hackathon 2026</p>
      </footer>
    </div>
  );
};

export default PublicVerifyCertificatePage;
