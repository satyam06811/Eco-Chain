import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { assetService, maintenanceService, recyclingRequestService, handoverService, certificateService } from '../services/api.js';
import RetireAssetModal from './RetireAssetModal.jsx';
import ReportProblemModal from './ReportProblemModal.jsx';
import ApproveRetirementModal from './ApproveRetirementModal.jsx';
import SelectRecyclerModal from './SelectRecyclerModal.jsx';
import DigitalCertificateModal from './DigitalCertificateModal.jsx';
import AssetJourneyTracker from './AssetJourneyTracker.jsx';
import AssetAuditTimeline from './AssetAuditTimeline.jsx';
import StatusBadge from './StatusBadge.jsx';
import {
  X,
  Cpu,
  Calendar,
  Building,
  MapPin,
  Tag,
  Hash,
  Shield,
  Clock,
  User as UserIcon,
  FileText,
  QrCode,
  Download,
  Printer,
  ExternalLink,
  Archive,
  Truck,
  CheckCircle2,
  RefreshCw,
  FileCheck,
  Award,
  Wrench,
  AlertTriangle,
  Flame,
} from 'lucide-react';

const AssetDetailsModal = ({ assetId, isOpen, onClose, onRefresh }) => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ORGANIZATION_ADMIN';
  const isMaintenanceOrAdmin = user?.role === 'ORGANIZATION_ADMIN' || user?.role === 'MAINTENANCE_STAFF';

  const [loading, setLoading] = useState(true);
  const [assetData, setAssetData] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [error, setError] = useState('');

  // Sub-Modals state
  const [isRetireOpen, setIsRetireOpen] = useState(false);
  const [isCollectOpen, setIsCollectOpen] = useState(false);
  const [isHandoverOpen, setIsHandoverOpen] = useState(false);
  // Phase 2 sub-modals
  const [isReportProblemOpen, setIsReportProblemOpen] = useState(false);
  const [approveRetirementRequest, setApproveRetirementRequest] = useState(null);
  const [maintenanceRequest, setMaintenanceRequest] = useState(null);
  // Phase 3 sub-modals
  const [isSelectRecyclerOpen, setIsSelectRecyclerOpen] = useState(false);
  const [activeRecyclingRequest, setActiveRecyclingRequest] = useState(null);
  // Phase 4 tracking state
  const [collectorAssignment, setCollectorAssignment] = useState(null);
  // Phase 5 Certificate modal state
  const [isCertificateModalOpen, setIsCertificateModalOpen] = useState(false);
  const [certificateInfo, setCertificateInfo] = useState(null);

  useEffect(() => {
    if (assetId && isOpen) {
      fetchAssetData();
    } else {
      setAssetData(null);
      setAuditLogs([]);
      setError('');
      setMaintenanceRequest(null);
      setCertificateInfo(null);
    }
  }, [assetId, isOpen]);

  const fetchAssetData = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await assetService.getAssetById(assetId);
      setAssetData(response.asset);
      setAuditLogs(response.auditLogs || []);
      
      // Phase 2: load maintenance request if asset is in maintenance workflow
      const maintStates = ['MAINTENANCE_PENDING', 'UNDER_INSPECTION', 'REPAIR_IN_PROGRESS', 'REPAIRED', 'RECYCLE_RECOMMENDED', 'RETIREMENT_PENDING'];
      if (maintStates.includes(response.asset.status)) {
        const currentReqId = response.asset.maintenanceDetails?.currentRequest;
        if (currentReqId) {
          try {
            const mRes = await maintenanceService.getRequestById(
              typeof currentReqId === 'object' ? currentReqId._id : currentReqId
            );
            setMaintenanceRequest(mRes.request || null);
          } catch (e) {
            setMaintenanceRequest(null);
          }
        }
      }

      // Phase 3: load active recycling request if asset is RETIRED
      if (response.asset.status === 'RETIRED') {
        try {
          const rRes = await recyclingRequestService.getOrgRequests({ status: 'ALL' });
          const assetRequests = (rRes.requests || []).filter(
            (r) => r.asset?._id === response.asset._id || r.asset === response.asset._id
          );
          // Show the most recent active (PENDING/ACCEPTED) request if any
          const active = assetRequests.find((r) => r.status === 'PENDING' || r.status === 'ACCEPTED')
            || assetRequests[0] || null;
          setActiveRecyclingRequest(active);
        } catch (e) {
          setActiveRecyclingRequest(null);
        }
      } else {
        setActiveRecyclingRequest(null);
      }

      // Phase 4: load collector assignment for physical custody tracking
      try {
        const hRes = await handoverService.getAssignmentByAsset(response.asset._id);
        setCollectorAssignment(hRes.assignment || null);
      } catch (e) {
        setCollectorAssignment(null);
      }

      // Phase 5: load certificate if asset is CERTIFIED
      if (response.asset.status === 'CERTIFIED' || response.asset.certificateDetails) {
        try {
          const cRes = await certificateService.getCertificateByAsset(response.asset._id);
          setCertificateInfo(cRes?.certificate || cRes?.data?.certificate || null);
        } catch (e) {
          setCertificateInfo(null);
        }
      } else {
        setCertificateInfo(null);
      }
    } catch (err) {
      setError(err.message || 'Failed to load asset details');
    } finally {
      setLoading(false);
    }
  };

  const liveBaseUrl = typeof window !== 'undefined' && window.location?.origin
    ? window.location.origin
    : 'https://eco-chain-custody.vercel.app';
  const displayQrUrl = (assetData?.qrUrl || `${liveBaseUrl}/asset/${assetData?.assetId}`)
    .replace(/^http:\/\/(localhost|127\.0\.0\.1):5173/, liveBaseUrl);
  const liveAssetQrImage = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(displayQrUrl)}`;

  const handleDownloadQR = () => {
    if (!assetData) return;
    const link = document.createElement('a');
    link.href = liveAssetQrImage;
    link.download = `${assetData.assetId}_QR.png`;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintQR = () => {
    if (!assetData) return;
    const printWindow = window.open('', '_blank', 'width=600,height=700');
    if (!printWindow) return alert('Please allow popups to print asset QR tag');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Print Asset Tag - ${assetData.assetId}</title>
          <style>
            body { font-family: Arial, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; background: #f3f4f6; }
            .tag-card { border: 3px solid #10b981; border-radius: 16px; padding: 24px; background: #ffffff; width: 340px; text-align: center; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
            .tag-header { font-size: 14px; font-weight: bold; color: #10b981; text-transform: uppercase; margin-bottom: 8px; }
            .asset-id { font-size: 24px; font-weight: 900; color: #0b0f19; font-family: monospace; margin: 4px 0; }
            .asset-name { font-size: 16px; font-weight: bold; color: #1f2937; margin-bottom: 12px; }
            .qr-img { width: 180px; height: 180px; margin: 8px 0; border: 1px solid #e5e7eb; padding: 6px; border-radius: 8px; }
            .tag-details { font-size: 12px; color: #4b5563; text-align: left; margin-top: 12px; border-top: 1px solid #e5e7eb; padding-top: 8px; }
            .detail-row { display: flex; justify-content: space-between; margin-bottom: 4px; }
            @media print { body { background: #ffffff; } .tag-card { border-color: #000000; box-shadow: none; } }
          </style>
        </head>
        <body>
          <div class="tag-card">
            <div class="tag-header">♻️ E-Waste Custody Tag</div>
            <div class="asset-id">${assetData.assetId}</div>
            <div class="asset-name">${assetData.name}</div>
            <img class="qr-img" src="${liveAssetQrImage}" alt="QR Tag" />
            <div class="tag-details">
              <div class="detail-row"><span>Type:</span> <strong>${assetData.type}</strong></div>
              <div class="detail-row"><span>Dept:</span> <strong>${assetData.department}</strong></div>
              <div class="detail-row"><span>Location:</span> <strong>${assetData.location}</strong></div>
              <div class="detail-row"><span>Status:</span> <strong>${assetData.status}</strong></div>
            </div>
          </div>
          <script>
            window.onload = function() { window.print(); window.close(); };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleDownloadCertificate = () => {
    if (!assetData?.certificateDetails?.certificateUrl) return;
    const certUrl = assetData.certificateDetails.certificateUrl;
    const type = assetData.certificateDetails.certificateFileType || 'PDF';

    const link = document.createElement('a');
    link.href = certUrl;
    link.download = `${assetData.assetId}_Recycling_Certificate.${type.toLowerCase()}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const certInfo = assetData?.certificateDetails;
  const recyclingInfo = assetData?.recyclingDetails;

  const handleDownloadProof = () => {
    if (!assetData?.handoverDetails?.proofFile) return;
    const proof = assetData.handoverDetails.proofFile;
    const type = assetData.handoverDetails.proofFileType || 'PNG';

    const link = document.createElement('a');
    link.href = proof;
    link.download = `${assetData.assetId}_Handover_Proof.${type.toLowerCase()}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleActionSuccess = (msg) => {
    fetchAssetData();
    if (onRefresh) onRefresh();
  };

  if (!isOpen) return null;

  const handoverInfo = assetData?.handoverDetails;

  return (
    <>
      <div className="modal-backdrop">
        <div className="modal-card details-card">
          {/* Header */}
          <div className="modal-header">
            <div className="flex items-center gap-2">
              <Cpu className="w-5 h-5 text-emerald-400" />
              <h2 className="modal-title">
                Asset Details: {assetData?.assetId || 'Loading...'}
              </h2>
            </div>
            <button onClick={onClose} className="modal-close-btn">
              <X className="w-5 h-5" />
            </button>
          </div>

          {loading ? (
            <div className="loading-container p-8">
              <div className="spinner"></div>
              <p>Retrieving asset record & audit ledger...</p>
            </div>
          ) : error ? (
            <div className="alert-error my-4">
              <span>{error}</span>
            </div>
          ) : assetData ? (
            <div className="details-body">
              {/* Title & Status Banner */}
              <div className="asset-hero-box">
                <div className="asset-hero-left">
                  <span className="asset-type-badge">{assetData.type}</span>
                  <h1 className="asset-title">{assetData.name}</h1>
                  <p className="asset-subtitle">
                    {assetData.brand} {assetData.model} (S/N: <code>{assetData.serialNumber}</code>)
                  </p>
                </div>
                <div className="asset-hero-right">
                  <StatusBadge status={assetData.status} />
                  <span className={`condition-pill condition-${assetData.condition?.toLowerCase()}`}>
                    {assetData.condition}
                  </span>
                </div>
              </div>

              {/* Phase 2 Visual Asset Journey Tracker */}
              <AssetJourneyTracker currentStatus={assetData.status} />

              {/* Phase 2: Maintenance Details Block */}
              {['MAINTENANCE_PENDING', 'UNDER_INSPECTION', 'REPAIR_IN_PROGRESS', 'REPAIRED', 'RECYCLE_RECOMMENDED', 'RETIREMENT_PENDING'].includes(assetData.status) && (
                <div
                  className="workflow-info-card"
                  style={{
                    background: assetData.status === 'RECYCLE_RECOMMENDED' || assetData.status === 'RETIREMENT_PENDING'
                      ? 'rgba(239,68,68,0.08)'
                      : 'rgba(99,102,241,0.08)',
                    borderColor: assetData.status === 'RECYCLE_RECOMMENDED' || assetData.status === 'RETIREMENT_PENDING'
                      ? 'rgba(239,68,68,0.3)'
                      : 'rgba(99,102,241,0.3)',
                  }}
                >
                  <div className="card-header">
                    <Wrench className="w-4 h-4 text-indigo-400" />
                    <h3 style={{ color: '#a5b4fc' }}>Active Maintenance Request</h3>
                    {maintenanceRequest && (
                      <span
                        style={{
                          marginLeft: 'auto',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          color: 'var(--primary)',
                        }}
                      >
                        {maintenanceRequest.requestId}
                      </span>
                    )}
                  </div>
                  <div className="workflow-grid">
                    {assetData.maintenanceDetails?.problemDescription && (
                      <div className="wf-item full-width">
                        <span className="wf-label">Reported Problem:</span>
                        <span className="wf-val" style={{ color: '#fbbf24' }}>
                          {assetData.maintenanceDetails.problemDescription}
                        </span>
                      </div>
                    )}
                    {assetData.maintenanceDetails?.problemReportedAt && (
                      <div className="wf-item">
                        <span className="wf-label">Reported At:</span>
                        <span className="wf-val">
                          {new Date(assetData.maintenanceDetails.problemReportedAt).toLocaleString()}
                        </span>
                      </div>
                    )}
                    {maintenanceRequest?.priority && (
                      <div className="wf-item">
                        <span className="wf-label">Priority:</span>
                        <span className="wf-val" style={{ fontWeight: 700, color:
                          maintenanceRequest.priority === 'CRITICAL' ? '#ef4444' :
                          maintenanceRequest.priority === 'HIGH' ? '#f97316' :
                          maintenanceRequest.priority === 'MEDIUM' ? '#fbbf24' : '#94a3b8'
                        }}>
                          {maintenanceRequest.priority}
                        </span>
                      </div>
                    )}
                    {maintenanceRequest?.diagnosisRemarks && (
                      <div className="wf-item full-width">
                        <span className="wf-label">Diagnosis:</span>
                        <span className="wf-val">{maintenanceRequest.diagnosisRemarks}</span>
                      </div>
                    )}
                    {maintenanceRequest?.decision && (
                      <div className="wf-item">
                        <span className="wf-label">Decision:</span>
                        <span className="wf-val" style={{ fontWeight: 700, color: maintenanceRequest.decision === 'REPAIR' ? '#93c5fd' : '#fca5a5' }}>
                          {maintenanceRequest.decision}
                        </span>
                      </div>
                    )}
                    {maintenanceRequest?.recycleRemarks && (
                      <div className="wf-item full-width">
                        <span className="wf-label">Recycle Justification:</span>
                        <span className="wf-val" style={{ color: '#fca5a5' }}>
                          {maintenanceRequest.recycleRemarks}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Phase 4: HANDOVER / DELIVERY BLOCK */}
              {(assetData.status === 'HANDED_OVER' || assetData.status === 'RECEIVED' || assetData.status === 'RECYCLED' || assetData.status === 'CERTIFIED' || handoverInfo?.handoverDate) && (
                <div className="workflow-info-card" style={{ background: 'rgba(168, 85, 247, 0.08)', borderColor: 'rgba(168, 85, 247, 0.3)' }}>
                  <div className="card-header">
                    <Truck className="w-4 h-4 text-purple-400" />
                    <h3 className="text-purple-300">Logistics & Delivery Information</h3>
                  </div>
                  <div className="workflow-grid">
                    <div className="wf-item">
                      <span className="wf-label">Delivery Date:</span>
                      <span className="wf-val">
                        {handoverInfo?.handoverDate ? new Date(handoverInfo.handoverDate).toLocaleString() : 'N/A'}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Delivered To:</span>
                      <span className="wf-val font-semibold text-purple-300">
                        {assetData.handoverDetails?.recycler?.companyName ? (
                          <>
                            {assetData.handoverDetails.recycler.companyName}
                            {assetData.handoverDetails.recycler.recyclerId && (
                              <span
                                style={{
                                  marginLeft: '0.35rem',
                                  fontSize: '0.72rem',
                                  fontFamily: 'monospace',
                                  fontWeight: 700,
                                  background: 'rgba(168, 85, 247, 0.2)',
                                  color: '#d8b4fe',
                                  padding: '0.1rem 0.35rem',
                                  borderRadius: '4px',
                                  border: '1px solid rgba(168, 85, 247, 0.4)',
                                }}
                              >
                                {assetData.handoverDetails.recycler.recyclerId}
                              </span>
                            )}
                          </>
                        ) : (
                          handoverInfo?.receivedByName || 'Recycler Facility'
                        )}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Delivery Proof:</span>
                      {handoverInfo?.proofFile ? (
                        <button
                          onClick={handleDownloadProof}
                          className="btn-qr-action download text-xs py-1 px-3 mt-1"
                          style={{ background: 'linear-gradient(135deg, #a855f7 0%, #7e22ce 100%)', color: '#ffffff' }}
                        >
                          <Download className="w-3.5 h-3.5 mr-1 inline" /> Download Proof ({handoverInfo.proofFileType || 'PNG'})
                        </button>
                      ) : (
                        <span className="text-xs text-gray-400">No document attached</span>
                      )}
                    </div>
                    {handoverInfo?.remarks && (
                      <div className="wf-item full-width">
                        <span className="wf-label">Delivery Remarks:</span>
                        <span className="wf-val">{handoverInfo.remarks}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* OFFICIAL RECYCLING CERTIFICATE BLOCK (Phase 10 Part B) */}
              {(assetData.status === 'CERTIFIED' || certInfo?.certificateNumber) && (
                <div className="workflow-info-card" style={{ background: 'rgba(16, 185, 129, 0.12)', borderColor: 'rgba(16, 185, 129, 0.4)', boxShadow: '0 0 20px rgba(16, 185, 129, 0.15)' }}>
                  <div className="card-header justify-between">
                    <div className="flex items-center gap-2">
                      <Award className="w-5 h-5 text-emerald-400" />
                      <h3 className="text-emerald-300 font-bold">Official CPCB Destruction & Recycling Certificate</h3>
                    </div>
                    <span className="bg-emerald-500/20 text-emerald-300 text-xs px-2.5 py-1 rounded-full font-extrabold border border-emerald-400/40">
                      ✓ Certificate Available
                    </span>
                  </div>
                  <div className="workflow-grid">
                    <div className="wf-item">
                      <span className="wf-label">Certificate Number:</span>
                      <span className="wf-val font-mono text-emerald-300 font-bold">
                        {certInfo?.certificateNumber}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Certificate Date:</span>
                      <span className="wf-val">
                        {certInfo?.certificateDate ? new Date(certInfo.certificateDate).toLocaleDateString() : 'N/A'}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Issuing Recycler:</span>
                      <span className="wf-val font-semibold text-white">
                        {assetData.handoverDetails?.recycler?.companyName || 'Authorized Recycler'}
                        {assetData.handoverDetails?.recycler?.recyclerId && (
                          <span
                            style={{
                              marginLeft: '0.35rem',
                              fontSize: '0.72rem',
                              fontFamily: 'monospace',
                              fontWeight: 700,
                              background: 'rgba(16, 185, 129, 0.2)',
                              color: '#34d399',
                              padding: '0.1rem 0.35rem',
                              borderRadius: '4px',
                              border: '1px solid rgba(16, 185, 129, 0.4)',
                            }}
                          >
                            {assetData.handoverDetails.recycler.recyclerId}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Recycling Certificate Document:</span>
                      {certInfo?.certificateUrl ? (
                        <button
                          onClick={handleDownloadCertificate}
                          className="btn-qr-action download text-xs py-1 px-3 mt-1"
                          style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: '#ffffff' }}
                        >
                          <Download className="w-3.5 h-3.5 mr-1 inline" /> Download Certificate ({certInfo.certificateFileType || 'PDF'})
                        </button>
                      ) : (
                        <span className="text-xs text-gray-400">No document attached</span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* RECYCLING IN PROGRESS BLOCK */}
              {assetData.status === 'RECYCLING_IN_PROGRESS' && (
                <div className="workflow-info-card" style={{ background: 'rgba(249, 115, 22, 0.08)', borderColor: 'rgba(249, 115, 22, 0.3)' }}>
                  <div className="card-header">
                    <RefreshCw className="w-4 h-4 text-orange-400" />
                    <h3 className="text-orange-300">Recycling In Progress</h3>
                  </div>
                  <div className="workflow-grid">
                    <div className="wf-item full-width">
                      <span className="wf-val text-gray-300">This asset has been physically received and is currently undergoing the recycling process.</span>
                    </div>
                  </div>
                </div>
              )}

              {/* RECYCLING PROCESS COMPLETION BLOCK (Phase 10 Part A) */}
              {(assetData.status === 'RECYCLED' || assetData.status === 'CERTIFIED' || recyclingInfo?.recycledAt) && (
                <div className="workflow-info-card" style={{ background: 'rgba(245, 158, 11, 0.08)', borderColor: 'rgba(245, 158, 11, 0.3)' }}>
                  <div className="card-header">
                    <Flame className="w-4 h-4 text-amber-400" />
                    <h3 className="text-amber-300">Recycling Completion Information</h3>
                  </div>
                  <div className="workflow-grid">
                    <div className="wf-item">
                      <span className="wf-label">Recycling Date:</span>
                      <span className="wf-val">
                        {recyclingInfo?.recycledAt ? new Date(recyclingInfo.recycledAt).toLocaleDateString() : 'N/A'}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Recycling Method:</span>
                      <span className="wf-val font-semibold text-amber-300">
                        {recyclingInfo?.recyclingMethod || 'Hydrometallurgical Smelting'}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Material Category:</span>
                      <span className="wf-val">{recyclingInfo?.materialCategory || 'Precious Metals & PCBs'}</span>
                    </div>
                    {recyclingInfo?.outcome && (
                      <div className="wf-item full-width">
                        <span className="wf-label">Recycling Outcome/Yield:</span>
                        <span className="wf-val text-emerald-300 font-semibold">{recyclingInfo.outcome}</span>
                      </div>
                    )}
                    {recyclingInfo?.remarks && (
                      <div className="wf-item full-width">
                        <span className="wf-label">Execution Remarks:</span>
                        <span className="wf-val">{recyclingInfo.remarks}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* QR Code Section Card */}
              <div className="qr-preview-card">
                <div className="qr-preview-left">
                  <img
                    src={liveAssetQrImage}
                    alt={`QR Code for ${assetData.assetId}`}
                    className="qr-image"
                  />
                </div>

                <div className="qr-preview-right">
                  <div className="qr-info-header">
                    <QrCode className="w-5 h-5 text-emerald-400" />
                    <h3>Official Asset QR Tag</h3>
                  </div>
                  <p className="qr-info-desc">
                    Scannable reference code linking directly to the public custody verification URL:
                  </p>
                  <a
                    href={displayQrUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="qr-url-link"
                  >
                    {displayQrUrl} <ExternalLink className="w-3.5 h-3.5 inline ml-1" />
                  </a>

                  <div className="qr-buttons-group">
                    <button onClick={handleDownloadQR} className="btn-qr-action download">
                      <Download className="w-4 h-4 mr-1.5 inline" /> Download PNG
                    </button>
                    <button onClick={handlePrintQR} className="btn-qr-action print">
                      <Printer className="w-4 h-4 mr-1.5 inline" /> Print Asset Tag
                    </button>
                  </div>
                </div>
              </div>

              {/* PHASE 5: DIGITAL RECYCLING CERTIFICATE BLOCK */}
              {(assetData.status === 'CERTIFIED' || assetData.certificateDetails || certificateInfo) && (
                <div
                  className="workflow-info-card"
                  style={{
                    background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12) 0%, rgba(6, 78, 59, 0.22) 100%)',
                    borderColor: '#10b981',
                    boxShadow: '0 4px 20px rgba(16, 185, 129, 0.15)',
                    padding: '1.25rem',
                  }}
                >
                  <div className="card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Award className="w-5 h-5 text-emerald-400" />
                      <h3 className="text-emerald-300 font-extrabold text-sm">
                        Official Digital Recycling Certificate (Phase 5)
                      </h3>
                    </div>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        padding: '0.2rem 0.6rem',
                        borderRadius: '9999px',
                        background: '#10b981',
                        color: '#ffffff',
                        letterSpacing: '0.05em',
                        textTransform: 'uppercase',
                      }}
                    >
                      Verified &amp; Certified
                    </span>
                  </div>
                  <div className="workflow-grid" style={{ gap: '0.75rem' }}>
                    <div className="wf-item">
                      <span className="wf-label">Certificate ID:</span>
                      <span className="wf-val font-mono font-bold text-white text-sm">
                        {assetData.certificateDetails?.certificateNumber || certificateInfo?.certificateNumber || 'CERT-ACTIVE'}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Certification Date:</span>
                      <span className="wf-val font-semibold text-emerald-200">
                        {assetData.certificateDetails?.certificateDate || assetData.certificateDetails?.issuedAt
                          ? new Date(assetData.certificateDetails.certificateDate || assetData.certificateDetails.issuedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                          : 'N/A'}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Authorized Recycler:</span>
                      <span className="wf-val font-semibold text-white">
                        {assetData.certificateDetails?.authorizedBy || certificateInfo?.recycler?.companyName || 'Verified Recycler'}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Signing Integrity:</span>
                      <span className="wf-val font-mono text-[11px] text-emerald-400">
                        HMAC-SHA256 Cryptographic Hash
                      </span>
                    </div>
                    <div className="wf-item full-width" style={{ marginTop: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <button
                          onClick={() => setIsCertificateModalOpen(true)}
                          className="btn-qr-action"
                          style={{
                            background: '#10b981',
                            color: '#ffffff',
                            fontWeight: 700,
                            padding: '0.45rem 0.9rem',
                            fontSize: '0.75rem',
                            borderRadius: '8px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            cursor: 'pointer',
                          }}
                        >
                          <Award className="w-4 h-4" /> View Digital Certificate
                        </button>
                        <button
                          onClick={async () => {
                            const num = assetData.certificateDetails?.certificateNumber || certificateInfo?.certificateNumber || assetData.assetId;
                            await certificateService.downloadCertificatePDF(num);
                          }}
                          className="btn-qr-action"
                          style={{
                            background: 'rgba(16, 185, 129, 0.2)',
                            color: '#34d399',
                            border: '1px solid #10b981',
                            fontWeight: 700,
                            padding: '0.45rem 0.9rem',
                            fontSize: '0.75rem',
                            borderRadius: '8px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            cursor: 'pointer',
                          }}
                        >
                          <Download className="w-4 h-4" /> Download Official PDF
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* RECYCLING REQUEST STATUS BLOCK (Phase 3) */}
              {activeRecyclingRequest && (
                <div
                  className="workflow-info-card"
                  style={{
                    background:
                      activeRecyclingRequest.status === 'ACCEPTED'
                        ? 'rgba(16, 185, 129, 0.08)'
                        : activeRecyclingRequest.status === 'REJECTED'
                        ? 'rgba(239, 68, 68, 0.08)'
                        : 'rgba(245, 158, 11, 0.08)',
                    borderColor:
                      activeRecyclingRequest.status === 'ACCEPTED'
                        ? 'rgba(16, 185, 129, 0.3)'
                        : activeRecyclingRequest.status === 'REJECTED'
                        ? 'rgba(239, 68, 68, 0.3)'
                        : 'rgba(245, 158, 11, 0.3)',
                  }}
                >
                  <div className="card-header">
                    <Building className="w-4 h-4 text-emerald-400" />
                    <h3
                      style={{
                        color:
                          activeRecyclingRequest.status === 'ACCEPTED'
                            ? '#34d399'
                            : activeRecyclingRequest.status === 'REJECTED'
                            ? '#f87171'
                            : '#fbbf24',
                      }}
                    >
                      Recycling Request: {activeRecyclingRequest.status}
                    </h3>
                  </div>
                  <div className="workflow-grid">
                    <div className="wf-item">
                      <span className="wf-label">Request ID:</span>
                      <span className="wf-val font-mono font-bold text-white">{activeRecyclingRequest.requestId}</span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Selected Recycler:</span>
                      <span className="wf-val font-semibold text-emerald-300">
                        {activeRecyclingRequest.recycler?.companyName || 'Verified Recycler'}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Request Date:</span>
                      <span className="wf-val">
                        {activeRecyclingRequest.createdAt ? new Date(activeRecyclingRequest.createdAt).toLocaleDateString() : 'N/A'}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Current State:</span>
                      <span className="wf-val">
                        <StatusBadge status={activeRecyclingRequest.status} size="small" />
                      </span>
                    </div>
                    {activeRecyclingRequest.rejectionReason && (
                      <div className="wf-item full-width" style={{ color: '#f87171' }}>
                        <span className="wf-label">Rejection Reason:</span>
                        <span className="wf-val">{activeRecyclingRequest.rejectionReason}</span>
                      </div>
                    )}
                    {activeRecyclingRequest.notes && (
                      <div className="wf-item full-width">
                        <span className="wf-label">Organization Notes:</span>
                        <span className="wf-val">{activeRecyclingRequest.notes}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* PHASE 4: PHYSICAL CUSTODY & LOGISTICS TRACKING BLOCK */}
              {collectorAssignment && (
                <div
                  className="workflow-info-card"
                  style={{
                    background: 'rgba(99, 102, 241, 0.08)',
                    borderColor: 'rgba(99, 102, 241, 0.35)',
                  }}
                >
                  <div className="card-header">
                    <Truck className="w-4 h-4 text-indigo-400" />
                    <h3 className="text-indigo-300">
                      Physical Custody &amp; Logistics Tracking (Phase 4)
                    </h3>
                  </div>
                  <div className="workflow-grid">
                    <div className="wf-item">
                      <span className="wf-label">Assignment ID:</span>
                      <span className="wf-val font-mono font-bold text-indigo-300">{collectorAssignment.assignmentId}</span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Recycler Facility:</span>
                      <span className="wf-val font-semibold text-white">
                        {collectorAssignment.recyclerCompany?.companyName || 'Verified Facility'}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Assigned Recycler Staff:</span>
                      <span className="wf-val font-semibold text-emerald-400">
                        {collectorAssignment.collector?.name || 'Staff Member'}
                      </span>
                      {collectorAssignment.collector?.phone && (
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          📞 {collectorAssignment.collector.phone}
                        </div>
                      )}
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Logistics Status:</span>
                      <span className="wf-val">
                        <StatusBadge status={collectorAssignment.status} size="small" />
                      </span>
                    </div>
                    {collectorAssignment.scheduledPickupAt && (
                      <div className="wf-item">
                        <span className="wf-label">Scheduled Pickup:</span>
                        <span className="wf-val">
                          {new Date(collectorAssignment.scheduledPickupAt).toLocaleString()}
                        </span>
                      </div>
                    )}
                    {collectorAssignment.pickupLocation && (
                      <div className="wf-item">
                        <span className="wf-label">Pickup Location:</span>
                        <span className="wf-val">
                          📍 {collectorAssignment.pickupLocation}
                        </span>
                      </div>
                    )}
                    {collectorAssignment.pickupStartedAt && (
                      <div className="wf-item">
                        <span className="wf-label">Pickup Started:</span>
                        <span className="wf-val">
                          {new Date(collectorAssignment.pickupStartedAt).toLocaleString()}
                        </span>
                      </div>
                    )}
                    {collectorAssignment.collectedAt && (
                      <div className="wf-item">
                        <span className="wf-label">Collected At:</span>
                        <span className="wf-val font-semibold text-sky-300">
                          {new Date(collectorAssignment.collectedAt).toLocaleString()}
                        </span>
                      </div>
                    )}
                    {collectorAssignment.transitStartedAt && (
                      <div className="wf-item">
                        <span className="wf-label">Transit Started:</span>
                        <span className="wf-val font-semibold text-purple-300">
                          {new Date(collectorAssignment.transitStartedAt).toLocaleString()}
                        </span>
                      </div>
                    )}
                    {collectorAssignment.deliveredAt && (
                      <div className="wf-item">
                        <span className="wf-label">Delivered to Facility:</span>
                        <span className="wf-val font-semibold text-emerald-300">
                          {new Date(collectorAssignment.deliveredAt).toLocaleString()}
                        </span>
                      </div>
                    )}
                    {collectorAssignment.collectorNotes && (
                      <div className="wf-item full-width">
                        <span className="wf-label">Staff / Custody Notes:</span>
                        <span className="wf-val">{collectorAssignment.collectorNotes}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* RECYCLER RECEIPT CONFIRMATION BLOCK (Phase 9) */}
              {(assetData.status === 'RECEIVED' || assetData.receiptDetails?.receivedAt) && (
                <div className="workflow-info-card" style={{ background: 'rgba(16, 185, 129, 0.08)', borderColor: 'rgba(16, 185, 129, 0.3)' }}>
                  <div className="card-header">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <h3 className="text-emerald-300">Recycler Physical Receipt Confirmed (Phase 9)</h3>
                  </div>
                  <div className="workflow-grid">
                    <div className="wf-item">
                      <span className="wf-label">Receipt Confirmed Date:</span>
                      <span className="wf-val">
                        {assetData.receiptDetails?.receivedAt
                          ? new Date(assetData.receiptDetails.receivedAt).toLocaleDateString()
                          : 'N/A'}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Confirmed By Recycler Agent:</span>
                      <span className="wf-val font-semibold text-emerald-300">
                        {assetData.receiptDetails?.receivedBy?.name || 'Authorized Recycler User'}
                      </span>
                    </div>
                    {assetData.receiptDetails?.remarks && (
                      <div className="wf-item full-width">
                        <span className="wf-label">Recycler Remarks:</span>
                        <span className="wf-val">{assetData.receiptDetails.remarks}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* HANDOVER INFORMATION BLOCK (Phase 8) */}
              {(assetData.status === 'HANDED_OVER' || handoverInfo?.handoverDate) && (
                <div className="workflow-info-card" style={{ background: 'rgba(168, 85, 247, 0.08)', borderColor: 'rgba(168, 85, 247, 0.3)' }}>
                  <div className="card-header">
                    <RefreshCw className="w-4 h-4 text-purple-400" />
                    <h3 className="text-purple-300">Recycler Custody Handover & Proof (Phase 8)</h3>
                  </div>
                  <div className="workflow-grid">
                    <div className="wf-item">
                      <span className="wf-label">Handover Date:</span>
                      <span className="wf-val">
                        {handoverInfo?.handoverDate
                          ? new Date(handoverInfo.handoverDate).toLocaleDateString()
                          : 'N/A'}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">VERIFIED Recycler Facility:</span>
                      <span className="wf-val font-semibold text-purple-300">
                        {handoverInfo?.recycler?.companyName || 'Verified E-Waste Recycler'}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">CPCB License:</span>
                      <span className="wf-val font-mono text-xs text-gray-300">
                        {handoverInfo?.recycler?.licenseNumber || 'CPCB-LIC-001'}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Handed Over By:</span>
                      <span className="wf-val">
                        {handoverInfo?.handedOverBy?.name || 'Administrator'}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Recipient Representative:</span>
                      <span className="wf-val font-semibold text-white">
                        {handoverInfo?.receivedByName || 'Recycler Representative'}
                      </span>
                    </div>

                    {/* Proof Download Button */}
                    <div className="wf-item">
                      <span className="wf-label">Attached Handover Proof:</span>
                      {handoverInfo?.proofFile ? (
                        <button
                          onClick={handleDownloadProof}
                          className="btn-qr-action download text-xs py-1 px-2 mt-1"
                          style={{ background: '#a855f7', color: '#ffffff' }}
                        >
                          <Download className="w-3.5 h-3.5 mr-1 inline" /> Download Proof ({handoverInfo.proofFileType || 'PNG'})
                        </button>
                      ) : (
                        <span className="text-xs text-gray-400">No proof file</span>
                      )}
                    </div>

                    {handoverInfo?.remarks && (
                      <div className="wf-item full-width">
                        <span className="wf-label">Manifest Remarks:</span>
                        <span className="wf-val">{handoverInfo.remarks}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* RETIREMENT INFORMATION BLOCK */}
              {(assetData.status === 'RETIRED' || assetData.status === 'COLLECTED' || assetData.status === 'HANDED_OVER' || assetData.retirementDetails?.retiredAt) && (
                <div className="workflow-info-card retired-card">
                  <div className="card-header">
                    <Archive className="w-4 h-4 text-amber-400" />
                    <h3>Retirement Information (Part A)</h3>
                  </div>
                  <div className="workflow-grid">
                    <div className="wf-item">
                      <span className="wf-label">Retirement Date:</span>
                      <span className="wf-val">
                        {assetData.retirementDetails?.retiredAt
                          ? new Date(assetData.retirementDetails.retiredAt).toLocaleDateString()
                          : 'N/A'}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Reason:</span>
                      <span className="wf-val font-semibold text-amber-300">
                        {assetData.retirementDetails?.reason || 'End of Life'}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Retired By:</span>
                      <span className="wf-val">
                        {assetData.retirementDetails?.retiredBy?.name || 'Administrator'}
                      </span>
                    </div>
                    {assetData.retirementDetails?.remarks && (
                      <div className="wf-item full-width">
                        <span className="wf-label">Remarks:</span>
                        <span className="wf-val">{assetData.retirementDetails.remarks}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* COLLECTION INFORMATION BLOCK */}
              {(assetData.status === 'COLLECTED' || assetData.status === 'HANDED_OVER' || assetData.collectionDetails?.collectedAt) && (
                <div className="workflow-info-card collected-card">
                  <div className="card-header">
                    <Truck className="w-4 h-4 text-cyan-400" />
                    <h3>Collection & Storage Information (Part B)</h3>
                  </div>
                  <div className="workflow-grid">
                    <div className="wf-item">
                      <span className="wf-label">Collection ID:</span>
                      <span className="wf-val font-mono text-cyan-300">
                        {assetData.collectionDetails?.collectionId || 'COL-2026-0001'}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Collection Date:</span>
                      <span className="wf-val">
                        {assetData.collectionDetails?.collectedAt
                          ? new Date(assetData.collectionDetails.collectedAt).toLocaleDateString()
                          : 'N/A'}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Depot Storage Location:</span>
                      <span className="wf-val font-semibold text-white">
                        {assetData.collectionDetails?.storageLocation || assetData.location}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Condition at Collection:</span>
                      <span className="wf-val">
                        {assetData.collectionDetails?.conditionAtCollection || assetData.condition}
                      </span>
                    </div>
                    <div className="wf-item">
                      <span className="wf-label">Collected By:</span>
                      <span className="wf-val">
                        {assetData.collectionDetails?.collectedBy?.name || 'Logistics / Maintenance'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Spec Details Grid */}
              <div className="spec-details-grid">
                <div className="spec-item">
                  <span className="spec-label">
                    <Hash className="w-3.5 h-3.5" /> Unique Asset ID
                  </span>
                  <span className="spec-val font-mono">{assetData.assetId}</span>
                </div>

                <div className="spec-item">
                  <span className="spec-label">
                    <Building className="w-3.5 h-3.5" /> Department
                  </span>
                  <span className="spec-val">{assetData.department}</span>
                </div>

                <div className="spec-item">
                  <span className="spec-label">
                    <MapPin className="w-3.5 h-3.5" /> Location / Room
                  </span>
                  <span className="spec-val">{assetData.location}</span>
                </div>

                <div className="spec-item">
                  <span className="spec-label">
                    <Calendar className="w-3.5 h-3.5" /> Purchase Date
                  </span>
                  <span className="spec-val">
                    {new Date(assetData.purchaseDate).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>

                <div className="spec-item">
                  <span className="spec-label">
                    <UserIcon className="w-3.5 h-3.5" /> Registered By
                  </span>
                  <span className="spec-val">
                    {assetData.createdBy?.name || 'System Administrator'}
                  </span>
                </div>

                <div className="spec-item">
                  <span className="spec-label">
                    <Clock className="w-3.5 h-3.5" /> Registration Date
                  </span>
                  <span className="spec-val">
                    {new Date(assetData.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Phase 11 Interactive Chain-of-Custody Audit Ledger Timeline */}
              <AssetAuditTimeline assetId={assetData._id} />

              {/* Modal Footer with Workflow Action Triggers */}
              <div className="modal-actions-footer justify-between">
                {/* Workflow Status Actions */}
                <div className="status-workflow-actions">
                  {/* Phase 2: Report Problem (ACTIVE → MAINTENANCE_PENDING) */}
                  {assetData.status === 'ACTIVE' && isAdmin && (
                    <button
                      onClick={() => setIsReportProblemOpen(true)}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                        background: 'rgba(245,158,11,0.15)',
                        border: '1px solid rgba(245,158,11,0.3)',
                        color: '#fbbf24', borderRadius: '10px',
                        padding: '0.5rem 1.1rem', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer',
                      }}
                    >
                      <AlertTriangle className="w-4 h-4" /> Report Problem
                    </button>
                  )}

                  {/* Phase 2: Approve Retirement (RECYCLE_RECOMMENDED → RETIRED) */}
                  {assetData.status === 'RECYCLE_RECOMMENDED' && isAdmin && (
                    <button
                      onClick={() => setApproveRetirementRequest(maintenanceRequest)}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                        background: 'rgba(217,119,6,0.15)',
                        border: '1px solid rgba(217,119,6,0.35)',
                        color: '#fbbf24', borderRadius: '10px',
                        padding: '0.5rem 1.1rem', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer',
                      }}
                    >
                      <Archive className="w-4 h-4" /> Review & Approve Retirement
                    </button>
                  )}

                  {assetData.status === 'RETIRED' && isAdmin && (
                    <button
                      onClick={() => setIsSelectRecyclerOpen(true)}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                        background: 'rgba(16,185,129,0.15)',
                        border: '1px solid rgba(16,185,129,0.35)',
                        color: '#34d399', borderRadius: '10px',
                        padding: '0.5rem 1.1rem', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer',
                      }}
                    >
                      <Building style={{ width: '1rem', height: '1rem' }} />
                      {activeRecyclingRequest?.status === 'REJECTED'
                        ? 'Select Another Recycler'
                        : activeRecyclingRequest?.status === 'PENDING'
                        ? 'Select / Change Recycler'
                        : 'Select Verified Recycler'}
                    </button>
                  )}

                  {assetData.status === 'HANDED_OVER' && (
                    <span className="handed-over-badge">
                      <CheckCircle2 className="w-4 h-4 text-purple-400 inline mr-1" />
                      Handed Over to Verified Recycler
                    </span>
                  )}
                </div>

                <button type="button" className="btn-cancel-modal" onClick={onClose}>
                  Close Details
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Phase 1 Sub-Modals */}
      <RetireAssetModal
        isOpen={isRetireOpen}
        onClose={() => setIsRetireOpen(false)}
        onSuccess={handleActionSuccess}
        asset={assetData}
      />

      {/* Phase 2 Sub-Modals */}
      <ReportProblemModal
        isOpen={isReportProblemOpen}
        onClose={() => setIsReportProblemOpen(false)}
        onSuccess={handleActionSuccess}
        asset={assetData}
      />

      <ApproveRetirementModal
        isOpen={!!approveRetirementRequest}
        onClose={() => setApproveRetirementRequest(null)}
        onSuccess={handleActionSuccess}
        request={approveRetirementRequest}
      />

      {/* Phase 3: Select Recycler */}
      <SelectRecyclerModal
        isOpen={isSelectRecyclerOpen}
        onClose={() => setIsSelectRecyclerOpen(false)}
        onSuccess={(msg) => { fetchAssetData(); if (onRefresh) onRefresh(); }}
        asset={assetData}
      />

      {/* Phase 5: View Digital Certificate Modal */}
      <DigitalCertificateModal
        isOpen={isCertificateModalOpen}
        onClose={() => setIsCertificateModalOpen(false)}
        certificate={certificateInfo}
        asset={assetData}
      />
    </>
  );
};

export default AssetDetailsModal;
