import { ArrowLeft, Briefcase, KeyRound, UserCheck } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type { AppRoute } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { UserRole } from '../types/index';
import { validateLoginForm, validateRegistrationForm } from '../utils/validation';

interface AuthPagesProps {
  mode: 'login' | 'register' | 'forgot-password';
  defaultRole?: UserRole;
  notice?: string;
  onNavigate: (route: AppRoute) => void;
}

export function AuthPages({ mode, defaultRole = 'seeker', notice, onNavigate }: AuthPagesProps) {
  const { login, register } = useAuth();

  // Login State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginErrors, setLoginErrors] = useState<Record<string, string>>({});

  // Register State
  const [role, setRole] = useState<UserRole>(defaultRole);
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regCompany, setRegCompany] = useState('');
  const [regLocation, setRegLocation] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});

  // Forgot Password State
  const [resetEmail, setResetEmail] = useState('');
  const [resetCodeInput, setResetCodeInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [demoCodeDisplay, setDemoCodeDisplay] = useState('');
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');

  const [serverError, setServerError] = useState('');
  const [serverSuccess, setServerSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setRole(defaultRole);
    setServerError('');
    setServerSuccess('');
    setLoginErrors({});
    setRegErrors({});
  }, [mode, defaultRole]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    const validation = validateLoginForm(loginEmail, loginPassword);
    if (!validation.valid) {
      setLoginErrors(validation.errors);
      return;
    }
    setLoginErrors({});
    setSubmitting(true);
    try {
      const signedInUser = await login(loginEmail, loginPassword);
      onNavigate(
        signedInUser.role === 'recruiter'
          ? { page: 'recruiter-dashboard' }
          : { page: 'seeker-dashboard' }
      );
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoSignIn = async (demoEmail: string) => {
    setServerError('');
    setLoginErrors({});
    setSubmitting(true);
    try {
      const signedInUser = await login(demoEmail, 'DemoPass123!');
      onNavigate(
        signedInUser.role === 'recruiter'
          ? { page: 'recruiter-dashboard' }
          : { page: 'seeker-dashboard' }
      );
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Demo sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    const validation = validateRegistrationForm({
      name: regName,
      email: regEmail,
      password: regPassword,
      confirmPassword: regConfirm,
      role,
      companyName: regCompany,
    });
    if (!validation.valid) {
      setRegErrors(validation.errors);
      return;
    }
    setRegErrors({});
    setSubmitting(true);
    try {
      const createdUser = await register({
        name: regName,
        email: regEmail,
        password: regPassword,
        confirmPassword: regConfirm,
        role,
        companyName: role === 'recruiter' ? regCompany : undefined,
        location: regLocation,
      });
      onNavigate(
        createdUser.role === 'recruiter'
          ? { page: 'recruiter-dashboard' }
          : { page: 'seeker-dashboard' }
      );
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    setServerSuccess('');
    setSubmitting(true);
    try {
      const res = await api.forgotPassword(resetEmail);
      setServerSuccess(res.message);
      if (res.demoResetCode) {
        setDemoCodeDisplay(res.demoResetCode);
      }
      setResetStep('confirm');
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to send verification code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    setServerSuccess('');
    setSubmitting(true);
    try {
      const res = await api.resetPassword({
        email: resetEmail,
        resetCode: resetCodeInput,
        newPassword,
      });
      setServerSuccess(res.message);
      setResetStep('request');
      setDemoCodeDisplay('');
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-4rem)] py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        {notice && mode === 'login' && (
          <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 text-sm text-blue-900">
            {notice}
          </div>
        )}

        {serverError && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
            {serverError}
          </div>
        )}

        {serverSuccess && (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
            {serverSuccess}
          </div>
        )}

        {/* LOGIN VIEW */}
        {mode === 'login' && (
          <>
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-bold text-slate-900">Sign In to CareerConnect</h1>
              <p className="text-sm text-slate-600">
                Access your job seeker applications or recruiter hiring workspace.
              </p>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label htmlFor="login-email" className="block text-sm font-medium text-slate-800">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                {loginErrors.email && <p className="text-xs text-red-600">{loginErrors.email}</p>}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="login-password" className="block text-sm font-medium text-slate-800">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'forgot-password' })}
                    className="text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  id="login-password"
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                {loginErrors.password && (
                  <p className="text-xs text-red-600">{loginErrors.password}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Signing In...' : 'Sign In'}
              </button>
            </form>

            {/* Quick Demo Account Access */}
            <div className="pt-4 border-t border-slate-200 space-y-2.5">
              <p className="text-xs font-semibold text-slate-500">Quick Demo Access</p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemoSignIn('alex.chen@careerconnect.demo')}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
                >
                  Demo Job Seeker
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemoSignIn('sarah.miller@careerconnect.demo')}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
                >
                  Demo Recruiter
                </button>
              </div>
            </div>

            <div className="pt-2 text-center text-sm text-slate-600">
              New to CareerConnect?{' '}
              <button
                type="button"
                onClick={() => onNavigate({ page: 'register', defaultRole: 'seeker' })}
                className="font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
              >
                Create an account
              </button>
            </div>
          </>
        )}

        {/* REGISTER VIEW */}
        {mode === 'register' && (
          <>
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-bold text-slate-900">Create Account</h1>
              <p className="text-sm text-slate-600">
                Choose your account type to get started on CareerConnect.
              </p>
            </div>

            {/* Separate Registration Switch for Job Seeker vs Recruiter */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-slate-100" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={role === 'seeker'}
                onClick={() => setRole('seeker')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  role === 'seeker'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserCheck className="w-4 h-4" aria-hidden="true" />
                Job Seeker
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={role === 'recruiter'}
                onClick={() => setRole('recruiter')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  role === 'recruiter'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Briefcase className="w-4 h-4" aria-hidden="true" />
                Recruiter
              </button>
            </div>

            <form onSubmit={handleRegisterSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label htmlFor="reg-name" className="block text-sm font-medium text-slate-800">
                  Full Name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Jordan Taylor"
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                {regErrors.name && <p className="text-xs text-red-600">{regErrors.name}</p>}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-email" className="block text-sm font-medium text-slate-800">
                  Email Address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="jordan@example.com"
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                {regErrors.email && <p className="text-xs text-red-600">{regErrors.email}</p>}
              </div>

              {role === 'recruiter' && (
                <div className="space-y-1.5">
                  <label htmlFor="reg-company" className="block text-sm font-medium text-slate-800">
                    Company Name
                  </label>
                  <input
                    id="reg-company"
                    type="text"
                    value={regCompany}
                    onChange={(e) => setRegCompany(e.target.value)}
                    placeholder="Acme Technologies"
                    className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  {regErrors.companyName && (
                    <p className="text-xs text-red-600">{regErrors.companyName}</p>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="reg-location" className="block text-sm font-medium text-slate-800">
                  Location
                </label>
                <input
                  id="reg-location"
                  type="text"
                  value={regLocation}
                  onChange={(e) => setRegLocation(e.target.value)}
                  placeholder="City, State or Remote"
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="reg-password" className="block text-sm font-medium text-slate-800">
                    Password
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Min. 8 chars"
                    className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  {regErrors.password && (
                    <p className="text-xs text-red-600">{regErrors.password}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reg-confirm" className="block text-sm font-medium text-slate-800">
                    Confirm
                  </label>
                  <input
                    id="reg-confirm"
                    type="password"
                    value={regConfirm}
                    onChange={(e) => setRegConfirm(e.target.value)}
                    placeholder="Repeat password"
                    className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  {regErrors.confirmPassword && (
                    <p className="text-xs text-red-600">{regErrors.confirmPassword}</p>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting
                  ? 'Creating Account...'
                  : role === 'recruiter'
                    ? 'Register as Recruiter'
                    : 'Register as Job Seeker'}
              </button>
            </form>

            <div className="pt-2 text-center text-sm text-slate-600">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => onNavigate({ page: 'login' })}
                className="font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
              >
                Sign In
              </button>
            </div>
          </>
        )}

        {/* FORGOT PASSWORD VIEW */}
        {mode === 'forgot-password' && (
          <>
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'login' })}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-700 mb-2 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Back to Sign In
              </button>
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-blue-700" aria-hidden="true" />
                <h1 className="font-display text-2xl font-bold text-slate-900">Reset Password</h1>
              </div>
              <p className="text-sm text-slate-600">
                Enter your account email to generate a 6-digit password reset code.
              </p>
            </div>

            {resetStep === 'request' ? (
              <form onSubmit={handleForgotRequest} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="reset-email" className="block text-sm font-medium text-slate-800">
                    Account Email
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {submitting ? 'Generating Code...' : 'Send Verification Code'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleForgotConfirm} className="space-y-4">
                {demoCodeDisplay && (
                  <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900">
                    Verification code: <span className="font-mono font-bold">{demoCodeDisplay}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="reset-code" className="block text-sm font-medium text-slate-800">
                    6-Digit Verification Code
                  </label>
                  <input
                    id="reset-code"
                    type="text"
                    required
                    value={resetCodeInput}
                    onChange={(e) => setResetCodeInput(e.target.value)}
                    placeholder="123456"
                    className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reset-new-pass" className="block text-sm font-medium text-slate-800">
                    New Password
                  </label>
                  <input
                    id="reset-new-pass"
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {submitting ? 'Updating Password...' : 'Update Password'}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
