import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api as schoolApi } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import {
  ElearnApiError,
  clearElearnLearnerSession,
  clearElearnStaffSession,
  elearnApi,
  elearnDeviceInfo,
  elearnTokenStore,
} from '@/lib/elearnApi';

export interface ElearnUser {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'MEMBER' | 'STUDENT';
  status: 'PENDING' | 'ACTIVE' | 'SUSPENDED';
  avatarUrl?: string | null;
  classSlug?: string | null;
  className?: string | null;
  linkedFromSchool?: boolean;
  permissions?: string[];
}

type AuthPayload = {
  accessToken?: string;
  refreshToken?: string;
  scope?: 'LEARNER' | 'STAFF';
  permissions?: string[];
  user: ElearnUser;
  requiresApproval?: boolean;
};

// ─── Learner (public Elearning student) ───────────────────────────────────────

interface LearnerContextValue {
  user: ElearnUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<ElearnUser>;
  register: (input: {
    name: string;
    email: string;
    password: string;
    classSlug?: string;
  }) => Promise<{ requiresApproval: boolean; message: string }>;
  logout: () => Promise<void>;
}

const LearnerContext = createContext<LearnerContextValue | null>(null);

export const useElearnLearner = (): LearnerContextValue => {
  const ctx = useContext(LearnerContext);
  if (!ctx) throw new Error('useElearnLearner must be used inside ElearnLearnerProvider');
  return ctx;
};

export const ElearnLearnerProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<ElearnUser | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    let active = true;
    (async () => {
      if (!elearnTokenStore.has('learner')) {
        if (active) setLoading(false);
        return;
      }
      try {
        const res = await elearnApi.get<{ user: ElearnUser; scope: string; permissions: string[] }>(
          'learner',
          '/auth/me',
        );
        if (res.data.scope !== 'LEARNER' || res.data.user.role !== 'STUDENT') throw new Error('scope');
        if (active) setUser(res.data.user);
      } catch {
        clearElearnLearnerSession();
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onExpired = (event: Event) => {
      if ((event as CustomEvent).detail?.scope === 'learner') {
        setUser(null);
        queryClient.removeQueries({ queryKey: ['elearn-me'] });
      }
    };
    window.addEventListener('lwu:elearn-session-expired', onExpired);
    return () => window.removeEventListener('lwu:elearn-session-expired', onExpired);
  }, [queryClient]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await elearnApi.post<AuthPayload>(null, '/auth/login/student', {
      email,
      password,
      ...elearnDeviceInfo(),
    });
    if (res.data.scope !== 'LEARNER' || res.data.user.role !== 'STUDENT') {
      throw new Error('Student access only.');
    }
    elearnTokenStore.set('learner', {
      accessToken: res.data.accessToken,
      refreshToken: res.data.refreshToken,
    });
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const register = useCallback(
    async (input: { name: string; email: string; password: string; classSlug?: string }) => {
      const res = await elearnApi.post<AuthPayload>(null, '/auth/register', input);
      if (res.data.requiresApproval) {
        return {
          requiresApproval: true,
          message: res.message ?? 'Account created. It is pending approval.',
        };
      }
      elearnTokenStore.set('learner', {
        accessToken: res.data.accessToken,
        refreshToken: res.data.refreshToken,
      });
      setUser(res.data.user);
      return { requiresApproval: false, message: res.message ?? 'Account created.' };
    },
    [],
  );

  const logout = useCallback(async () => {
    const refreshToken = elearnTokenStore.refresh('learner');
    clearElearnLearnerSession();
    setUser(null);
    queryClient.removeQueries({ queryKey: ['elearn-me'] });
    if (refreshToken) {
      elearnApi.post(null, '/auth/logout', { refreshToken }).catch(() => {});
    }
  }, [queryClient]);

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout],
  );
  return <LearnerContext.Provider value={value}>{children}</LearnerContext.Provider>;
};

// ─── Staff (Elearn console — linked school admins + native admins/members) ────

type StaffStatus = 'loading' | 'linking' | 'authenticated' | 'anonymous' | 'error';

