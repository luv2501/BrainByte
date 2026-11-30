import axios from "axios";

const rawBase = import.meta.env.VITE_API_URL || "";
const API_BASE_URL = rawBase ? `${rawBase.replace(/\/api\/?$/, "").replace(/\/$/, "")}/api` : "/api";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

// Attach JWT token from localStorage to outgoing requests
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("brainbyte_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Global response interceptor for consistent errors and session invalidation
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      (error.code === "ECONNABORTED"
        ? "Request timed out. Please try again."
        : !error.response
        ? "Unable to reach the server. Please check your connection."
        : "An unexpected error occurred. Please try again.");

    if (
      error.response?.status === 401 &&
      !window.location.pathname.includes("/login") &&
      !window.location.pathname.includes("/signup")
    ) {
      localStorage.removeItem("brainbyte_token");
      localStorage.removeItem("brainbyte_user");
      window.dispatchEvent(new CustomEvent("brainbyte:unauthorized"));
    }

    return Promise.reject(new Error(message));
  }
);

export default apiClient;
