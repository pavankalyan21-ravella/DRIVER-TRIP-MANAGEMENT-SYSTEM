import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Phone,
  ShieldCheck,
  Truck,
  User as UserIcon,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getRelativeDate } from '../../data/seedData';
import { LicenseType, UserRole } from '../../types';
import {
  normalizePhone,
  validateMobileNumber,
  validateStrongPassword,
} from '../../utils/businessRules';

const ROLES: UserRole[] = ['Admin', 'Dispatcher', 'Fleet Manager', 'Driver'];

/**
 * Role-based Sign In & Sign Up screen:
 * - Existing users (Admin, Dispatcher, Fleet Manager, Driver) sign in by Username or Mobile Number + Password
 * - Unregistered users are prompted to Sign Up using their Mobile Number and a Strong Password
 *   (at least 4 digits, 2 letters, and 1 special character)
 */
export const LoginPage: React.FC = () => {
  const { dataset, login, registerUser } = useApp();
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');

  // Sign In state
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [offerSignupRedirect, setOfferSignupRedirect] = useState(false);

  // Sign Up state
  const [role, setRole] = useState<UserRole>('Driver');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignupPw, setShowSignupPw] = useState(false);
  const [licenseNo, setLicenseNo] = useState('');
  const [licenseType, setLicenseType] = useState<LicenseType>('Car');
  const [licenseExpiry, setLicenseExpiry] = useState(() => getRelativeDate(365));
  const [signupError, setSignupError] = useState<string | null>(null);

  const pwRules = useMemo(() => validateStrongPassword(signupPassword), [signupPassword]);
  const phoneCheck = useMemo(() => validateMobileNumber(phone), [phone]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setOfferSignupRedirect(false);

    if (!identifier.trim() || !loginPassword) {
      setLoginError('Please enter your username or mobile number and password.');
      return;
    }

    const res = login(identifier, loginPassword);
    if (!res.ok) {
      setLoginError(res.error || 'Authentication failed.');
      if (res.reason === 'not_found') {
        setOfferSignupRedirect(true);
      }
    }
  };

  const handleSwitchToSignup = () => {
    setAuthMode('signup');
    setSignupError(null);
    // Pre-fill mobile number if user typed digits in the login field
    const digits = normalizePhone(identifier);
    if (digits.length >= 7) {
      setPhone(identifier.trim());
    }
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError(null);

    if (!fullName.trim()) {
      setSignupError('Please enter your full name.');
      return;
    }
    if (!phoneCheck.valid) {
      setSignupError(phoneCheck.error || 'Please enter a valid mobile number.');
      return;
    }
    if (!pwRules.valid) {
      setSignupError(pwRules.error || 'Password does not meet strength requirements.');
      return;
    }
    if (signupPassword !== confirmPassword) {
      setSignupError('Passwords do not match.');
      return;
    }

    const res = registerUser({
      fullName,
      phone,
      username: username.trim() || undefined,
      password: signupPassword,
      role,
      licenseNo: role === 'Driver' ? licenseNo : undefined,
      licenseType: role === 'Driver' ? licenseType : undefined,
      licenseExpiry: role === 'Driver' ? licenseExpiry : undefined,
    });

    if (!res.ok) {
      setSignupError(res.error || 'Could not create account.');
    }
  };

  const handleQuickLogin = (demoUsername: string, demoPassword: string) => {
    setAuthMode('login');
    setIdentifier(demoUsername);
    setLoginPassword(demoPassword);
    setLoginError(null);
    setOfferSignupRedirect(false);
    login(demoUsername, demoPassword);
  };

  const [bgFailed, setBgFailed] = useState(false);

  return (
    <div className="relative min-h-screen bg-slate-950 flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8 overflow-hidden">
      {/* Full-bleed transport interchange background with fallback */}
      {!bgFailed && (
        <img
          src="/src/assets/images/fleet_dispatch_backdrop_1795443909837.jpg"
          alt="Urban highway interchange and transport hub at twilight"
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          className="fixed inset-0 w-full h-full object-cover scale-[1.01] pointer-events-none select-none"
        />
      )}
      {/* Measured contrast scrim + architectural coordinate grid */}
      <div className="fixed inset-0 bg-gradient-to-br from-slate-950/90 via-slate-900/80 to-slate-950/92 pointer-events-none" />
      <div className="fixed inset-0 bg-route-grid pointer-events-none" />

      <div className="relative z-10 max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left column: Sign In / Sign Up Card */}
        <div className="lg:col-span-6 bg-white/95 backdrop-blur-md border border-white/25 rounded-2xl shadow-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                  Driver Trip Assignment System
                </h1>
                <p className="text-xs text-slate-500">
                  Fleet Dispatch & Conflict-Free Scheduling
                </p>
              </div>
            </div>

            {/* Auth Mode Switcher */}
            <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg border border-slate-200 mb-6">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setLoginError(null);
                }}
                className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  authMode === 'login'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Existing User Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signup');
                  setSignupError(null);
                }}
                className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  authMode === 'signup'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                New User Sign Up
              </button>
            </div>

            {authMode === 'login' ? (
              <>
                <div className="mb-5">
                  <h2 className="text-lg font-semibold text-slate-900">Sign in to your account</h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Existing Admin, Dispatcher, Fleet Manager, or Driver users can sign in using
                    their username or mobile number.
                  </p>
                </div>

                {loginError && (
                  <div
                    role="alert"
                    className="mb-5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm space-y-2.5"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                      <span>{loginError}</span>
                    </div>
                    {offerSignupRedirect && (
                      <button
                        type="button"
                        onClick={handleSwitchToSignup}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-md hover:bg-slate-800 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Create New Account with Mobile Number</span>
                      </button>
                    )}
                  </div>
                )}

                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="login-identifier"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Username or Mobile Number
                    </label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-identifier"
                        type="text"
                        autoComplete="username"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="e.g. dispatcher or 9876500002"
                        className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-password"
                        type={showLoginPw ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter password"
                        className="w-full pl-9 pr-10 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPw((v) => !v)}
                        aria-label={showLoginPw ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                      >
                        {showLoginPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <span>Sign In</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                <p className="text-xs text-slate-600 mt-4 text-center">
                  Don&apos;t have an account yet?{' '}
                  <button
                    type="button"
                    onClick={handleSwitchToSignup}
                    className="font-semibold text-slate-900 underline underline-offset-2 hover:text-slate-700 cursor-pointer"
                  >
                    Sign up using your mobile number
                  </button>
                </p>
              </>
            ) : (
              <>
                <div className="mb-4">
                  <h2 className="text-lg font-semibold text-slate-900">
                    Sign up with Mobile Number
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Register as Admin, Dispatcher, Fleet Manager, or Driver. Passwords must include
                    at least 4 digits, 2 letters, and 1 special character.
                  </p>
                </div>

                {signupError && (
                  <div
                    role="alert"
                    className="mb-4 flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                    <span>{signupError}</span>
                  </div>
                )}

                <form onSubmit={handleSignupSubmit} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Select Role
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {ROLES.map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setRole(r)}
                          className={`px-2 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                            role === r
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Mobile Number
                      </label>
                      <div className="relative">
                        <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="10–15 digits"
                          className="w-full pl-8 pr-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Username (Optional — auto-created if blank)
                    </label>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="e.g. ravi_driver"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  {role === 'Driver' && (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
                      <p className="text-xs font-semibold text-slate-800">
                        Driver License Details (Required for Trip Assignment)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            License No.
                          </label>
                          <input
                            type="text"
                            value={licenseNo}
                            onChange={(e) => setLicenseNo(e.target.value)}
                            placeholder="DL-901245"
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md font-mono bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            License Type
                          </label>
                          <select
                            value={licenseType}
                            onChange={(e) => setLicenseType(e.target.value as LicenseType)}
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                          >
                            <option value="Car">Car (Sedan/SUV)</option>
                            <option value="Van">Van</option>
                            <option value="Bus">Bus</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            Expiry Date
                          </label>
                          <input
                            type="date"
                            value={licenseExpiry}
                            onChange={(e) => setLicenseExpiry(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md tabular-nums bg-white"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Strong Password
                      </label>
                      <div className="relative">
                        <input
                          type={showSignupPw ? 'text' : 'password'}
                          value={signupPassword}
                          onChange={(e) => setSignupPassword(e.target.value)}
                          placeholder="e.g. Fleet@2026"
                          className="w-full pl-3 pr-9 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() => setShowSignupPw((v) => !v)}
                          aria-label={showSignupPw ? 'Hide password' : 'Show password'}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                        >
                          {showSignupPw ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Confirm Password
                      </label>
                      <input
                        type={showSignupPw ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                    </div>
                  </div>

                  {/* Real-time Strong Password Checklist */}
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                      <ShieldCheck className="w-3.5 h-3.5 text-slate-600" />
                      <span>Password Strength Rules</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                      <div
                        className={`flex items-center gap-1.5 tabular-nums ${
                          pwRules.hasFourDigits ? 'text-emerald-700 font-medium' : 'text-slate-500'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>4+ digits ({pwRules.digitCount}/4)</span>
                      </div>
                      <div
                        className={`flex items-center gap-1.5 tabular-nums ${
                          pwRules.hasTwoLetters ? 'text-emerald-700 font-medium' : 'text-slate-500'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>2+ letters ({pwRules.letterCount}/2)</span>
                      </div>
                      <div
                        className={`flex items-center gap-1.5 tabular-nums ${
                          pwRules.hasSpecialChar ? 'text-emerald-700 font-medium' : 'text-slate-500'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>1+ symbol ({pwRules.specialCount}/1)</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Create {role} Account & Sign In</span>
                  </button>
                </form>

                <p className="text-xs text-slate-600 mt-4 text-center">
                  Already registered?{' '}
                  <button
                    type="button"
                    onClick={() => setAuthMode('login')}
                    className="font-semibold text-slate-900 underline underline-offset-2 hover:text-slate-700 cursor-pointer"
                  >
                    Sign in with existing credentials
                  </button>
                </p>
              </>
            )}
          </div>

          <p className="text-xs text-slate-500 mt-6 pt-4 border-t border-slate-100">
            All user accounts and trip records persist locally in browser storage. Role permissions
            enforce page and action boundaries.
          </p>
        </div>

        {/* Right column: Existing / Seeded Accounts Directory */}
        <div className="lg:col-span-6 bg-white/95 backdrop-blur-md border border-white/25 rounded-2xl shadow-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Existing Accounts ({dataset.users.length})
            </h2>
            <p className="text-sm text-slate-600 mt-1 mb-5">
              Sign in with username or mobile number, or click any row for instant access. Newly
              signed-up users appear here automatically.
            </p>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden max-h-[430px] overflow-y-auto">
              {dataset.users.map((user) => (
                <div
                  key={user.id}
                  className="p-3.5 bg-white hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {user.role}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs text-slate-600 truncate">{user.fullName}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 text-xs font-mono text-slate-600">
                      <span>user: {user.username}</span>
                      {user.phone && <span>mob: {user.phone}</span>}
                      <span>pass: {user.password}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleQuickLogin(user.username, user.password)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Sign In
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs text-slate-600">
            <div>
              <span className="font-semibold text-slate-900 block">Strong Password Policy</span>
              Enforces at least 4 digits, 2 letters, and 1 special character on every new sign-up.
            </div>
            <div>
              <span className="font-semibold text-slate-900 block">Zero Double-Booking</span>
              Validates driver availability, license expiry, vehicle type, and time overlaps.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
