import crypto from 'crypto';

/**
 * signatureUtils.js
 * Generates and verifies cryptographic HMAC-SHA256 digital authorization hashes
 * for E-WasteTrack Digital Recycling Certificates.
 *
 * NOTE: The server-side secret key is never exposed to the frontend.
 */

const getSigningSecret = () => {
  return process.env.CERTIFICATE_SIGNING_SECRET || process.env.JWT_SECRET || 'ewaste-track-default-signing-key-2026';
};

/**
 * Generate a canonical cryptographic hash for a recycling certificate.
 *
 * @param {Object} payload
 * @param {string} payload.certificateNumber
 * @param {string} payload.assetId
 * @param {string} payload.organizationId
 * @param {string} payload.recyclerId
 * @param {string|Date} payload.completedAt
 * @param {string|Date} payload.issuedAt
 * @returns {string} 64-character hex HMAC-SHA256 signature
 */
export const generateCertificateSignature = ({
  certificateNumber,
  assetId,
  organizationId,
  recyclerId,
  completedAt,
  issuedAt,
}) => {
  const secret = getSigningSecret();
  const canonicalData = [
    String(certificateNumber || '').trim().toUpperCase(),
    String(assetId || '').trim(),
    String(organizationId || '').trim(),
    String(recyclerId || '').trim(),
    completedAt ? new Date(completedAt).toISOString() : '',
    issuedAt ? new Date(issuedAt).toISOString() : '',
  ].join('|');

  return crypto.createHmac('sha256', secret).update(canonicalData).digest('hex');
};

/**
 * Verify if a certificate's digital signature matches its content.
 *
 * @param {Object} payload
 * @param {string} signature
 * @returns {boolean}
 */
export const verifyCertificateSignature = (payload, signature) => {
  if (!signature) return false;
  const expected = generateCertificateSignature(payload);
  return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(signature, 'hex'));
};
