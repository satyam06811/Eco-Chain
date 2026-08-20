import axios from 'axios';

const BASE_URL = 'https://eco-chain.onrender.com/api';

// Create Axios Instance
export const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor to inject Bearer Token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor for Error formatting
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected network error occurred';
    return Promise.reject(new Error(message));
  }
);

// Legacy Fetch API helper compatibility
export const fetchApi = async (endpoint, options = {}) => {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'API request failed');
  }
  return data;
};

// Auth Service
export const authService = {
  login: (credentials) => apiClient.post('/auth/login', credentials),
  loginController: (credentials) => apiClient.post('/controller/login', credentials),
  register: (userData) => apiClient.post('/auth/register', userData),
  getCurrentUser: () => apiClient.get('/auth/me'),
  testRoleAccess: (roleEndpoint) => apiClient.get(`/auth/${roleEndpoint}`),
};

// Asset Management Service
export const assetService = {
  getAssets: (params = {}) => apiClient.get('/assets', { params }),
  getAssetById: (id) => apiClient.get(`/assets/${id}`),
  getPublicAsset: (assetId) => apiClient.get(`/assets/public/${assetId}`),
  createAsset: (assetData) => apiClient.post('/assets', assetData),
  updateAsset: (id, assetData) => apiClient.put(`/assets/${id}`, assetData),
  retireAsset: (id, retirementData) => apiClient.post(`/assets/${id}/retire`, retirementData),
  collectAsset: (id, collectionData) => apiClient.post(`/assets/${id}/collect`, collectionData),
  handoverAsset: (id, handoverData) => apiClient.post(`/assets/${id}/handover`, handoverData),
  confirmReceipt: (id, receiptData) => apiClient.post(`/assets/${id}/confirm-receipt`, receiptData),
  getRecyclerHandovers: (params = {}) => apiClient.get('/assets/recycler/handovers', { params }),
  recycleAsset: (id, recyclingData) => apiClient.post(`/assets/${id}/recycle`, recyclingData),
  uploadCertificate: (id, certData) => apiClient.post(`/assets/${id}/certificate`, certData),
  getAssetAuditTrail: (id) => apiClient.get(`/assets/${id}/audit`),
};

// Recycler Registry Service
export const recyclerService = {
  getRecyclers: (params = {}) => apiClient.get('/recyclers', { params }),
  getRecyclerById: (id) => apiClient.get(`/recyclers/${id}`),
  createRecycler: (data) => apiClient.post('/recyclers', data),
  updateRecycler: (id, data) => apiClient.put(`/recyclers/${id}`, data),
  verifyRecycler: (id, data) => apiClient.patch(`/recyclers/${id}/verify`, data),
  suspendRecycler: (id, data) => apiClient.patch(`/recyclers/${id}/suspend`, data),
  // Phase 3: convenience helper — fetch only VERIFIED + available recyclers
  getVerifiedRecyclers: (params = {}) =>
    apiClient.get('/recyclers', { params: { status: 'VERIFIED', serviceAvailable: 'true', ...params } }),
};

// Dashboard Analytics Service
export const dashboardService = {
  getSummary: () => apiClient.get('/dashboard/summary'),
};

// Phase 2 — Maintenance Workflow Service
export const maintenanceService = {
  // Organization Admin: report problem on ACTIVE asset → MAINTENANCE_PENDING
  reportProblem: (assetId, data) => apiClient.post(`/maintenance/report/${assetId}`, data),

  // List maintenance requests (org-scoped)
  getRequests: (params = {}) => apiClient.get('/maintenance', { params }),

  // Get single request by ID
  getRequestById: (id) => apiClient.get(`/maintenance/${id}`),

  // Maintenance Staff: start inspection → UNDER_INSPECTION
  startInspection: (id) => apiClient.post(`/maintenance/${id}/start`),

  // Maintenance Staff: submit inspection + REPAIR/RECYCLE decision
  submitInspection: (id, data) => apiClient.post(`/maintenance/${id}/inspect`, data),

  // Maintenance Staff: complete repair → REPAIRED → ACTIVE
  completeRepair: (id, data) => apiClient.post(`/maintenance/${id}/repair/complete`, data),

  // Organization Admin: approve retirement after RECYCLE_RECOMMENDED → RETIRED
  approveRetirement: (id, data) => apiClient.post(`/maintenance/${id}/retire/approve`, data),

  // Organization Admin: return recycle recommendation for review → UNDER_INSPECTION
  returnForReview: (id, data) => apiClient.post(`/maintenance/${id}/retire/return-review`, data),

  // Migration: backfill organization on existing assets (run once)
  backfillOrg: () => apiClient.post('/maintenance/admin/backfill-org'),
};

// Phase 3 — Recycling Request Service
export const recyclingRequestService = {
  // Organization Admin: create request for a RETIRED asset → VERIFIED recycler
  createRequest: (data) => apiClient.post('/recycling-requests', data),

  // Organization Admin: list own org's requests
  getOrgRequests: (params = {}) => apiClient.get('/recycling-requests', { params }),

  // Shared (ADMIN + RECYCLER): get single request
  getRequestById: (id) => apiClient.get(`/recycling-requests/${id}`),

  // Organization Admin: cancel a PENDING request (asset stays RETIRED)
  cancelRequest: (id, data = {}) => apiClient.delete(`/recycling-requests/${id}`, { data }),

  // Recycler Admin: get incoming requests for this recycler company
  getIncomingRequests: (params = {}) =>
    apiClient.get('/recycling-requests/recycler/incoming', { params }),

  // Recycler Admin: accept a PENDING request
  acceptRequest: (id) => apiClient.post(`/recycling-requests/${id}/accept`),

  // Recycler Admin: reject with mandatory reason
  rejectRequest: (id, data) => apiClient.post(`/recycling-requests/${id}/reject`, data),
};

