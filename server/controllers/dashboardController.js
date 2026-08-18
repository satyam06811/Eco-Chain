import Asset from '../models/Asset.js';
import Recycler from '../models/Recycler.js';
import AuditLog from '../models/AuditLog.js';
import Certificate from '../models/Certificate.js';
import { STUCK_ASSET_THRESHOLDS } from '../config/dashboardConfig.js';
import { ASSET_STATUS } from '../models/enums.js';

/**
 * @desc    Get executive and operational dashboard summary with MongoDB analytics & stuck asset detection
 * @route   GET /api/dashboard/summary
 * @access  Private
 */
export const getDashboardSummary = async (req, res) => {
  try {
    const userRole = req.user.role;
    const now = new Date();

    // 1. Overall Status Summary Counts using Aggregation
    const statusCountsAgg = await Asset.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const statusMap = {
      ACTIVE: 0,
      RETIRED: 0,
      COLLECTED: 0,
      HANDED_OVER: 0,
      RECEIVED: 0,
      RECYCLED: 0,
      CERTIFIED: 0,
    };

    statusCountsAgg.forEach((item) => {
      if (item._id && statusMap.hasOwnProperty(item._id)) {
        statusMap[item._id] = item.count;
      }
    });

    const totalAssets = await Asset.countDocuments();
    const verifiedRecyclersCount = await Recycler.countDocuments({ verificationStatus: 'VERIFIED' });

    const summaryKPIs = {
      total: totalAssets,
      active: statusMap.ACTIVE,
      retired: statusMap.RETIRED,
      collected: statusMap.COLLECTED,
      pendingHandover: statusMap.COLLECTED, // Assets collected in depot waiting for handover
      handedOver: statusMap.HANDED_OVER,
      received: statusMap.RECEIVED,
      recycled: statusMap.RECYCLED,
      certified: statusMap.CERTIFIED,
      verifiedRecyclers: verifiedRecyclersCount,
    };

    // 2. Asset Count by Type using Aggregation
    const typeDistribution = await Asset.aggregate([
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
    ]);

    // 3. Status Distribution Array
    const statusDistribution = Object.keys(statusMap).map((st) => ({
      status: st,
      count: statusMap[st],
    }));

    // 4. Monthly Retirement & Recycling Count (Last 6 Months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyRetirements = await Asset.aggregate([
      {
        $match: {
          'retirementDetails.retiredAt': { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$retirementDetails.retiredAt' },
            month: { $month: '$retirementDetails.retiredAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const monthlyRecyclings = await Asset.aggregate([
      {
        $match: {
          'recyclingDetails.recycledAt': { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$recyclingDetails.recycledAt' },
            month: { $month: '$recyclingDetails.month' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // 5. Recycler-wise Received and Recycled Assets
    const recyclerOutput = await Asset.aggregate([
      {
        $match: {
          'handoverDetails.recycler': { $exists: true, $ne: null },
        },
      },
      {
        $group: {
          _id: '$handoverDetails.recycler',
          totalAssigned: { $sum: 1 },
          receivedCount: {
            $sum: {
              $cond: [
                {
                  $in: ['$status', ['RECEIVED', 'RECYCLED', 'CERTIFIED']],
                },
                1,
                0,
              ],
            },
          },
          recycledCount: {
            $sum: {
              $cond: [{ $in: ['$status', ['RECYCLED', 'CERTIFIED']] }, 1, 0],
            },
          },
          certifiedCount: {
            $sum: {
              $cond: [{ $eq: ['$status', 'CERTIFIED'] }, 1, 0],
            },
          },
        },
      },
      {
        $lookup: {
          from: 'recyclers',
          localField: '_id',
          foreignField: '_id',
          as: 'recyclerDoc',
        },
      },
      {
        $unwind: '$recyclerDoc',
      },
      {
        $project: {
          recyclerName: '$recyclerDoc.companyName',
          licenseNumber: '$recyclerDoc.licenseNumber',
          totalAssigned: 1,
          receivedCount: 1,
          recycledCount: 1,
          certifiedCount: 1,
        },
      },
    ]);

    // 6. Stuck Assets "Needs Attention" Detection
    const transitionalAssets = await Asset.find({
      status: {
        $in: [
          ASSET_STATUS.RETIRED,
          ASSET_STATUS.COLLECTED,
          ASSET_STATUS.HANDED_OVER,
          ASSET_STATUS.RECEIVED,
          ASSET_STATUS.RECYCLED,
        ],
      },
    })
      .populate('handoverDetails.recycler', 'companyName')
      .lean();

    const needsAttention = [];

    for (const asset of transitionalAssets) {
      let stageDate = asset.updatedAt || asset.createdAt;
      let thresholdDays = 7;
      let requiredAction = '';

      if (asset.status === ASSET_STATUS.RETIRED) {
        stageDate = asset.retirementDetails?.retiredAt || stageDate;
        thresholdDays = STUCK_ASSET_THRESHOLDS.RETIRED_STUCK_DAYS;
        requiredAction = 'Collect asset from department & transfer to depot';
      } else if (asset.status === ASSET_STATUS.COLLECTED) {
        stageDate = asset.collectionDetails?.collectedAt || stageDate;
        thresholdDays = STUCK_ASSET_THRESHOLDS.COLLECTED_STUCK_DAYS;
        requiredAction = 'Hand over collected asset to verified recycler';
      } else if (asset.status === ASSET_STATUS.HANDED_OVER) {
        stageDate = asset.handoverDetails?.handoverDate || stageDate;
        thresholdDays = STUCK_ASSET_THRESHOLDS.HANDED_OVER_STUCK_DAYS;
        requiredAction = 'Recycler must confirm physical receipt';
      } else if (asset.status === ASSET_STATUS.RECEIVED) {
        stageDate = asset.receiptDetails?.receivedAt || stageDate;
        thresholdDays = STUCK_ASSET_THRESHOLDS.RECEIVED_STUCK_DAYS;
        requiredAction = 'Recycler must process hardware recycling';
      } else if (asset.status === ASSET_STATUS.RECYCLED) {
        stageDate = asset.recyclingDetails?.recycledAt || stageDate;
        thresholdDays = STUCK_ASSET_THRESHOLDS.RECYCLED_STUCK_DAYS;
        requiredAction = 'Upload official CPCB recycling certificate';
      }

      const diffTime = Math.abs(now - new Date(stageDate));
      const daysElapsed = Math.floor(diffTime / (1000 * 60 * 60 * 24));

      if (daysElapsed >= thresholdDays) {
        needsAttention.push({
          _id: asset._id,
          assetId: asset.assetId,
          name: asset.name,
          type: asset.type,
          department: asset.department,
          status: asset.status,
          daysElapsed,
          thresholdDays,
          lastActionDate: stageDate,
          requiredAction,
          recyclerName: asset.handoverDetails?.recycler?.companyName || null,
        });
      }
    }

    // Sort Needs Attention by longest stuck duration
    needsAttention.sort((a, b) => b.daysElapsed - a.daysElapsed);

    // 7. Recent Audit Activity Logs
    const recentActivity = await AuditLog.find()
      .populate('performedBy', 'name email role')
      .sort({ timestamp: -1 })
      .limit(8)
      .lean();

    // 8. Recent Recycling Certificates
    const recentCertificates = await Certificate.find()
      .populate('asset', 'assetId name type')
      .populate('recycler', 'companyName')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    return res.status(200).json({
      success: true,
      userRole,
      thresholds: STUCK_ASSET_THRESHOLDS,
      kpis: summaryKPIs,
      statusDistribution,
      typeDistribution,
      monthlyRetirements,
      monthlyRecyclings,
      recyclerOutput,
      needsAttentionCount: needsAttention.length,
      needsAttention,
      recentActivity,
      recentCertificates,
    });
  } catch (error) {
    console.error('[Get Dashboard Summary Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error computing dashboard summary analytics',
    });
  }
};
