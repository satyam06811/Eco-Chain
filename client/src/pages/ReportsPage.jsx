import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { reportService, recyclerService } from '../services/api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  FileText,
  Download,
  Printer,
  Filter,
  Calendar,
  Layers,
  Building,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  Briefcase,
  Archive,
  Truck,
  PackageCheck,
  Flame,
  Award,
  Factory,
} from 'lucide-react';

const REPORT_TYPES = [
  { id: 'ASSET', label: 'Asset Master Report', icon: Briefcase },
  { id: 'RETIRED', label: 'Retired Asset Report', icon: Archive },
  { id: 'COLLECTION', label: 'Collection Report', icon: Truck },
  { id: 'HANDOVER', label: 'Custody Handover Report', icon: RefreshCw },
  { id: 'RECYCLER', label: 'Recycler Facility Report', icon: Factory },
  { id: 'RECYCLING', label: 'Recycling Process Report', icon: Flame },
  { id: 'CERTIFICATE', label: 'CPCB Certificate Report', icon: Award },
  { id: 'AUDIT', label: 'Audit Trail Report', icon: FileText },
];

const ASSET_TYPES = ['ALL', 'COMPUTER', 'LAPTOP', 'PRINTER', 'PROJECTOR', 'UPS', 'BATTERY', 'MONITOR', 'SERVER', 'NETWORKING', 'PCB'];
const ASSET_STATUSES = ['ALL', 'ACTIVE', 'RETIRED', 'COLLECTED', 'HANDED_OVER', 'RECEIVED', 'RECYCLED', 'CERTIFIED'];

