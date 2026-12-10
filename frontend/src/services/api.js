import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const TOKEN_KEY = "showtime_token";

// One Axios instance for the whole app. Components never set the base URL or auth header themselves.
const api = axios.create({
  baseURL: API_URL,
  timeout: 20000,
});

// Attach the JWT (if we have one) to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// If the backend says the token is invalid or expired, tell the app to log out.
// Login and OTP requests are skipped because a 401 there just means "wrong password".
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || "";
    const isAuthAttempt = /\/auth\/(login|signup|verify-otp|resend-otp)/.test(url);
    const deactivated = error.response?.status === 403 && /deactivated/i.test(error.response?.data?.message || "");
    if ((error.response?.status === 401 || deactivated) && !isAuthAttempt && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event("showtime:unauthorized"));
    }
    return Promise.reject(error);
  }
);

// Turns any error into a message that is safe to show to a person.
// The backend sends { success: false, message, errors: [...] }.
export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (error?.response) {
    const data = error.response.data;
    const details = Array.isArray(data?.errors) && data.errors.length ? data.errors.join(" ") : "";
    if (data?.message && details) return `${data.message} ${details}`;
    if (data?.message) return data.message;
    if (details) return details;
    return fallback;
  }
  if (error?.code === "ECONNABORTED") return "The request timed out. Please try again.";
  if (error?.request) return "Cannot reach the server. Check your connection and that the backend is running.";
  return error?.message || fallback;
}

// Returns the list of detailed validation errors from the backend, if any.
export function getErrorList(error) {
  const list = error?.response?.data?.errors;
  return Array.isArray(list) ? list : [];
}

export default api;
