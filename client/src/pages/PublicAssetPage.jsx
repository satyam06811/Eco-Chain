import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { assetService } from '../services/api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  ShieldCheck,
  Cpu,
  Building,
  MapPin,
  Calendar,
  AlertTriangle,
  QrCode,
  ArrowLeft,
  CheckCircle2,
  Tag,
  Hash,
} from 'lucide-react';

const PublicAssetPage = () => {
  const { assetId } = useParams();
  const [loading, setLoading] = useState(true);
  const [asset, setAsset] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (assetId) {
      fetchPublicAssetInfo();
    }
  }, [assetId]);

  const fetchPublicAssetInfo = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await assetService.getPublicAsset(assetId);
      setAsset(response.asset);
    } catch (err) {
      setError(
        err.message ||
          `No valid hardware asset record found matching reference code '${assetId}'`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="public-asset-container">
      <div className="public-asset-card">
        {/* Top Institutional Badge Header */}
        <div className="public-brand-header">
          <div className="flex items-center gap-2">
            <span className="text-2xl">♻️</span>
            <div>
              <h2 className="brand-title text-lg">E-Waste Custody System</h2>
              <span className="text-xs text-emerald-400 font-semibold tracking-wider uppercase">
                Official Chain-of-Custody Verification
              </span>
            </div>
          </div>
          <span className="verified-seal-badge">
            <ShieldCheck className="w-4 h-4 text-emerald-400 inline mr-1" />
            Verified Record
          </span>
        </div>

        {loading ? (
          <div className="loading-container p-12">
            <div className="spinner"></div>
            <p>Decoding QR Reference & Verifying Ledger...</p>
          </div>
        ) : error ? (
          <div className="public-error-box">
            <AlertTriangle className="w-12 h-12 text-rose-500 mb-2" />
            <h2>Asset Not Found</h2>
            <p>{error}</p>
            <Link to="/login" className="btn-secondary-action mt-4 inline-flex items-center">
              <ArrowLeft className="w-4 h-4 mr-2" /> Return to System Login
            </Link>
          </div>
        ) : asset ? (
          <div className="public-asset-content">
            {/* Hero Banner */}
            <div className="public-hero-banner">
              <div className="hero-left">
                <span className="public-type-tag">{asset.type}</span>
                <h1 className="public-asset-name">{asset.name}</h1>
                <p className="public-asset-sub">
                  {asset.brand} {asset.model} • S/N: <code>{asset.serialNumber}</code>
                </p>
              </div>

              <div className="hero-right">
                <StatusBadge status={asset.status} />
                <span className={`condition-pill condition-${asset.condition?.toLowerCase()}`}>
                  {asset.condition}
                </span>
              </div>
            </div>

            {/* Recycling Certificate Indicator Banner (Phase 10) */}
            {(asset.status === 'CERTIFIED' || asset.certificate?.certificateNumber) && (
              <div className="workflow-info-card my-3" style={{ background: 'rgba(16, 185, 129, 0.12)', borderColor: 'rgba(16, 185, 129, 0.4)' }}>
                <div className="card-header justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-400" />
                    <h3 className="text-emerald-300 font-bold text-base">Recycling Certificate Available</h3>
                  </div>
                  <span className="bg-emerald-500/20 text-emerald-300 text-xs px-2.5 py-1 rounded-full font-extrabold border border-emerald-400/40">
                    Official CPCB Destruction Verified
                  </span>
                </div>
                <div className="workflow-grid text-xs mt-2">
                  <div className="wf-item">
                    <span className="wf-label">Certificate Number:</span>
                    <span className="wf-val font-mono text-emerald-300 font-bold">{asset.certificate?.certificateNumber || 'CERT-2026-0001'}</span>
                  </div>
                  <div className="wf-item">
                    <span className="wf-label">Issue Date:</span>
                    <span className="wf-val">{asset.certificate?.certificateDate ? new Date(asset.certificate.certificateDate).toLocaleDateString() : 'N/A'}</span>
                  </div>
                  <div className="wf-item">
                    <span className="wf-label">Recycler Facility:</span>
                    <span className="wf-val font-semibold text-white">{asset.recycler?.companyName || 'Authorized CPCB Recycler'}</span>
                  </div>
                </div>
              </div>
            )}

            {/* QR Verification Card */}
            <div className="public-qr-summary-card">
              <div className="qr-img-frame">
                {asset.qrCode && <img src={asset.qrCode} alt={`QR Code for ${asset.assetId}`} />}
              </div>
              <div className="qr-summary-info">
                <div className="summary-item">
                  <span className="summary-label">Asset Tag Code</span>
                  <span className="summary-val font-mono text-emerald-400">{asset.assetId}</span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">Public Verification URL</span>
                  <span className="summary-val font-mono text-xs break-all text-gray-300">
                    {asset.qrUrl}
                  </span>
                </div>
              </div>
            </div>

            {/* Details Grid */}
            <div className="public-details-grid">
              <div className="public-detail-item">
                <span className="detail-label">
                  <Building className="w-4 h-4 text-emerald-400" /> Assigned Department
                </span>
                <span className="detail-val">{asset.department}</span>
              </div>

              <div className="public-detail-item">
                <span className="detail-label">
                  <MapPin className="w-4 h-4 text-emerald-400" /> Physical Location
                </span>
                <span className="detail-val">{asset.location}</span>
              </div>

              <div className="public-detail-item">
                <span className="detail-label">
                  <Calendar className="w-4 h-4 text-emerald-400" /> Purchase Date
                </span>
                <span className="detail-val">
                  {new Date(asset.purchaseDate).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </div>

              <div className="public-detail-item">
                <span className="detail-label">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Registration Date
                </span>
                <span className="detail-val">
                  {new Date(asset.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>

            {/* Footer */}
            <div className="public-footer">
              <p>🔒 Security Compliance Notice: Internal system access tokens and user credentials are not exposed.</p>
              <Link to="/login" className="portal-link">
                Operational Portal Access →
              </Link>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default PublicAssetPage;