const ReportsPage = () => {
  const { user } = useAuth();

  // Active Report & Filters State
  const [activeReport, setActiveReport] = useState('ASSET');
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    type: 'ALL',
    department: 'ALL',
    status: 'ALL',
    recyclerId: 'ALL',
  });

  const [recyclersList, setRecyclersList] = useState([]);
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Fetch verified recyclers list for filter dropdown
  useEffect(() => {
    recyclerService.getRecyclers().then((res) => {
      setRecyclersList(res.recyclers || []);
    }).catch(() => {});
  }, []);

  // Fetch report data on report change or filter submit
  const fetchReport = async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        reportType: activeReport,
        ...filters,
      };
      const response = await reportService.queryReport(params);
      setReportData(response);
    } catch (err) {
      setError(err.message || 'Failed to generate institutional report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [activeReport]);

  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    fetchReport();
  };

  const handleResetFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      type: 'ALL',
      department: 'ALL',
      status: 'ALL',
      recyclerId: 'ALL',
    });
    fetchReport();
  };

  const handleExportCSV = () => {
    if (!reportData || !reportData.data || reportData.data.length === 0) return;
    const csvUrl = reportService.exportCSV({
      reportType: activeReport,
      ...filters,
    });
    window.open(csvUrl, '_blank');
  };

  const handlePrintPDF = () => {
    window.print();
  };

  return (
    <div className="reports-page-container space-y-6">
      {/* Institutional Letterhead Header (Visible on Screen & Print) */}
      <div className="report-letterhead-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-2xl">
              ♻️
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">
                E-Waste Chain-of-Custody Management System
              </h1>
              <p className="text-xs text-emerald-400 font-semibold uppercase tracking-wider">
                Official Institutional Compliance & Audit Report Engine
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-gray-300 font-mono">
              Generated: <strong className="text-white">{new Date().toLocaleString()}</strong>
            </div>
            <div className="text-xs text-gray-400">
              Officer: <strong>{user?.name}</strong> ({user?.role})
            </div>
          </div>
        </div>
      </div>

      {/* Report Type Selector Tabs */}
      <div className="report-tabs-bar no-print">
        {REPORT_TYPES.map((r) => {
          const IconComp = r.icon;
          const isActive = activeReport === r.id;
          return (
            <button
              key={r.id}
              onClick={() => setActiveReport(r.id)}
              className={`report-tab-btn ${isActive ? 'active' : ''}`}
            >
              <IconComp className="w-4 h-4 mr-1.5 inline" />
              <span>{r.label}</span>
            </button>
          );
        })}
      </div>

      {/* Multi-Parameter Filtering Panel */}
      <div className="report-filter-panel no-print">
        <form onSubmit={handleFilterSubmit} className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* Start Date */}
          <div className="filter-input-group">
            <label>Start Date</label>
            <input
              type="date"
              name="startDate"
              value={filters.startDate}
              onChange={handleFilterChange}
            />
          </div>

          {/* End Date */}
          <div className="filter-input-group">
            <label>End Date</label>
            <input
              type="date"
              name="endDate"
              value={filters.endDate}
              onChange={handleFilterChange}
            />
          </div>

          {/* Hardware Type */}
          <div className="filter-input-group">
            <label>Hardware Type</label>
            <select name="type" value={filters.type} onChange={handleFilterChange}>
              {ASSET_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {/* Status */}
          <div className="filter-input-group">
            <label>Asset Status</label>
            <select name="status" value={filters.status} onChange={handleFilterChange}>
              {ASSET_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Recycler */}
          <div className="filter-input-group">
            <label>Recycler Facility</label>
            <select name="recyclerId" value={filters.recyclerId} onChange={handleFilterChange}>
              <option value="ALL">All Recycler Facilities</option>
              {recyclersList.map((rec) => (
                <option key={rec._id} value={rec._id}>
                  {rec.companyName}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Action Buttons */}
          <div className="flex items-end gap-2">
            <button type="submit" className="btn-filter-apply flex-1">
              <Filter className="w-3.5 h-3.5 mr-1 inline" /> Apply Filter
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              className="btn-filter-reset"
              title="Reset Filters"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </div>

      {/* Export Toolbar & Report Summary Header */}
      <div className="flex items-center justify-between flex-wrap gap-3 no-print">
        <div className="report-summary-pill">
          <span className="text-emerald-400 font-bold mr-2">
            {REPORT_TYPES.find((r) => r.id === activeReport)?.label}
          </span>
          <span className="text-gray-300 font-mono">
            ({reportData?.count || 0} Records Found)
          </span>
        </div>

        <div className="export-buttons-group flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="btn-export csv"
            disabled={!reportData || !reportData.data || reportData.data.length === 0}
          >
            <Download className="w-4 h-4 mr-1.5 inline" /> Export CSV Spreadsheet
          </button>

          <button onClick={handlePrintPDF} className="btn-export pdf">
            <Printer className="w-4 h-4 mr-1.5 inline" /> Print / Export PDF Document
          </button>
        </div>
      </div>

      {/* Print Document Filter Summary Header (Print View Only) */}
      <div className="print-filter-summary hidden print:block text-xs my-2 p-2 border border-gray-400 rounded">
        <strong>Report Title:</strong> {REPORT_TYPES.find((r) => r.id === activeReport)?.label} |{' '}
        <strong>Date Range:</strong> {filters.startDate || 'Beginning'} to {filters.endDate || 'Present'} |{' '}
        <strong>Asset Type:</strong> {filters.type} | <strong>Status:</strong> {filters.status}
      </div>

      {/* Error Alert */}
      {error && (
        <div className="alert-error my-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Data Table */}
      {loading ? (
        <div className="loading-container p-12">
          <div className="spinner"></div>
          <p>Compiling database report ledger...</p>
        </div>
      ) : !reportData || reportData.data.length === 0 ? (
        <div className="empty-state-card my-4">
          <FileText className="w-12 h-12 text-gray-500 mb-2" />
          <h2>No Report Data Matches Selected Filters</h2>
          <p>Try adjusting date range or dropdown parameters.</p>
        </div>
      ) : (
        <div className="table-responsive-container report-table-frame">
          <table className="asset-table report-data-table">
            <thead>
              <tr>
                {reportData.columns.map((col) => (
                  <th key={col}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reportData.data.map((row, idx) => (
                <tr key={idx}>
                  {reportData.columns.map((col) => {
                    const val = row[col];
                    const isCode = col.includes('ID') || col.includes('Number') || col.includes('License');
                    const isStatus = col === 'Status' || col === 'Current Status';

                    return (
                      <td key={col}>
                        {isStatus ? (
                          <StatusBadge status={val} />
                        ) : isCode ? (
                          <code className="font-mono text-emerald-400 text-xs font-semibold">{val}</code>
                        ) : (
                          <span className="text-gray-200">{val}</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Printable Institutional Sign-off Footer (Print View Only) */}
      <div className="print-signature-footer hidden print:block mt-8 pt-4 border-t border-gray-400 text-xs">
        <div className="flex justify-between">
          <div>
            <p>Prepared By: __________________________</p>
            <p>Officer: {user?.name} ({user?.role})</p>
          </div>
          <div>
            <p>Institutional Verification Seal: __________________________</p>
            <p>CPCB E-Waste Compliance Officer</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;
