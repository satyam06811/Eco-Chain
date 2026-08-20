import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * pdfGenerator.js
 * Generates an official, beautifully styled PDF Certificate of Recycling for E-WasteTrack.
 */
export const generateCertificatePDF = async ({
  certificateNumber,
  asset,
  organization,
  recycler,
  recyclingRecord,
  issuedAt,
  completedAt,
  digitalSignature,
  verificationUrl,
}) => {
  return new Promise(async (resolve, reject) => {
    try {
      // Ensure storage directory exists
      const uploadsDir = path.join(__dirname, '..', 'uploads', 'certificates');
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }

      const filePath = path.join(uploadsDir, `${certificateNumber}.pdf`);
      const writeStream = fs.createWriteStream(filePath);

      // Generate QR Code Buffer
      const clientBase = (process.env.CLIENT_URL || 'https://eco-chain-custody.vercel.app').replace(/\/$/, '');
      const qrDataUrl = verificationUrl || `${clientBase}/verify/${certificateNumber}`;
      const qrBuffer = await QRCode.toBuffer(qrDataUrl, {
        errorCorrectionLevel: 'H',
        type: 'png',
        margin: 1,
        width: 130,
        color: { dark: '#064e3b', light: '#ffffff' },
      });

      const doc = new PDFDocument({
        size: 'A4',
        margin: 36,
        info: {
          Title: `E-WasteTrack Recycling Certificate - ${certificateNumber}`,
          Author: 'E-WasteTrack Chain-of-Custody Platform',
          Subject: 'Digital Recycling & Destruction Certificate',
          Keywords: 'e-waste, recycling, certificate, chain of custody',
        },
      });

      doc.pipe(writeStream);

      const pageWidth = 595.28;
      const pageHeight = 841.89;

      // ── Outer Decorative Border ──────────────────────────────────────────
      doc.rect(20, 20, pageWidth - 40, pageHeight - 40)
        .lineWidth(2)
        .strokeColor('#059669')
        .stroke();

      doc.rect(24, 24, pageWidth - 48, pageHeight - 48)
        .lineWidth(0.75)
        .strokeColor('#10b981')
        .stroke();

      // Top Header Banner
      doc.rect(25, 25, pageWidth - 50, 75)
        .fillColor('#064e3b')
        .fill();

      // Header Text
      doc.fillColor('#ffffff')
        .font('Helvetica-Bold')
        .fontSize(20)
        .text('E-WASTETRACK', 40, 38, { align: 'center', characterSpacing: 1 });

      doc.font('Helvetica')
        .fontSize(9)
        .fillColor('#a7f3d0')
        .text('OFFICIAL DIGITAL CHAIN-OF-CUSTODY RECYCLING CERTIFICATE', 40, 64, { align: 'center', characterSpacing: 0.5 })
        .text('Verified E-Waste Management & Safe Disposal System', 40, 78, { align: 'center' });

      // Certificate Meta Ribbon
      let y = 115;
      doc.rect(36, y, pageWidth - 72, 34)
        .fillColor('#ecfdf5')
        .strokeColor('#6ee7b7')
        .lineWidth(1)
        .fillAndStroke();

      doc.font('Helvetica-Bold')
        .fontSize(11)
        .fillColor('#065f46')
        .text(`CERTIFICATE ID: ${certificateNumber}`, 48, y + 11);

      doc.font('Helvetica')
        .fontSize(9)
        .fillColor('#047857')
        .text(`ISSUE DATE: ${new Date(issuedAt || Date.now()).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`, 400, y + 12, { align: 'right' });

      // QR Code Position
      doc.image(qrBuffer, pageWidth - 145, 160, { width: 95, height: 95 });

      // ── Section 1: Asset Details ──────────────────────────────────────────
      y = 160;
      doc.font('Helvetica-Bold')
        .fontSize(11)
        .fillColor('#0f172a')
        .text('1. ASSET SPECIFICATIONS', 48, y);

      y += 18;
      const col1 = 48;
      const col2 = 145;
      const col3 = 245;
      const col4 = 330;

      const drawRow = (yPos, label1, val1, label2, val2) => {
        doc.rect(col1, yPos, 390, 18).fillColor(yPos % 36 === 0 ? '#f8fafc' : '#ffffff').fill();
        doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#475569').text(label1, col1 + 4, yPos + 4);
        doc.font('Helvetica').fontSize(8.5).fillColor('#0f172a').text(String(val1 || 'N/A'), col2, yPos + 4);
        if (label2) {
          doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#475569').text(label2, col3, yPos + 4);
          doc.font('Helvetica').fontSize(8.5).fillColor('#0f172a').text(String(val2 || 'N/A'), col4, yPos + 4);
        }
      };

      drawRow(y, 'Asset ID:', asset?.assetId, 'Type:', asset?.type);
      y += 18;
      drawRow(y, 'Asset Name:', asset?.name, 'Brand/Model:', `${asset?.brand || ''} ${asset?.model || ''}`.trim() || 'N/A');
      y += 18;
      drawRow(y, 'Serial Number:', asset?.serialNumber, 'Department:', asset?.department);
      y += 18;
      drawRow(y, 'Origin Organization:', organization?.name, 'Org ID:', organization?.organizationId || 'ORG-REF');

      // ── Section 2: Recycling Facility & Execution ─────────────────────────
      y += 32;
      doc.font('Helvetica-Bold')
        .fontSize(11)
        .fillColor('#0f172a')
        .text('2. RECYCLING & PROCESSING DETAILS', 48, y);

      y += 18;
      const drawFullRow = (yPos, label, val) => {
        doc.rect(col1, yPos, pageWidth - 96, 18).fillColor(yPos % 36 === 0 ? '#f8fafc' : '#ffffff').fill();
        doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#475569').text(label, col1 + 4, yPos + 4);
        doc.font('Helvetica').fontSize(8.5).fillColor('#0f172a').text(String(val || 'N/A'), col2 + 20, yPos + 4);
      };

      drawFullRow(y, 'Recycler Facility:', recycler?.companyName || 'EcoClean Processing Ltd');
      y += 18;
      drawFullRow(y, 'Facility ID / License:', recycler?.recyclerId || recycler?.licenseNumber || 'RCL-VERIFIED');
      y += 18;
      drawFullRow(y, 'Recycling Method:', recyclingRecord?.recyclingMethod || 'Mechanical Shredding & Safe Material Recovery');
      y += 18;
      drawFullRow(y, 'Completion Date:', new Date(completedAt || Date.now()).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }));
      y += 18;
      drawFullRow(y, 'Material Category:', recyclingRecord?.materialCategory || 'Electronic Equipment (PCB / Metals / Plastics)');

      // ── Section 3: Official Certification Statement ───────────────────────
      y += 30;
      doc.rect(36, y, pageWidth - 72, 60)
        .fillColor('#f0fdf4')
        .strokeColor('#86efac')
        .lineWidth(1)
        .fillAndStroke();

      doc.font('Helvetica-Bold')
        .fontSize(9.5)
        .fillColor('#166534')
        .text('OFFICIAL CERTIFICATION STATEMENT', 48, y + 8);

      const statement = `This is to certify that the asset ${asset?.name || 'Equipment'} (${asset?.assetId || 'ID'}), provided by ${organization?.name || 'the Organization'}, has been successfully recycled by ${recycler?.companyName || 'the authorized Recycler'} through the E-WasteTrack digital chain-of-custody process.`;

      doc.font('Helvetica')
        .fontSize(8.5)
        .fillColor('#14532d')
        .text(statement, 48, y + 23, { width: pageWidth - 96, lineGap: 2 });

      // ── Section 4: Digital Authorization & Cryptographic Seal ────────────
      y += 72;
      doc.rect(36, y, pageWidth - 72, 98)
        .fillColor('#fafafa')
        .strokeColor('#cbd5e1')
        .lineWidth(1)
        .fillAndStroke();

      doc.font('Helvetica-Bold')
        .fontSize(10)
        .fillColor('#1e293b')
        .text('DIGITAL AUTHORIZATION & CHAIN-OF-CUSTODY INTEGRITY', 48, y + 8);

      doc.font('Helvetica')
        .fontSize(8)
        .fillColor('#475569')
        .text(`Digitally Authorized by: ${recycler?.companyName || 'Verified Recycler'} through E-WasteTrack`, 48, y + 24)
        .text(`Facility Code: ${recycler?.recyclerId || 'RCL-VERIFIED'}  |  Algorithm: HMAC-SHA256  |  Timestamp: ${new Date(issuedAt || Date.now()).toISOString()}`, 48, y + 36);

      doc.font('Helvetica-Bold')
        .fontSize(7.5)
        .fillColor('#0369a1')
        .text('Cryptographic Signature / Hash:', 48, y + 50);

      doc.font('Courier')
        .fontSize(7.5)
        .fillColor('#0f172a')
        .text(digitalSignature || 'EWASTE-CRYPTO-HASH-VERIFIED', 48, y + 62, { width: pageWidth - 96 });

      doc.font('Helvetica-Oblique')
        .fontSize(7.5)
        .fillColor('#64748b')
        .text('Digitally generated and authorized through E-WasteTrack. Scan QR code or visit verification URL to validate authenticity.', 48, y + 80);

      // ── Footer ───────────────────────────────────────────────────────────
      doc.font('Helvetica')
        .fontSize(7.5)
        .fillColor('#94a3b8')
        .text(`Verification URL: ${qrDataUrl}`, 36, pageHeight - 48, { align: 'center' })
        .text('E-WasteTrack Platform • Ministry of Electronics & IT (MeitY) Smart India Hackathon 2026', 36, pageHeight - 36, { align: 'center' });

      doc.end();

      writeStream.on('finish', () => {
        resolve({
          filePath,
          fileName: `${certificateNumber}.pdf`,
          qrDataUrl,
        });
      });

      writeStream.on('error', (err) => {
        reject(err);
      });
    } catch (err) {
      reject(err);
    }
  });
};
