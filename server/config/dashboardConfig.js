/**
 * Dashboard Bottleneck Threshold Configuration
 * Defines threshold rules (in days) to flag assets stuck in a specific stage for too long.
 */
export const STUCK_ASSET_THRESHOLDS = {
  RETIRED_STUCK_DAYS: 7, // Alert if RETIRED for > 7 days without collection
  COLLECTED_STUCK_DAYS: 5, // Alert if COLLECTED for > 5 days without handover
  HANDED_OVER_STUCK_DAYS: 3, // Alert if HANDED_OVER for > 3 days without receipt confirmation
  RECEIVED_STUCK_DAYS: 15, // Alert if RECEIVED for > 15 days without recycling
  RECYCLED_STUCK_DAYS: 7, // Alert if RECYCLED for > 7 days without certificate upload
};

export default STUCK_ASSET_THRESHOLDS;
