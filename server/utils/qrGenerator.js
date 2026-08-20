import QRCode from 'qrcode';

/**
 * Generate QR Code Data URL and Public Target URL for an asset
 * @param {string} assetId - Unique Asset ID (e.g. COMP-001)
 * @returns {Promise<{ qrUrl: string, qrCode: string }>}
 */
export const generateAssetQRCode = async (assetId) => {
  try {
    const baseUrl = (process.env.CLIENT_URL || 'https://eco-chain-custody.vercel.app').replace(/\/$/, '');
    const publicUrl = `${baseUrl}/asset/${assetId}`;

    const dataUrl = await QRCode.toDataURL(publicUrl, {
      errorCorrectionLevel: 'H',
      type: 'image/png',
      margin: 2,
      width: 300,
      color: {
        dark: '#0b0f19',
        light: '#ffffff',
      },
    });

    return {
      qrUrl: publicUrl,
      qrCode: dataUrl,
    };
  } catch (error) {
    console.error(`[QR Generator Error for ${assetId}]:`, error);
    throw new Error(`Failed to generate QR code for asset ${assetId}`);
  }
};

export default generateAssetQRCode;
