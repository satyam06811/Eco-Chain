import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';
import { ShieldAlert, Users, Building, RefreshCw, CheckCircle, XCircle } from 'lucide-react';

const ControllerDashboardPage = () => {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState(null);
  const [recyclers, setRecyclers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const statsRes = await api.get('/controller/dashboard');
        const recyclersRes = await api.get('/controller/recyclers');
        
        setStats(statsRes?.data || statsRes);
        setRecyclers(Array.isArray(recyclersRes?.data) ? recyclersRes.data : Array.isArray(recyclersRes) ? recyclersRes : []);
      } catch (error) {
        console.error('Failed to fetch controller data', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchDashboardData();
  }, []);

  const handleVerify = async (id, status) => {
    try {
      await api.put(`/controller/recyclers/${id}/verify`, { status });
      // Update local state
      setRecyclers(recyclers.map(r => r._id === id ? { ...r, verificationStatus: status } : r));
    } catch (error) {
      console.error('Failed to verify recycler', error);
      alert('Verification failed');
    }
  };

  if (loading) return <div style={{ color: 'white', padding: '2rem' }}>Loading Controller Data...</div>;

  return (
    <div style={{ backgroundColor: '#0f172a', minHeight: '100vh', color: '#f8fafc', padding: '2rem' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', borderBottom: '1px solid #334155', paddingBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <ShieldAlert style={{ color: '#ef4444', width: '2rem', height: '2rem' }} />
          <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold', margin: 0 }}>Controller Panel</h1>
        </div>
        <button 
          onClick={logout}
          style={{ background: 'transparent', color: '#ef4444', border: '1px solid #ef4444', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer' }}
        >
          End Session
        </button>
      </header>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <StatCard title="Total Users" value={stats?.totalUsers || 0} icon={Users} color="#3b82f6" />
        <StatCard title="Organizations" value={stats?.organizations || 0} icon={Building} color="#10b981" />
        <StatCard title="Total Recyclers" value={stats?.recyclersTotal || 0} icon={RefreshCw} color="#8b5cf6" />
        <StatCard title="Pending Verifications" value={stats?.recyclersPending || 0} icon={ShieldAlert} color="#f59e0b" />
      </div>

      <div style={{ background: '#1e293b', borderRadius: '8px', padding: '1.5rem' }}>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem', borderBottom: '1px solid #334155', paddingBottom: '0.5rem' }}>Recycler Verifications</h2>
        
        {recyclers.length === 0 ? (
          <p style={{ color: '#94a3b8' }}>No recyclers registered yet.</p>
        ) : (
          <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ color: '#94a3b8', borderBottom: '1px solid #334155' }}>
                <th style={{ padding: '0.75rem 0' }}>Recycler ID</th>
                <th style={{ padding: '0.75rem 0' }}>Company Name</th>
                <th style={{ padding: '0.75rem 0' }}>Admin Email</th>
                <th style={{ padding: '0.75rem 0' }}>Status</th>
                <th style={{ padding: '0.75rem 0' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {recyclers.map(r => (
                <tr key={r._id} style={{ borderBottom: '1px solid #334155' }}>
                  <td style={{ padding: '1rem 0', fontWeight: 'bold' }}>{r.recyclerId}</td>
                  <td style={{ padding: '1rem 0' }}>{r.companyName}</td>
                  <td style={{ padding: '1rem 0' }}>{r.user?.email}</td>
                  <td style={{ padding: '1rem 0' }}>
                    <span style={{ 
                      padding: '0.25rem 0.5rem', 
                      borderRadius: '999px', 
                      fontSize: '0.75rem',
                      background: r.verificationStatus === 'VERIFIED' ? '#065f46' : r.verificationStatus === 'PENDING' ? '#92400e' : '#7f1d1d',
                      color: r.verificationStatus === 'VERIFIED' ? '#34d399' : r.verificationStatus === 'PENDING' ? '#fbbf24' : '#f87171'
                    }}>
                      {r.verificationStatus}
                    </span>
                  </td>
                  <td style={{ padding: '1rem 0', display: 'flex', gap: '0.5rem' }}>
                    {r.verificationStatus === 'PENDING' && (
                      <>
                        <button onClick={() => handleVerify(r._id, 'VERIFIED')} style={{ background: '#10b981', color: 'white', border: 'none', padding: '0.4rem 0.75rem', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <CheckCircle size={14} /> Approve
                        </button>
                        <button onClick={() => handleVerify(r._id, 'REJECTED')} style={{ background: '#ef4444', color: 'white', border: 'none', padding: '0.4rem 0.75rem', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <XCircle size={14} /> Reject
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon: Icon, color }) => (
  <div style={{ background: '#1e293b', padding: '1.5rem', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '1rem' }}>
    <div style={{ background: `${color}20`, padding: '1rem', borderRadius: '8px' }}>
      <Icon style={{ color, width: '1.5rem', height: '1.5rem' }} />
    </div>
    <div>
      <p style={{ margin: 0, color: '#94a3b8', fontSize: '0.875rem' }}>{title}</p>
      <p style={{ margin: 0, fontSize: '1.5rem', fontWeight: 'bold' }}>{value}</p>
    </div>
  </div>
);

export default ControllerDashboardPage;
