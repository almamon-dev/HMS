import { Input } from '../common/Input';
import {
  ArrowRight,
  Lock,
  Stethoscope,
} from 'lucide-react';
import React, { useState } from 'react';
import { PortalFormLayout } from './PortalFormLayout';
import { ROLES_DATA, RoleCard } from '../../data/rolesData';

interface LoginPageProps {
  initialEmail?: string;
  initialRoleId?: string;
  authNotice?: string;
  onBack: () => void;
  onLoginSuccess: (card: RoleCard, token?: string) => void;
}

interface QuickDemoRoleButton {
  roleId: string;
  label: string;
  bgClass: string;
}

const QUICK_DEMO_BUTTONS: QuickDemoRoleButton[] = [
  {
    roleId: 'superadmin',
    label: 'Super Admin',
    bgClass: 'bg-[#0277a8] hover:bg-[#01648e]',
  },
  {
    roleId: 'admin',
    label: 'Admin',
    bgClass: 'bg-[#12b5cf] hover:bg-[#0ea0b8]',
  },
  {
    roleId: 'doctor',
    label: 'Doctor',
    bgClass: 'bg-[#8f9195] hover:bg-[#7b7d81]',
  },
  {
    roleId: 'pharmacist',
    label: 'Pharmacist',
    bgClass: 'bg-[#8f9195] hover:bg-[#7b7d81]',
  },
  {
    roleId: 'pathologist',
    label: 'Pathologist',
    bgClass: 'bg-[#de1c5a] hover:bg-[#c5174f]',
  },
  {
    roleId: 'radiologist',
    label: 'Radiologist',
    bgClass: 'bg-[#4a9c46] hover:bg-[#3d833a]',
  },
  {
    roleId: 'accountant',
    label: 'Accountant',
    bgClass: 'bg-[#0090a8] hover:bg-[#007a8f]',
  },
  {
    roleId: 'receptionist',
    label: 'Receptionist',
    bgClass: 'bg-[#0277a8] hover:bg-[#01648e]',
  },
  {
    roleId: 'nurse',
    label: 'Nurse',
    bgClass: 'bg-[#12b5cf] hover:bg-[#0ea0b8]',
  },
];

/**
 * Standalone split-screen portal login view matching the CareerDirect layout:
 * institutional brand showcase panel on the left and sign-in form with a
 * 3x3 QUICK DEMO LOGIN role matrix on the right.
 */
