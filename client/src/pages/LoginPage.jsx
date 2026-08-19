import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getRoleHome } from '../App.jsx';
import {
  Lock, Mail, User as UserIcon, Building, Briefcase,
  Shield, RefreshCw, Cpu, Eye, EyeOff, AlertCircle,
  Recycle, ArrowRight, ShieldCheck, CheckCircle2,
} from 'lucide-react';

const LoginPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'MAINTENANCE_STAFF',
    department: 'Hardware IT',
    organizationName: '',
    organizationType: 'College',
    organizationId: '',
    companyName: '',
    companyId: '',
    recyclerId: '',
    phone: '',
  });

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setFormError('');
  };

  const handleQuickRoleSelect = (role, email, pass = '123456') => {
    setFormData({ ...formData, email, password: pass, role });
    setIsLogin(true);
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      let data;
      if (isLogin) {
        data = await login(formData.email, formData.password);
      } else {
        data = await register(formData);
      }
      navigate(getRoleHome(data?.user?.role));
    } catch (err) {
      setFormError(err.message || 'Authentication error occurred');
    } finally {
      setSubmitting(false);
    }
  };

  const trustPoints = [
    'CPCB Compliant Chain-of-Custody',
    'Role-Based Access Control',
    'Immutable Audit Trail',
    'Verified Recycler Network',
  ];

  return (
    <div className="login-page-container">
      <div className="login-glass-card">
        <div className="card-header">
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 0.85rem',
              boxShadow: '0 6px 16px rgba(5,150,105,0.35)',
            }}
            aria-hidden="true"
          >
            <Recycle style={{ width: '1.3rem', height: '1.3rem', color: '#ffffff' }} />
          </div>
          <div className="header-badge">
            <ShieldCheck style={{ width: '0.8rem', height: '0.8rem' }} aria-hidden="true" />
            Encrypted Chain-of-Custody Auth
          </div>
          <h1 className="header-title">
            {isLogin ? 'Welcome Back' : 'Create Account'}
          </h1>
          <p className="header-desc">
            {isLogin
              ? 'Sign in to access your institutional dashboard'
              : 'Register a new identity in the management network'}
          </p>
        </div>

        <div className="auth-tab-group" role="tablist">
          <button
            type="button"
            className={`tab-btn${isLogin ? ' active' : ''}`}
            onClick={() => { setIsLogin(true); setFormError(''); }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`tab-btn${!isLogin ? ' active' : ''}`}
            onClick={() => { setIsLogin(false); setFormError(''); }}
          >
            Register Account
          </button>
        </div>

        {formError && (
          <div className="alert-error" role="alert">
            <AlertCircle style={{ width: '1rem', height: '1rem', flexShrink: 0 }} aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          {!isLogin && (
            <div className="input-group">
              <label>Full Name</label>
              <div className="input-field-wrapper">
                <UserIcon className="input-icon" />
                <input
                  type="text"
                  name="name"
                  placeholder="e.g. Satyam Chaurasiya"
                  value={formData.name}
                  onChange={handleInputChange}
                  required={!isLogin}
                />
              </div>
            </div>
          )}

          <div className="input-group">
            <label>Email Address</label>
            <div className="input-field-wrapper">
              <Mail className="input-icon" />
              <input
                type="email"
                name="email"
                placeholder="user@ewaste-chain.org"
                value={formData.email}
                onChange={handleInputChange}
                required
              />
            </div>
          </div>

          <div className="input-group">
            <label>Password</label>
            <div className="input-field-wrapper">
              <Lock className="input-icon" />
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="••••••••••••"
                value={formData.password}
                onChange={handleInputChange}
                required
                minLength={5}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </div>

          {!isLogin && (
            <>
              <div className="input-group">
                <label>System Role</label>
                <div className="role-selector-grid">
                  {[
                    { id: 'ORGANIZATION_ADMIN', label: 'Org Admin', icon: Shield, desc: 'Register Organization' },
                    { id: 'MAINTENANCE_STAFF', label: 'Maintenance Staff', icon: Cpu, desc: 'Hardware IT' },
                    { id: 'RECYCLER_ADMIN', label: 'Recycler Admin', icon: RefreshCw, desc: 'Register Recycler' },
                    { id: 'RECYCLER_STAFF', label: 'Recycler Staff', icon: Briefcase, desc: 'Collector/Staff' },
                  ].map((roleItem) => (
                    <div
                      key={roleItem.id}
                      className={`role-option-card${formData.role === roleItem.id ? ' selected' : ''}`}
                      onClick={() => setFormData({ ...formData, role: roleItem.id })}
                    >
                      <roleItem.icon className="role-card-icon" />
                      <div className="role-card-name">{roleItem.label}</div>
                      <div className="role-card-desc">{roleItem.desc}</div>
                    </div>
                  ))}
                </div>
              </div>

              {formData.role === 'ORGANIZATION_ADMIN' && (
                <>
                  <div className="input-group">
                    <label>Organization Name</label>
                    <div className="input-field-wrapper">
                      <Building className="input-icon" />
                      <input type="text" name="organizationName" value={formData.organizationName} onChange={handleInputChange} required />
                    </div>
                  </div>
                  <div className="input-group">
                    <label>Organization Type</label>
                    <div className="input-field-wrapper">
                      <select style={{width:'100%', padding:'0.75rem', paddingLeft:'2rem'}} name="organizationType" value={formData.organizationType} onChange={handleInputChange}>
                        <option value="College">College</option>
                        <option value="School">School</option>
                        <option value="Company">Company</option>
                        <option value="Hospital">Hospital</option>
                        <option value="Government Office">Government Office</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {formData.role === 'MAINTENANCE_STAFF' && (
                <div className="input-group">
                  <label>Organization ID</label>
                  <div className="input-field-wrapper">
                    <input style={{paddingLeft:'1rem'}} type="text" name="organizationId" placeholder="e.g. CLG-001" value={formData.organizationId} onChange={handleInputChange} required />
                  </div>
                </div>
              )}

              {formData.role === 'RECYCLER_ADMIN' && (
                <div className="input-group">
                  <label>Company Name</label>
                  <div className="input-field-wrapper">
                    <Building className="input-icon" />
                    <input type="text" name="companyName" value={formData.companyName} onChange={handleInputChange} required />
                  </div>
                </div>
              )}

              {formData.role === 'RECYCLER_STAFF' && (
                <div className="input-group">
                  <label>Company ID</label>
                  <div className="input-field-wrapper">
                    <input
                      style={{ paddingLeft: '1rem' }}
                      type="text"
                      name="companyId"
                      placeholder="e.g. RCL-3649"
                      value={formData.companyId || formData.recyclerId}
                      onChange={(e) => {
                        setFormData({ ...formData, companyId: e.target.value, recyclerId: e.target.value });
                        setFormError('');
                      }}
                      required
                    />
                  </div>
                </div>
              )}
            </>
          )}

          <button type="submit" className="btn-primary-auth" disabled={submitting}>
            {submitting ? 'Processing...' : (isLogin ? 'Authenticate & Access Portal' : 'Register Account')}
          </button>
        </form>

        {isLogin && (
          <div className="demo-credentials-box">
            <p className="demo-title">⚡ Quick Demo Login Presets:</p>
            <div className="demo-buttons-grid">
              <button className="demo-btn" onClick={() => handleQuickRoleSelect('ORGANIZATION_ADMIN', 'admin@org.com')}>
                Org Admin
              </button>
              <button className="demo-btn" onClick={() => handleQuickRoleSelect('MAINTENANCE_STAFF', 'maint@org.com')}>
                Maint Staff
              </button>
              <button className="demo-btn" onClick={() => handleQuickRoleSelect('RECYCLER_ADMIN', 'admin@recycler.com')}>
                Recycler Admin
              </button>
              <button className="demo-btn" onClick={() => handleQuickRoleSelect('RECYCLER_STAFF', 'staff@recycler.com')}>
                Recycler Staff
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LoginPage;