// Institutional Reporting Service
export const reportService = {
  queryReport: (params = {}) => apiClient.get('/reports/query', { params }),
  exportCSV: (params = {}) => {
    const queryStr = new URLSearchParams(params).toString();
    const token = localStorage.getItem('token');
    return `${apiClient.defaults.baseURL}/reports/export/csv?${queryStr}&token=${token}`;
  },
};

// Phase 4 — Handover / Collector Assignment Service
export const handoverService = {
  // ── RECYCLER Admin ────────────────────────────────────────────────────
  // Assign a collector to an ACCEPTED recycling request
  assignCollector: (requestId, data) =>
    apiClient.post(`/handover/${requestId}/assign`, data),

  // Schedule or reschedule pickup time
  schedulePickup: (assignmentId, data) =>
    apiClient.post(`/handover/${assignmentId}/schedule`, data),

  // Reassign a different collector (before PICKUP_STARTED)
  reassignCollector: (assignmentId, data) =>
    apiClient.post(`/handover/${assignmentId}/reassign`, data),

  // Get all assignments for this recycler company
  getRecyclerAssignments: (params = {}) =>
    apiClient.get('/handover/recycler', { params }),

  // Get all COLLECTOR users belonging to this recycler company
  getCompanyCollectors: () =>
    apiClient.get('/handover/recycler/collectors'),

  // ── COLLECTOR ─────────────────────────────────────────────────────────
  // Get this collector's own assignments
  getMyAssignments: (params = {}) =>
    apiClient.get('/handover/collector/my', { params }),

  // Acknowledge job
  acknowledge: (assignmentId) =>
    apiClient.post(`/handover/${assignmentId}/acknowledge`),

  // Start pickup journey
  startPickup: (assignmentId, data = {}) =>
    apiClient.post(`/handover/${assignmentId}/start-pickup`, data),

  // Confirm physical collection from org → Asset becomes COLLECTED
  confirmCollection: (assignmentId, data = {}) =>
    apiClient.post(`/handover/${assignmentId}/confirm-collection`, data),

  // Confirm asset is in transit (IN_TRANSIT on assignment only — asset stays COLLECTED)
  startTransit: (assignmentId, data = {}) =>
    apiClient.post(`/handover/${assignmentId}/start-transit`, data),

  // Confirm delivery at recycler facility → Asset becomes HANDED_OVER (Phase 4 end)
  confirmDelivery: (assignmentId, data = {}) =>
    apiClient.post(`/handover/${assignmentId}/confirm-delivery`, data),

  // ── Shared ────────────────────────────────────────────────────────────
  // Get single assignment by ID (RECYCLER, COLLECTOR or ORG ADMIN with ownership)
  getAssignmentById: (assignmentId) =>
    apiClient.get(`/handover/${assignmentId}`),

  // Get active/latest collector assignment for an asset (supports Org Admin tracking)
  getAssignmentByAsset: (assetId) =>
    apiClient.get(`/handover/asset/${assetId}`),
};

// Phase 5 — Recycler Physical Receipt, Processing & Automatic Certification
export const recyclingService = {
  // Recycler Admin: Confirm physical receipt of asset (Asset -> RECEIVED)
  confirmReceipt: (assetId, data = {}) => apiClient.post(`/recycling/${assetId}/receipt`, data),

  // Recycler Admin: Report discrepancy (Asset -> HANDED_OVER, Record -> DISCREPANCY)
  reportDiscrepancy: (assetId, data) => apiClient.post(`/recycling/${assetId}/discrepancy`, data),

  // Recycler Admin: Start recycling (Asset -> RECYCLING_IN_PROGRESS)
  startRecycling: (assetId) => apiClient.post(`/recycling/${assetId}/start`),

  // Recycler Admin: Complete recycling (Asset -> RECYCLED)
  completeRecycling: (assetId, data = {}) => apiClient.post(`/recycling/${assetId}/complete`, data),

  // Recycler Admin: Automatic Digital Certificate Generation (Asset -> CERTIFIED)
  generateCertificate: (assetId, data = {}) => apiClient.post(`/recycling/${assetId}/generate-certificate`, data),

  // Backwards compatibility alias
  uploadCertificate: (assetId, data = {}) => apiClient.post(`/recycling/${assetId}/generate-certificate`, data),
};

// Phase 5 — Digital Recycling Certificates Service
export const certificateService = {
  // View single certificate by ID or Certificate Number
  getCertificateById: (id) => apiClient.get(`/certificates/${id}`),

  // Get certificate for specific Asset ID
  getCertificateByAsset: (assetId) => apiClient.get(`/certificates/asset/${assetId}`),

  // Get all active certificates for current user's organization or recycler
  getMyCertificates: () => apiClient.get('/certificates/my'),

  // Public Certificate Verification (via QR code or manual lookup)
  verifyCertificate: (certNumber) => apiClient.get(`/certificates/verify/${certNumber}`),

  // Download PDF certificate binary stream
  downloadCertificatePDF: async (certIdOrNumber) => {
    const response = await apiClient.get(`/certificates/${certIdOrNumber}/download`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `E-WasteTrack_${certIdOrNumber}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

export default apiClient;