export const LoginPage: React.FC<LoginPageProps> = ({
  initialEmail = '',
  initialRoleId = '',
  authNotice,
  onBack,
  onLoginSuccess,
}) => {
  const [email, setEmail] = useState<string>(initialEmail);
  const [password, setPassword] = useState<string>('');
  const [rememberMe, setRememberMe] = useState<boolean>(true);
  const [showResetHelp, setShowResetHelp] = useState<boolean>(false);
  const [selectedDemoRoleId, setSelectedDemoRoleId] = useState<string>(initialRoleId);
  const [formError, setFormError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  React.useEffect(() => {
    if (initialRoleId && !initialEmail) {
      handlePrefillDemoRole(initialRoleId);
    }
  }, [initialRoleId, initialEmail]);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setFormError('Please enter your hospital portal email address.');
      return;
    }
    if (password.trim().length < 4) {
      setFormError('Please enter a password (at least 4 characters).');
      return;
    }

    const matchedRole = ROLES_DATA.find(
      (role) => role.email && role.email.toLowerCase() === normalizedEmail
    );

    setIsSubmitting(true);
    setFormError('');

    // 1. Try real Laravel backend API
    try {
      const apiBase =
        import.meta.env.VITE_API_BASE_URL || 'http://localhost:8005/api';
      const response = await fetch(`${apiBase}/v1/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          email: normalizedEmail,
          password,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.user) {
          const roleFromApi = ROLES_DATA.find((r) => r.id === data.user.role) || matchedRole;
          if (roleFromApi) {
            setIsSubmitting(false);
            onLoginSuccess({ ...roleFromApi, email: data.user.email }, data.token);
            return;
          }
        }
      } else {
        const errJson = await response.json().catch(() => null);
        // Only abort for explicit Hospital API auth rejection (which always sets `success: false`).
        // If another service occupies the port or returns 404/non-Hospital errors, fall through to demo accounts.
        if (
          errJson &&
          typeof errJson.success === 'boolean' &&
          errJson.success === false &&
          errJson.message
        ) {
          setFormError(errJson.message);
          setIsSubmitting(false);
          return;
        }
      }
    } catch {
      // Backend not running / offline - fall back to demo accounts
    } finally {
      setIsSubmitting(false);
    }

    // 2. Demo fallback
    if (!matchedRole) {
      setFormError(
        'Unrecognized email. Use a portal email (e.g. superadmin@hospital.local) or click a Quick Demo Login button below.'
      );
      return;
    }

    setFormError('');
    onLoginSuccess(matchedRole);
  };

  const handlePrefillDemoRole = (roleId: string) => {
    const matched = ROLES_DATA.find((role) => role.id === roleId);
    if (!matched) return;
    setEmail(matched.email || `${matched.id}@hospital.local`);
    setPassword('password123');
    setSelectedDemoRoleId(matched.id);
    setFormError('');
  };

  return (
    <PortalFormLayout onBack={onBack}>
      {/* Login Heading */}
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Portal Sign In
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Sign in with your institutional account or choose a demo role
          below.
        </p>
      </div>

      {/* Auth Notice Banner */}
      {authNotice && (
        <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-[4px] text-xs text-amber-900 flex items-start gap-2.5 shadow-xs">
          <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-amber-950">Access Restricted</p>
            <p className="text-[11.5px] text-amber-800 mt-0.5">{authNotice}</p>
          </div>
        </div>
      )}

      {/* Standard Sign-In Form */}
      <form onSubmit={handleFormSubmit} className="space-y-4">
        <Input id="login-email" label="Email Address *" type="email" required
          placeholder="superadmin@hospital.local" value={email} onChange={(e) => {
            setEmail(e.target.value);
            setSelectedDemoRoleId('');
            setFormError('');
          }} />
        <Input id="login-password" label="Password *" type="password" required
          placeholder="Enter password" value={password} onChange={(e) => {
            setPassword(e.target.value);
            setFormError('');
          }} />

        <div className="flex items-center justify-between text-xs">
          <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-3.5 h-3.5 rounded-sm border-slate-300 text-[#006a4e] focus:ring-[#0094b6]"
            />
            <span>Remember me</span>
          </label>

          <button
            type="button"
            onClick={() => setShowResetHelp((prev) => !prev)}
            className="font-semibold text-[#0094b6] hover:underline cursor-pointer"
          >
            Forgot password?
          </button>
        </div>

        {showResetHelp && (
          <p className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-[3px] px-3 py-2">
            Contact the Superadmin IT Desk (Ext. 101) for password reset, or
            click any role under Quick Demo Login.
          </p>
        )}

        {formError && (
          <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-[3px] px-3 py-2">
            {formError}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-11 px-5 rounded-[3px] bg-[#006a4e] hover:bg-[#00553e] disabled:opacity-70 text-white text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>{isSubmitting ? 'Signing in...' : 'Sign In'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        {selectedDemoRoleId === 'doctor' && (
          <div className="pt-1 text-center">
            <a
              href="/doctors/register"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0c2e4b] hover:text-[#006a4e] hover:underline cursor-pointer"
            >
              <Stethoscope className="w-3.5 h-3.5" />
              <span>New Doctor? Create Doctor Account</span>
            </a>
          </div>
        )}
      </form>

      {/* QUICK DEMO LOGIN 3x3 Grid */}
      <div className="pt-5 border-t border-slate-200 space-y-3.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-600">
            Quick Demo Login
          </span>
          <span className="text-xs font-medium text-[#006a4e]">
            {selectedDemoRoleId
              ? `Filled: ${ROLES_DATA.find((r) => r.id === selectedDemoRoleId)?.title
              }`
              : 'Click a role to auto-fill'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {QUICK_DEMO_BUTTONS.map((btn) => {
            const isSelected = selectedDemoRoleId === btn.roleId;
            return (
              <button
                key={btn.roleId}
                type="button"
                onClick={() => handlePrefillDemoRole(btn.roleId)}
                className={`h-10 px-2.5 rounded-[3px] text-white text-xs sm:text-[13px] font-bold transition-all flex items-center justify-center truncate cursor-pointer ${btn.bgClass} ${isSelected ? 'ring-2 ring-offset-1 ring-slate-900/40' : ''
                  }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>

        <div className="pt-2 flex items-center justify-between text-xs text-slate-500">
          <button
            type="button"
            onClick={() => handlePrefillDemoRole('patient')}
            className={`font-semibold hover:underline cursor-pointer ${selectedDemoRoleId === 'patient'
              ? 'text-[#0094b6] underline'
              : 'text-[#006a4e]'
              }`}
          >
            Fill Patient Portal Credentials
          </button>
          <button
            type="button"
            onClick={onBack}
            className="font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            Public Website
          </button>
        </div>
      </div>
    </PortalFormLayout>
  );
};

export default LoginPage;
