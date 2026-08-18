import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Certificate from '../models/Certificate.js';
import Asset from '../models/Asset.js';
import { verifyCertificateSignature } from '../utils/signatureUtils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Check if the authenticated user has permission to access the certificate.
 */
const checkCertificateAccess = (cert, user) => {
  if (user.role === 'CONTROLLER') return true;

  if (user.role === 'ORGANIZATION_ADMIN' && user.organization) {
    const certOrgId = cert.organization?._id || cert.organization;
    return String(certOrgId) === String(user.organization);
  }

  if (user.role === 'RECYCLER_ADMIN' && user.recyclerCompany) {
    const certRecyclerId = cert.recycler?._id || cert.recyclerCompany?._id || cert.recycler || cert.recyclerCompany;
    return String(certRecyclerId) === String(user.recyclerCompany);
  }

  return false;
};

/**
 * @desc    Get certificate by ID or Certificate Number
 * @route   GET /api/certificates/:id
 * @access  ORGANIZATION_ADMIN (own org) | RECYCLER_ADMIN (own company) | CONTROLLER
 */
export const getCertificateById = async (req, res) => {
  try {
    const { id } = req.params;
    const isObjectId = mongoose.Types.ObjectId.isValid(id);
    const query = isObjectId
      ? { $or: [{ _id: id }, { certificateNumber: id.trim().toUpperCase() }] }
      : { certificateNumber: id.trim().toUpperCase() };

    const certificate = await Certificate.findOne(query)
      .populate('asset')
      .populate('organization')
      .populate('recycler')
      .populate('issuedBy', 'name email');

    if (!certificate) {
      return res.status(404).json({ success: false, message: 'Certificate not found.' });
    }

    if (!checkCertificateAccess(certificate, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to view this certificate.',
      });
    }

    return res.status(200).json({
      success: true,
      certificate,
    });
  } catch (error) {
    console.error('[getCertificateById Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

/**
 * @desc    Download certificate PDF file
 * @route   GET /api/certificates/:id/download
 * @access  ORGANIZATION_ADMIN (own org) | RECYCLER_ADMIN (own company) | CONTROLLER
 */
export const downloadCertificatePDF = async (req, res) => {
  try {
    const { id } = req.params;
    const isObjectId = mongoose.Types.ObjectId.isValid(id);
    const query = isObjectId
      ? { $or: [{ _id: id }, { certificateNumber: id.trim().toUpperCase() }] }
      : { certificateNumber: id.trim().toUpperCase() };

    const certificate = await Certificate.findOne(query)
      .populate('organization')
      .populate('recycler');

    if (!certificate) {
      return res.status(404).json({ success: false, message: 'Certificate not found.' });
    }

    if (!checkCertificateAccess(certificate, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to download this certificate.',
      });
    }

    const uploadsDir = path.join(__dirname, '..', 'uploads', 'certificates');
    const filePath = path.join(uploadsDir, `${certificate.certificateNumber}.pdf`);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'Certificate PDF document is not available on server.',
      });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="E-WasteTrack_${certificate.certificateNumber}.pdf"`
    );

    const fileStream = fs.createReadStream(filePath);
    return fileStream.pipe(res);
  } catch (error) {
    console.error('[downloadCertificatePDF Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

/**
 * @desc    Get certificate for a specific Asset
 * @route   GET /api/certificates/asset/:assetId
 * @access  ORGANIZATION_ADMIN (own org) | RECYCLER_ADMIN (own company) | CONTROLLER
 */
export const getCertificateByAsset = async (req, res) => {
  try {
    const { assetId } = req.params;
    const isObjectId = mongoose.Types.ObjectId.isValid(assetId);
    let targetAssetId = assetId;

    if (!isObjectId) {
      const foundAsset = await Asset.findOne({ assetId });
      if (!foundAsset) {
        return res.status(404).json({ success: false, message: 'Asset not found.' });
      }
      targetAssetId = foundAsset._id;
    }

    const certificate = await Certificate.findOne({ asset: targetAssetId })
      .populate('asset')
      .populate('organization')
      .populate('recycler')
      .populate('issuedBy', 'name email');

    if (!certificate) {
      return res.status(404).json({ success: false, message: 'No certificate found for this asset.' });
    }

    if (!checkCertificateAccess(certificate, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to view this certificate.',
      });
    }

    return res.status(200).json({
      success: true,
      certificate,
    });
  } catch (error) {
    console.error('[getCertificateByAsset Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

/**
 * @desc    Get all certificates belonging to authenticated user's organization / recycler company
 * @route   GET /api/certificates/my
 * @access  ORGANIZATION_ADMIN | RECYCLER_ADMIN | CONTROLLER
 */
export const getMyCertificates = async (req, res) => {
  try {
    const query = { certificateStatus: 'ACTIVE' };

    if (req.user.role === 'ORGANIZATION_ADMIN') {
      query.organization = req.user.organization;
    } else if (req.user.role === 'RECYCLER_ADMIN') {
      query.$or = [
        { recycler: req.user.recyclerCompany },
        { recyclerCompany: req.user.recyclerCompany },
      ];
    } else if (req.user.role !== 'CONTROLLER') {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const certificates = await Certificate.find(query)
      .populate('asset', 'assetId name type brand model serialNumber department')
      .populate('organization', 'name organizationId')
      .populate('recycler', 'companyName recyclerId licenseNumber')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: certificates.length,
      certificates,
    });
  } catch (error) {
    console.error('[getMyCertificates Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

/**
 * @desc    Public Read-Only Certificate Verification (for QR Code scan & public verification page)
 * @route   GET /api/certificates/verify/:certificateNumber
 * @access  PUBLIC (No sensitive user or auth credentials exposed)
 */
export const verifyCertificatePublic = async (req, res) => {
  try {
    const { certificateNumber } = req.params;
    if (!certificateNumber?.trim()) {
      return res.status(400).json({ success: false, message: 'Certificate Number is required.' });
    }

    const cert = await Certificate.findOne({
      certificateNumber: certificateNumber.trim().toUpperCase(),
    })
      .populate('asset', 'assetId name type brand model serialNumber department')
      .populate('organization', 'name organizationId')
      .populate('recycler', 'companyName recyclerId licenseNumber location')
      .populate('recyclingRecord', 'recyclingMethod materialCategory outcome completedAt');

    if (!cert) {
      return res.status(404).json({
        success: false,
        verified: false,
        message: 'Invalid or non-existent Certificate Number.',
      });
    }

    return res.status(200).json({
      success: true,
      verified: cert.certificateStatus === 'ACTIVE',
      certificate: {
        certificateNumber: cert.certificateNumber,
        certificateStatus: cert.certificateStatus,
        issueDate: cert.certificateDate || cert.issuedAt,
        completedDate: cert.completedAt || cert.recyclingRecord?.completedAt,
        statement: cert.statement,
        asset: {
          assetId: cert.asset?.assetId,
          name: cert.asset?.name,
          type: cert.asset?.type,
          brand: cert.asset?.brand,
          model: cert.asset?.model,
          department: cert.asset?.department,
        },
        organization: {
          name: cert.organization?.name,
          organizationId: cert.organization?.organizationId,
        },
        recycler: {
          companyName: cert.recycler?.companyName,
          recyclerId: cert.recycler?.recyclerId,
          licenseNumber: cert.recycler?.licenseNumber,
        },
        recyclingMethod: cert.recyclingRecord?.recyclingMethod || 'Mechanical Shredding & Safe Material Recovery',
        digitalAuthorization: {
          authorizedBy: cert.authorizedBy || cert.recycler?.companyName,
          signingAlgorithm: cert.signingAlgorithm || 'HMAC-SHA256',
          digitalSignature: cert.digitalSignature,
          timestamp: cert.signatureTimestamp || cert.issuedAt,
          disclaimer: 'Digitally generated and authorized through E-WasteTrack.',
        },
      },
    });
  } catch (error) {
    console.error('[verifyCertificatePublic Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};
