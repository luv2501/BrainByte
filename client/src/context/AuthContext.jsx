import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from "react";
import { authApi } from "../api/authApi.js";

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const saved = localStorage.getItem("brainbyte_user");
    return saved ? JSON.parse(saved) : null;
  } catch {
    localStorage.removeItem("brainbyte_user");
    return null;
  }
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readStoredUser);
  const [token, setToken] = useState(() => localStorage.getItem("brainbyte_token"));
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem("brainbyte_token")));
  const skipNextVerifyRef = useRef(false);

  const persistSession = useCallback((receivedToken, userFields) => {
    skipNextVerifyRef.current = true;
    setToken(receivedToken);
    setUser(userFields);
    localStorage.setItem("brainbyte_token", receivedToken);
    localStorage.setItem("brainbyte_user", JSON.stringify(userFields));
    setLoading(false);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem("brainbyte_token");
    localStorage.removeItem("brainbyte_user");
    setLoading(false);
  }, []);

  // Validate stored token on initial mount or external token updates
  useEffect(() => {
    let active = true;

    const initAuth = async () => {
      if (!token) {
        if (active) setLoading(false);
        return;
      }

      if (skipNextVerifyRef.current) {
        skipNextVerifyRef.current = false;
        if (active) setLoading(false);
        return;
      }

      try {
        const freshUser = await authApi.getMe();
        if (active) {
          setUser(freshUser);
          localStorage.setItem("brainbyte_user", JSON.stringify(freshUser));
        }
      } catch {
        if (active) logout();
      } finally {
        if (active) setLoading(false);
      }
    };

    initAuth();
    return () => {
      active = false;
    };
  }, [token, logout]);

  // Sync React state if any API request receives 401 Unauthorized
  useEffect(() => {
    const handleUnauthorized = () => logout();
    window.addEventListener("brainbyte:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("brainbyte:unauthorized", handleUnauthorized);
  }, [logout]);

  const login = async (email, password) => {
    const data = await authApi.login(email, password);
    const { token: receivedToken, ...userFields } = data;
    persistSession(receivedToken, userFields);
    return data;
  };

  const loginWithGoogle = async (access_token) => {
    const data = await authApi.googleAuth(access_token);
    const { token: receivedToken, ...userFields } = data;
    persistSession(receivedToken, userFields);
    return data;
  };

  /**
   * Hydrates session from a GitHub OAuth callback token by fetching the verified profile.
   */
  const loginWithGitHubToken = useCallback(async (receivedToken) => {
    localStorage.setItem("brainbyte_token", receivedToken);
    const freshUser = await authApi.getMe();
    persistSession(receivedToken, freshUser);
    return freshUser;
  }, [persistSession]);

  const register = async (username, email, password) => {
    const data = await authApi.register(username, email, password);
    const { token: receivedToken, ...userFields } = data;
    persistSession(receivedToken, userFields);
    return data;
  };

  const refreshUser = useCallback(async () => {
    if (!token) return;
    try {
      const freshUser = await authApi.getMe();
      setUser(freshUser);
      localStorage.setItem("brainbyte_user", JSON.stringify(freshUser));
    } catch {
      // Handled by interceptor if 401
    }
  }, [token]);

  const updateUserStats = useCallback((newStats) => {
    setUser((prev) => {
      if (!prev) return null;
      const updated = { ...prev, ...newStats };
      localStorage.setItem("brainbyte_user", JSON.stringify(updated));
      return updated;
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        loginWithGoogle,
        loginWithGitHubToken,
        register,
        logout,
        refreshUser,
        updateUserStats,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
