import Asset from '../models/Asset.js';
import Recycler from '../models/Recycler.js';
import AuditLog from '../models/AuditLog.js';
import Certificate from '../models/Certificate.js';
import CollectionRecord from '../models/CollectionRecord.js';
import HandoverRecord from '../models/HandoverRecord.js';

const buildDateFilter = (startDate, endDate, dateField = 'createdAt') => {
  const filter = {};
  if (startDate || endDate) {
    filter[dateField] = {};
    if (startDate) {
      const sDate = new Date(startDate);
      sDate.setHours(0, 0, 0, 0);
      filter[dateField].$gte = sDate;
    }
    if (endDate) {
      const eDate = new Date(endDate);
      eDate.setHours(23, 59, 59, 999);
      filter[dateField].$lte = eDate;
    }
  }
  return filter;
};

/**
 * @desc    Generate structured institutional reports based on reportType & multi-parameter filters
 * @route   GET /api/reports/query
 * @access  Private
 */
export const generateReport = async (req, res) => {
  try {
    const {
      reportType = 'ASSET',
      startDate,
      endDate,
      type,
      department,
      status,
      recyclerId,
    } = req.query;

    const rType = reportType.toUpperCase();
    let dataRows = [];
    let columns = [];
    let summaryText = '';

    // 1. Asset Master Report
    if (rType === 'ASSET') {
      const query = {
        ...buildDateFilter(startDate, endDate, 'createdAt'),
      };
      if (type && type !== 'ALL') query.type = type.toUpperCase();
      if (department && department !== 'ALL') query.department = { $regex: department, $options: 'i' };
      if (status && status !== 'ALL') query.status = status.toUpperCase();

      const assets = await Asset.find(query)
        .populate('createdBy', 'name email')
        .sort({ createdAt: -1 })
        .lean();

      columns = ['Asset ID', 'Name', 'Type', 'Brand', 'Model', 'Serial Number', 'Department', 'Location', 'Purchase Date', 'Condition', 'Status'];
      dataRows = assets.map((a) => ({
        'Asset ID': a.assetId,
        'Name': a.name,
        'Type': a.type,
        'Brand': a.brand,
        'Model': a.model,
        'Serial Number': a.serialNumber,
        'Department': a.department,
        'Location': a.location,
        'Purchase Date': a.purchaseDate ? new Date(a.purchaseDate).toLocaleDateString() : 'N/A',
        'Condition': a.condition,
        'Status': a.status,
      }));
      summaryText = `Total ${dataRows.length} assets retrieved matching query filters.`;
    }

    // 2. Retired Asset Report
    else if (rType === 'RETIRED') {
      const query = {
        status: { $in: ['RETIRED', 'COLLECTED', 'HANDED_OVER', 'RECEIVED', 'RECYCLED', 'CERTIFIED'] },
        ...buildDateFilter(startDate, endDate, 'retirementDetails.retiredAt'),
      };
      if (type && type !== 'ALL') query.type = type.toUpperCase();
      if (department && department !== 'ALL') query.department = { $regex: department, $options: 'i' };

      const assets = await Asset.find(query)
        .populate('retirementDetails.retiredBy', 'name email role')
        .sort({ 'retirementDetails.retiredAt': -1 })
        .lean();

      columns = ['Asset ID', 'Name', 'Type', 'Department', 'Retirement Date', 'Retirement Reason', 'Retired By', 'Remarks', 'Current Status'];
      dataRows = assets.map((a) => ({
        'Asset ID': a.assetId,
        'Name': a.name,
        'Type': a.type,
        'Department': a.department,
        'Retirement Date': a.retirementDetails?.retiredAt ? new Date(a.retirementDetails.retiredAt).toLocaleDateString() : 'N/A',
        'Retirement Reason': a.retirementDetails?.reason || 'N/A',
        'Retired By': a.retirementDetails?.retiredBy?.name || 'System User',
        'Remarks': a.retirementDetails?.remarks || '',
        'Current Status': a.status,
      }));
      summaryText = `Total ${dataRows.length} retired assets recorded.`;
    }

    // 3. Collection Report
    else if (rType === 'COLLECTION') {
      const query = {
        status: { $in: ['COLLECTED', 'HANDED_OVER', 'RECEIVED', 'RECYCLED', 'CERTIFIED'] },
        ...buildDateFilter(startDate, endDate, 'collectionDetails.collectedAt'),
      };
      if (department && department !== 'ALL') query.department = { $regex: department, $options: 'i' };

      const assets = await Asset.find(query)
        .populate('collectionDetails.collectedBy', 'name email role')
        .sort({ 'collectionDetails.collectedAt': -1 })
        .lean();

      columns = ['Asset ID', 'Name', 'Type', 'Department', 'Collection ID', 'Storage Location', 'Condition at Collection', 'Collection Date', 'Collected By', 'Current Status'];
      dataRows = assets.map((a) => ({
        'Asset ID': a.assetId,
        'Name': a.name,
        'Type': a.type,
        'Department': a.department,
        'Collection ID': a.collectionDetails?.collectionId || 'N/A',
        'Storage Location': a.collectionDetails?.storageLocation || a.location,
        'Condition at Collection': a.collectionDetails?.conditionAtCollection || a.condition,
        'Collection Date': a.collectionDetails?.collectedAt ? new Date(a.collectionDetails.collectedAt).toLocaleDateString() : 'N/A',
        'Collected By': a.collectionDetails?.collectedBy?.name || 'Logistics Tech',
        'Current Status': a.status,
      }));
      summaryText = `Total ${dataRows.length} assets collected into depot storage.`;
    }

    // 4. Handover Report
    else if (rType === 'HANDOVER') {
      const query = {
        status: { $in: ['HANDED_OVER', 'RECEIVED', 'RECYCLED', 'CERTIFIED'] },
        ...buildDateFilter(startDate, endDate, 'handoverDetails.handoverDate'),
      };
      if (recyclerId && recyclerId !== 'ALL') query['handoverDetails.recycler'] = recyclerId;

      const assets = await Asset.find(query)
        .populate('handoverDetails.recycler', 'companyName licenseNumber city state')
        .populate('handoverDetails.handedOverBy', 'name email role')
        .sort({ 'handoverDetails.handoverDate': -1 })
        .lean();

      columns = ['Asset ID', 'Name', 'Type', 'Recycler Facility', 'License No', 'Handover Date', 'Handed Over By', 'Proof Document', 'Current Status'];
      dataRows = assets.map((a) => ({
        'Asset ID': a.assetId,
        'Name': a.name,
        'Type': a.type,
        'Recycler Facility': a.handoverDetails?.recycler?.companyName || 'Authorized Recycler',
        'License No': a.handoverDetails?.recycler?.licenseNumber || 'N/A',
        'Handover Date': a.handoverDetails?.handoverDate ? new Date(a.handoverDetails.handoverDate).toLocaleDateString() : 'N/A',
        'Handed Over By': a.handoverDetails?.handedOverBy?.name || 'Logistics Officer',
        'Proof Document': a.handoverDetails?.proofFileType ? `Attached (${a.handoverDetails.proofFileType})` : 'N/A',
        'Current Status': a.status,
      }));
      summaryText = `Total ${dataRows.length} assets handed over to verified recyclers.`;
    }

    // 5. Recycler Report
    else if (rType === 'RECYCLER') {
      const recyclers = await Recycler.find().sort({ companyName: 1 }).lean();

      columns = ['Company Name', 'CPCB License No', 'Contact Person', 'Email', 'Phone', 'City', 'State', 'Status', 'Verification Date'];
      dataRows = recyclers.map((r) => ({
        'Company Name': r.companyName,
        'CPCB License No': r.registrationNumber || r.licenseNumber || 'N/A',
        'Contact Person': r.contactPerson || 'N/A',
        'Email': r.email,
        'Phone': r.phone || 'N/A',
        'City': r.city || 'N/A',
        'State': r.state || 'N/A',
        'Status': r.verificationStatus || 'PENDING',
        'Verification Date': r.verificationDate ? new Date(r.verificationDate).toLocaleDateString() : 'N/A',
      }));
      summaryText = `Total ${dataRows.length} recycler facilities registered in registry.`;
    }

    // 6. Recycling Report
    else if (rType === 'RECYCLING') {
      const query = {
        status: { $in: ['RECYCLED', 'CERTIFIED'] },
        ...buildDateFilter(startDate, endDate, 'recyclingDetails.recycledAt'),
      };
      if (recyclerId && recyclerId !== 'ALL') query['handoverDetails.recycler'] = recyclerId;

      const assets = await Asset.find(query)
        .populate('handoverDetails.recycler', 'companyName licenseNumber')
        .populate('recyclingDetails.recycledBy', 'name email')
        .sort({ 'recyclingDetails.recycledAt': -1 })
        .lean();

      columns = ['Asset ID', 'Name', 'Type', 'Recycler Facility', 'Recycling Date', 'Recycling Method', 'Material Category', 'Certificate Number', 'Status'];
      dataRows = assets.map((a) => ({
        'Asset ID': a.assetId,
        'Name': a.name,
        'Type': a.type,
        'Recycler Facility': a.handoverDetails?.recycler?.companyName || 'Authorized Recycler',
        'Recycling Date': a.recyclingDetails?.recycledAt ? new Date(a.recyclingDetails.recycledAt).toLocaleDateString() : 'N/A',
        'Recycling Method': a.recyclingDetails?.recyclingMethod || 'N/A',
        'Material Category': a.recyclingDetails?.materialCategory || 'N/A',
        'Certificate Number': a.certificateDetails?.certificateNumber || 'Pending Upload',
        'Status': a.status,
      }));
      summaryText = `Total ${dataRows.length} hardware items successfully recycled.`;
    }

    // 7. Certificate Report
    else if (rType === 'CERTIFICATE') {
      const query = {
        ...buildDateFilter(startDate, endDate, 'certificateDate'),
      };

      const certificates = await Certificate.find(query)
        .populate('asset', 'assetId name type brand model department')
        .populate('recycler', 'companyName licenseNumber city state')
        .populate('uploadedBy', 'name email role')
        .sort({ createdAt: -1 })
        .lean();

      columns = ['Certificate Number', 'Asset ID', 'Asset Name', 'Hardware Type', 'Issuing Recycler', 'Issue Date', 'Uploaded By', 'Document Format'];
      dataRows = certificates.map((c) => ({
        'Certificate Number': c.certificateNumber,
        'Asset ID': c.asset?.assetId || 'N/A',
        'Asset Name': c.asset?.name || 'N/A',
        'Hardware Type': c.asset?.type || 'N/A',
        'Issuing Recycler': c.recycler?.companyName || 'Authorized Recycler',
        'Issue Date': c.certificateDate ? new Date(c.certificateDate).toLocaleDateString() : 'N/A',
        'Uploaded By': c.uploadedBy?.name || 'Recycler Agent',
        'Document Format': c.certificateFileType || 'PDF',
      }));
      summaryText = `Total ${dataRows.length} official CPCB recycling certificates issued.`;
    }

    // 8. Audit Trail Report
    else if (rType === 'AUDIT') {
      const query = {
        ...buildDateFilter(startDate, endDate, 'timestamp'),
      };

      const auditLogs = await AuditLog.find(query)
        .populate('asset', 'assetId name type')
        .populate('performedBy', 'name email role department')
        .sort({ timestamp: -1 })
        .limit(500)
        .lean();

      columns = ['Timestamp', 'Asset ID', 'Asset Name', 'Action', 'Performed By', 'Role', 'Previous Status', 'New Status', 'Remarks'];
      dataRows = auditLogs.map((l) => ({
        'Timestamp': new Date(l.timestamp).toLocaleString(),
        'Asset ID': l.asset?.assetId || 'N/A',
        'Asset Name': l.asset?.name || 'N/A',
        'Action': l.action,
        'Performed By': l.performedBy?.name || 'System User',
        'Role': l.performedByRole || l.performedBy?.role || 'USER',
        'Previous Status': l.previousStatus || 'N/A',
        'New Status': l.newStatus || 'N/A',
        'Remarks': l.remarks || '',
      }));
      summaryText = `Total ${dataRows.length} chronological audit events retrieved.`;
    }

    return res.status(200).json({
      success: true,
      reportType: rType,
      generatedAt: new Date().toISOString(),
      generatedBy: req.user.name,
      summaryText,
      columns,
      count: dataRows.length,
      data: dataRows,
    });
  } catch (error) {
    console.error('[Generate Report Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error generating institutional report',
    });
  }
};

/**
 * @desc    Export report data as CSV file stream
 * @route   GET /api/reports/export/csv
 * @access  Private
 */
export const exportReportCSV = async (req, res) => {
  try {
    const { reportType = 'ASSET' } = req.query;

    // Use internal query execution logic to fetch rows
    req.query.limit = 10000;
    
    // We reuse generateReport handler logic by capturing json data
    const mockRes = {
      status: () => mockRes,
      json: (payload) => payload,
    };

    const reportData = await generateReport(req, mockRes);

    if (!reportData || !reportData.data) {
      return res.status(400).send('No report data available for export');
    }

    const { columns, data, reportType: rType } = reportData;

    let csvString = columns.map((c) => `"${c}"`).join(',') + '\n';

    data.forEach((row) => {
      const line = columns
        .map((col) => {
          let val = row[col] !== undefined && row[col] !== null ? String(row[col]) : '';
          val = val.replace(/"/g, '""');
          return `"${val}"`;
        })
        .join(',');
      csvString += line + '\n';
    });

    const filename = `${rType.toLowerCase()}_report_${new Date().toISOString().split('T')[0]}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(csvString);
  } catch (error) {
    console.error('[Export CSV Error]:', error);
    return res.status(500).send('Server error exporting report CSV');
  }
};