interface StaffContextValue {
  status: StaffStatus;
  user: ElearnUser | null;
  permissions: string[];
  error: string | null;
  can: (permission: string) => boolean;
  signInStaff: (email: string, password: string) => Promise<void>;
  signOutStaff: () => Promise<void>;
  retry: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const StaffContext = createContext<StaffContextValue | null>(null);

export const useElearnStaff = (): StaffContextValue => {
  const ctx = useContext(StaffContext);
  if (!ctx) throw new Error('useElearnStaff must be used inside ElearnStaffProvider');
  return ctx;
};

export const ElearnStaffProvider = ({ children }: { children: ReactNode }) => {
  const { user: schoolUser, loading: schoolLoading } = useAuth();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<StaffStatus>('loading');
  const [user, setUser] = useState<ElearnUser | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const resolvingRef = useRef(false);
  const schoolRole = schoolUser?.role;
  const schoolUserId = schoolUser?.id;

  const applySession = useCallback((nextUser: ElearnUser, nextPermissions: string[]) => {
    setUser(nextUser);
    setPermissions(nextPermissions ?? []);
    setStatus('authenticated');
    setError(null);
  }, []);

  const resolve = useCallback(
    async (forceLink = false) => {
      if (resolvingRef.current) return;
      resolvingRef.current = true;
      try {
        setError(null);
        // 1. An existing staff session (native ADMIN/MEMBER or a prior link).
        if (!forceLink && elearnTokenStore.has('staff')) {
          setStatus((prev) => (prev === 'authenticated' ? prev : 'loading'));
          try {
            const res = await elearnApi.get<{ user: ElearnUser; scope: string; permissions: string[] }>(
              'staff',
              '/auth/me',
            );
            if (
              res.data.scope === 'STAFF' &&
              (res.data.user.role === 'ADMIN' || res.data.user.role === 'MEMBER')
            ) {
              applySession(res.data.user, res.data.permissions ?? []);
              return;
            }
            clearElearnStaffSession();
          } catch (err) {
            if (err instanceof ElearnApiError && (err.status === 401 || err.status === 403)) {
              clearElearnStaffSession();
            } else if (err instanceof ElearnApiError && err.status === 0) {
              setStatus('error');
              setError(err.message);
              return;
            } else {
              clearElearnStaffSession();
            }
          }
        }

        // 2. Silent auto-link for a signed-in school ADMIN (single admin login).
        if (schoolRole === 'ADMIN') {
          setStatus('linking');
          try {
            const link = await schoolApi<{ token: string; expiresIn: number }>('/auth/elearn-link', {
              method: 'POST',
            });
            const res = await elearnApi.post<AuthPayload>(null, '/auth/admin/link', {
              token: link.data.token,
              ...elearnDeviceInfo(),
            });
            if (res.data.scope !== 'STAFF' || res.data.user.role !== 'ADMIN') {
              throw new Error('The admin link did not return an Elearn admin session.');
            }
            elearnTokenStore.set('staff', {
              accessToken: res.data.accessToken,
              refreshToken: res.data.refreshToken,
            });
            applySession(res.data.user, res.data.permissions ?? []);
          } catch (err: any) {
            clearElearnStaffSession();
            setUser(null);
            setPermissions([]);
            setStatus('error');
            setError(err?.message ?? 'Could not open the Elearn console for this admin account.');
          }
          return;
        }

        setUser(null);
        setPermissions([]);
        setStatus('anonymous');
      } finally {
        resolvingRef.current = false;
      }
    },
    [applySession, schoolRole],
  );

  // Resolve once the school session state is settled.
  useEffect(() => {
    if (schoolLoading) return;
    let active = true;
    (async () => {
      if (active) await resolve(false);
    })();
    return () => {
      active = false;
    };
    // Only re-run when the school account identity/role changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schoolLoading, schoolUserId, schoolRole]);

  // Refresh permissions when the tab regains focus (admin changes apply live).
  useEffect(() => {
    const onFocus = async () => {
      if (!elearnTokenStore.has('staff')) return;
      try {
        const res = await elearnApi.get<{ user: ElearnUser; scope: string; permissions: string[] }>(
          'staff',
          '/auth/me',
        );
        if (res.data.scope === 'STAFF') applySession(res.data.user, res.data.permissions ?? []);
      } catch {
        /* handled by the auth endpoint/expiry events */
      }
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [applySession]);

  useEffect(() => {
    const onExpired = (event: Event) => {
      if ((event as CustomEvent).detail?.scope === 'staff') {
        setUser(null);
        setPermissions([]);
        setStatus('anonymous');
        queryClient.removeQueries({ queryKey: ['elearn-admin'] });
      }
    };
    window.addEventListener('lwu:elearn-session-expired', onExpired);
    return () => window.removeEventListener('lwu:elearn-session-expired', onExpired);
  }, [queryClient]);

  const signInStaff = useCallback(
    async (email: string, password: string) => {
      const res = await elearnApi.post<AuthPayload>(null, '/auth/login/staff', {
        email,
        password,
        ...elearnDeviceInfo(),
      });
      if (
        res.data.scope !== 'STAFF' ||
        (res.data.user.role !== 'ADMIN' && res.data.user.role !== 'MEMBER')
      ) {
        throw new Error('Staff access only.');
      }
      elearnTokenStore.set('staff', {
        accessToken: res.data.accessToken,
        refreshToken: res.data.refreshToken,
      });
      applySession(res.data.user, res.data.permissions ?? []);
    },
    [applySession],
  );

  const signOutStaff = useCallback(async () => {
    const refreshToken = elearnTokenStore.refresh('staff');
    clearElearnStaffSession();
    setUser(null);
    setPermissions([]);
    setStatus('anonymous');
    setError(null);
    queryClient.removeQueries({ queryKey: ['elearn-admin'] });
    if (refreshToken) {
      elearnApi.post(null, '/auth/logout', { refreshToken }).catch(() => {});
    }
  }, [queryClient]);

  const refreshSession = useCallback(async () => {
    if (!elearnTokenStore.has('staff')) return;
    try {
      const res = await elearnApi.get<{ user: ElearnUser; scope: string; permissions: string[] }>(
        'staff',
        '/auth/me',
      );
      if (res.data.scope === 'STAFF') applySession(res.data.user, res.data.permissions ?? []);
    } catch {
      /* ignore */
    }
  }, [applySession]);

  const can = useCallback(
    (permission: string) => user?.role === 'ADMIN' || permissions.includes(permission),
    [user?.role, permissions],
  );

  const value = useMemo<StaffContextValue>(
    () => ({
      status,
      user,
      permissions,
      error,
      can,
      signInStaff,
      signOutStaff,
      retry: () => resolve(true),
      refreshSession,
    }),
    [status, user, permissions, error, can, signInStaff, signOutStaff, resolve, refreshSession],
  );

  return <StaffContext.Provider value={value}>{children}</StaffContext.Provider>;
};
