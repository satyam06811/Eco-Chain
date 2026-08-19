import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Lock, Mail, ShieldAlert } from 'lucide-react';

const ControllerLoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { loginController } = useAuth(); // Need to add loginController to AuthContext
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await loginController(email, password);
      navigate('/controller/dashboard');
    } catch (err) {
      setError(err.message || 'Controller authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', height: '100vh', justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' }}>
      <div style={{ background: '#1e293b', padding: '3rem', borderRadius: '12px', width: '100%', maxWidth: '400px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <ShieldAlert style={{ width: '3rem', height: '3rem', color: '#ef4444', marginBottom: '1rem' }} />
          <h1 style={{ color: '#f8fafc', fontSize: '1.5rem', fontWeight: 'bold' }}>Controller Portal</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>Restricted System Access</p>
        </div>
        
        {error && <div style={{ background: '#7f1d1d', color: '#fecaca', padding: '0.75rem', borderRadius: '6px', marginBottom: '1.5rem', fontSize: '0.875rem' }}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', color: '#cbd5e1', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Controller Email</label>
            <div style={{ position: 'relative' }}>
              <Mail style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b', width: '1.25rem', height: '1.25rem' }} />
              <input 
                type="email" 
                value={email} 
                onChange={e => setEmail(e.target.value)} 
                required 
                style={{ width: '100%', padding: '0.75rem 0.75rem 0.75rem 2.75rem', background: '#0f172a', border: '1px solid #334155', color: 'white', borderRadius: '6px' }} 
              />
            </div>
          </div>

          <div style={{ marginBottom: '2rem' }}>
            <label style={{ display: 'block', color: '#cbd5e1', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Passphrase</label>
            <div style={{ position: 'relative' }}>
              <Lock style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b', width: '1.25rem', height: '1.25rem' }} />
              <input 
                type="password" 
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                required 
                style={{ width: '100%', padding: '0.75rem 0.75rem 0.75rem 2.75rem', background: '#0f172a', border: '1px solid #334155', color: 'white', borderRadius: '6px' }} 
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            style={{ width: '100%', padding: '0.875rem', background: '#ef4444', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: loading ? 'not-allowed' : 'pointer' }}
          >
            {loading ? 'Authenticating...' : 'Authorize Access'}
          </button>

          <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid #334155', textAlign: 'center' }}>
            <button
              type="button"
              onClick={() => {
                setEmail('controller@ewastetrack.gov.in');
                setPassword('Controller#2026');
              }}
              style={{ background: 'transparent', border: '1px dashed #475569', color: '#94a3b8', padding: '0.4rem 0.8rem', borderRadius: '6px', fontSize: '0.75rem', cursor: 'pointer', transition: 'all 0.2s ease' }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#ef4444'; e.currentTarget.style.color = '#f87171'; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#475569'; e.currentTarget.style.color = '#94a3b8'; }}
            >
              Fill Controller Credentials
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ControllerLoginPage;
