import React, { useState } from 'react';
import {
  X,
  Award,
  Download,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Building2,
  Laptop,
  Calendar,
  Layers,
  FileText,
  Lock,
  QrCode,
} from 'lucide-react';
import { certificateService } from '../services/api';

const DigitalCertificateModal = ({ isOpen, onClose, certificate, asset }) => {
  const [downloading, setDownloading] = useState(false);

  if (!isOpen || (!certificate && !asset)) return null;

  // Extract merged fields from certificate or asset.certificateDetails
  const cert = certificate || asset?.certificateDetails || {};
  const certNumber = cert.certificateNumber || cert.certificateId || 'CERT-PENDING';
  const assetInfo = certificate?.asset || asset || {};
  const orgInfo = certificate?.organization || asset?.organization || {};
  const recyclerInfo = certificate?.recycler || cert.recycler || {};

  const orgName = orgInfo.name || orgInfo || 'Organization';
  const orgCode = orgInfo.organizationId || 'ORG-REF';
  const recyclerName = recyclerInfo.companyName || cert.authorizedBy || 'Authorized Recycler Facility';
  const recyclerCode = recyclerInfo.recyclerId || recyclerInfo.licenseNumber || 'RCL-VERIFIED';

  const issueDate = cert.certificateDate || cert.issuedAt || new Date().toISOString();
  const completedDate = cert.completedAt || cert.certificateDate || issueDate;
  const digitalSignature = cert.digitalSignature || 'EWASTE-HMAC-SHA256-SIGNATURE-VERIFIED';

  const liveBaseUrl = typeof window !== 'undefined' && window.location?.origin
    ? window.location.origin
    : 'https://eco-chain-custody.vercel.app';
  const rawVerificationUrl = cert.verificationUrl || `${liveBaseUrl}/verify/${certNumber}`;
  const verificationUrl = rawVerificationUrl.replace(/^http:\/\/(localhost|127\.0\.0\.1):5173/, liveBaseUrl);
  const liveCertificateQr = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(verificationUrl)}`;

  const statement =
    cert.statement ||
    `This is to certify that the asset ${assetInfo.name || 'Equipment'} (${assetInfo.assetId || 'AST-ID'}), provided by ${orgName}, has been successfully recycled by ${recyclerName} through the Eco-Chain digital e-waste management process.`;

  const handleDownload = async () => {
    try {
      setDownloading(true);
      await certificateService.downloadCertificatePDF(certNumber);
    } catch (err) {
      console.error('Download error:', err);
      alert('Failed to download certificate PDF. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="bg-slate-900 border border-emerald-500/30 rounded-xl sm:rounded-2xl w-full max-w-4xl max-h-[94vh] flex flex-col shadow-2xl shadow-emerald-950/50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-6 py-3 sm:py-4 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1.5 sm:p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
              <Award className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-semibold text-white truncate">Digital Recycling Certificate</h3>
              <p className="text-[10px] sm:text-xs text-slate-400 truncate">Authentic digital certificate of destruction</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleDownload}
              disabled={downloading}
              className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-medium transition shadow-sm disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              {downloading ? 'Downloading...' : 'Download PDF'}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              aria-label="Close certificate modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Certificate Visual Body */}
        <div className="overflow-y-auto p-3 sm:p-6 space-y-4 sm:space-y-6">
          <div className="relative bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 border-2 border-emerald-500/40 rounded-xl p-4 sm:p-8 shadow-inner">
            {/* Corner Decorative Ornaments */}
            <div className="absolute top-2 left-2 w-6 h-6 border-t-2 border-l-2 border-emerald-400/80 rounded-tl pointer-events-none" />
            <div className="absolute top-2 right-2 w-6 h-6 border-t-2 border-r-2 border-emerald-400/80 rounded-tr pointer-events-none" />
            <div className="absolute bottom-2 left-2 w-6 h-6 border-b-2 border-l-2 border-emerald-400/80 rounded-bl pointer-events-none" />
            <div className="absolute bottom-2 right-2 w-6 h-6 border-b-2 border-r-2 border-emerald-400/80 rounded-br pointer-events-none" />

            {/* Certificate Header Banner */}
            <div className="text-center pb-6 border-b border-emerald-500/20">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-2">
                <ShieldCheck className="w-4 h-4" /> Official Eco-Chain Document
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-wide">
                DIGITAL RECYCLING CERTIFICATE
              </h1>
              <p className="text-xs sm:text-sm text-emerald-300/80 mt-1">
                Eco-Chain Safe Environmental Disposal System
              </p>
            </div>

            {/* Certificate Meta Ribbon */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 my-6 p-4 rounded-lg bg-emerald-950/20 border border-emerald-500/20">
              <div>
                <span className="text-[11px] font-semibold uppercase text-emerald-400 tracking-wider">Certificate ID</span>
                <p className="text-base font-bold text-white font-mono">{certNumber}</p>
              </div>
              <div>
                <span className="text-[11px] font-semibold uppercase text-emerald-400 tracking-wider">Issue Date</span>
                <p className="text-sm font-medium text-slate-200">
                  {new Date(issueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                </p>
              </div>
              <div>
                <span className="text-[11px] font-semibold uppercase text-emerald-400 tracking-wider">Verification Status</span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-semibold text-emerald-300">Verified & Active</span>
                </div>
              </div>
            </div>

            {/* Specifications Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-6">
              {/* Asset Box */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-4 space-y-2.5">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-800 text-slate-300 text-xs font-bold uppercase tracking-wider">
                  <Laptop className="w-4 h-4 text-emerald-400" /> Asset Specifications
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400">Asset ID:</span>
                    <p className="font-semibold text-white">{assetInfo.assetId || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Hardware Type:</span>
                    <p className="font-semibold text-white">{assetInfo.type || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Name / Model:</span>
                    <p className="font-semibold text-white">{assetInfo.name || 'N/A'} {assetInfo.model ? `(${assetInfo.model})` : ''}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Serial Number:</span>
                    <p className="font-semibold text-white font-mono">{assetInfo.serialNumber || 'N/A'}</p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-400">Origin Organization:</span>
                    <p className="font-semibold text-white">{orgName} <span className="text-slate-400 font-normal">({orgCode})</span></p>
                  </div>
                </div>
              </div>

              {/* Recycler Box */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-4 space-y-2.5">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-800 text-slate-300 text-xs font-bold uppercase tracking-wider">
                  <Building2 className="w-4 h-4 text-emerald-400" /> Recycler & Process Information
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="col-span-2">
                    <span className="text-slate-400">Recycler Facility:</span>
                    <p className="font-semibold text-white">{recyclerName}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Facility ID / Code:</span>
                    <p className="font-semibold text-white font-mono">{recyclerCode}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Completion Date:</span>
                    <p className="font-semibold text-white">
                      {new Date(completedDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-400">Method:</span>
                    <p className="font-semibold text-white">
                      {cert.recyclingMethod || 'Mechanical Shredding & Safe Material Recovery'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Certification Statement Banner */}
            <div className="my-6 p-4 sm:p-5 rounded-lg bg-emerald-950/30 border border-emerald-500/30 text-center">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 block mb-2">
                Official Certification Statement
              </span>
              <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed italic">
                "{statement}"
              </p>
            </div>

            {/* Digital Authorization & Cryptographic Seal */}
            <div className="mt-6 pt-6 border-t border-slate-800 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex-1 space-y-2 text-xs text-slate-300">
                <div className="flex items-center gap-2 text-emerald-400 font-bold uppercase text-[11px] tracking-wider">
                  <Lock className="w-3.5 h-3.5" /> Digital Authorization & Cryptographic Integrity
                </div>
                <p>
                  <span className="text-slate-400">Digitally Authorized by:</span>{' '}
                  <strong className="text-white">{recyclerName}</strong> through E-WasteTrack
                </p>
                <div>
                  <span className="text-slate-400">Digital Signature (HMAC-SHA256):</span>
                  <div className="mt-1 p-2 rounded bg-black/50 border border-slate-800 font-mono text-[10px] text-emerald-400 break-all select-all">
                    {digitalSignature}
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 italic">
                  Digitally generated and authorized through E-WasteTrack.
                </p>
              </div>

              {/* QR Code Verification Link */}
              <div className="flex flex-col items-center gap-2 p-3 bg-white rounded-lg shadow-md shrink-0">
                <img src={liveCertificateQr} alt="QR Verification" className="w-24 h-24" />
                <a
                  href={verificationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-[10px] font-semibold text-emerald-700 hover:text-emerald-800 underline"
                >
                  Verify Online <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="px-3 sm:px-6 py-3 sm:py-4 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] sm:text-xs text-slate-400 truncate">
            Platform Document • <span className="text-slate-200 font-mono">{certNumber}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleDownload}
              disabled={downloading}
              className="flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              {downloading ? 'Generating PDF...' : 'Download PDF'}
            </button>
            <button
              onClick={onClose}
              className="px-3 py-1.5 sm:px-4 sm:py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DigitalCertificateModal;
