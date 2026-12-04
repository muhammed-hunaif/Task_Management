import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { refreshSession, setAccessToken, setSessionHandlers } from '../api/axios';
import { loginRequest, logoutRequest, registerRequest } from '../api/auth';
import { ROLES } from '../constants';

const AuthContext = createContext(null);
const CHANNEL = 'tms-auth';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true until the silent refresh settles
  const channelRef = useRef(null);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;

    // Let the Axios interceptor push session changes into React state
    setSessionHandlers({
      refreshed: (u) => active && setUser(u),
      expired: () => active && clearSession(),
    });

    // Restore the session on page load from the HttpOnly refresh cookie.
    // refreshSession() is single-flight, so StrictMode's double effect still sends one request.
    refreshSession()
      .then((data) => active && setUser(data.user))
      .catch(() => active && clearSession())
      .finally(() => active && setLoading(false));

    // Sync logout across tabs: the in-memory access token of other tabs must be dropped too
    if ('BroadcastChannel' in window) {
      channelRef.current = new BroadcastChannel(CHANNEL);
      channelRef.current.onmessage = (e) => e.data === 'logout' && clearSession();
    }

    return () => {
      active = false;
      channelRef.current?.close();
      channelRef.current = null;
    };
  }, [clearSession]);

  const startSession = (data) => {
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  };

  const login = async (credentials) => startSession(await loginRequest(credentials));

  const register = async (payload) => startSession(await registerRequest(payload));

  const logout = useCallback(async () => {
    try {
      await logoutRequest(); // revokes the server session and clears the cookie
    } catch {
      // Even if the server is unreachable, drop the local session
    } finally {
      clearSession();
      channelRef.current?.postMessage('logout');
    }
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === ROLES.ADMIN,
      login,
      register,
      logout,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, loading, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
