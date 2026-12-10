import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { TOKEN_KEY } from "@/services/api";
import {
  getMeRequest,
  loginRequest,
  updateProfileRequest,
  resendOtpRequest,
  signupRequest,
  verifyOtpRequest,
} from "@/services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [organization, setOrganization] = useState(null);
  // True while we check a saved token when the app first opens.
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setOrganization(null);
  }, []);

  const saveSession = useCallback((data) => {
    localStorage.setItem(TOKEN_KEY, data.token);
    setOrganization(data.organization);
  }, []);

  // Restore the session on page load with GET /auth/me.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    getMeRequest()
      .then((data) => setOrganization(data.organization))
      .catch(() => clearSession())
      .finally(() => setLoading(false));
  }, [clearSession]);

  // The Axios interceptor fires this event when the backend rejects the token.
  useEffect(() => {
    const handleUnauthorized = () => setOrganization(null);
    window.addEventListener("showtime:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("showtime:unauthorized", handleUnauthorized);
  }, []);

  const login = async (email, password) => {
    const data = await loginRequest({ email, password });
    saveSession(data);
    return data;
  };

  const signup = (values) => signupRequest(values);

  const verifyOtp = async (email, otp) => {
    const data = await verifyOtpRequest({ email, otp });
    saveSession(data);
    return data;
  };

  const resendOtp = (email) => resendOtpRequest({ email });

  // Saves profile changes and keeps the in-memory organization in sync.
  const updateProfile = async (values) => {
    const data = await updateProfileRequest(values);
    setOrganization(data.organization);
    return data;
  };

  const logout = () => clearSession();

  const value = useMemo(
    () => ({
      organization,
      isAuthenticated: Boolean(organization),
      loading,
      login,
      signup,
      verifyOtp,
      resendOtp,
      updateProfile,
      logout,
    }),
    // login/signup/etc. only use stable helpers, so they do not need to be dependencies.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [organization, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
