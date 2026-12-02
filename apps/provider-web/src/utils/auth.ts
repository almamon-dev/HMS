import { RoleCard, ROLES_DATA } from '../data/rolesData';

export interface AuthSession {
  role: RoleCard;
  email: string;
  token: string;
  loginAt: number;
}

export const AUTH_STORAGE_KEY = 'green_hospital_auth_session';

/**
 * Retrieves the currently authenticated session from localStorage.
 * Validates that the session data is intact and corresponds to an active role.
 */
export const getAuthSession = (): AuthSession | null => {
  try {
    const raw = sessionStorage.getItem(AUTH_STORAGE_KEY) ?? localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const session: AuthSession = JSON.parse(raw);
    if (!session || !session.role || !session.token) {
      clearAuthSession();
      return null;
    }
    // Sync with the master role definitions
    const matched = ROLES_DATA.find((r) => r.id === session.role.id);
    if (!matched) {
      clearAuthSession();
      return null;
    }
    return {
      ...session,
      role: { ...matched, email: session.email },
    };
  } catch (err) {
    console.error('Error reading auth session:', err);
    clearAuthSession();
    return null;
  }
};

/**
 * Saves an authenticated session to localStorage.
 */
export const saveAuthSession = (
  role: RoleCard,
  email: string,
  token: string,
  remember = true
): AuthSession => {
  const session: AuthSession = {
    role,
    email,
    token,
    loginAt: Date.now(),
  };
  clearAuthSession();
  (remember ? localStorage : sessionStorage).setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  return session;
};

/**
 * Clears the active authentication session from localStorage.
 */
export const clearAuthSession = (): void => {
  sessionStorage.removeItem(AUTH_STORAGE_KEY);
  localStorage.removeItem(AUTH_STORAGE_KEY);
};

/**
 * Returns whether a valid user session is currently authenticated.
 */
export const isAuthenticated = (): boolean => {
  return getAuthSession() !== null;
};

