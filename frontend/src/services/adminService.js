import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// The platform admin has a separate token, so admin and organizer logins never mix.
export const ADMIN_TOKEN_KEY = "showtime_admin_token";

const adminApi = axios.create({ baseURL: API_URL, timeout: 20000 });

adminApi.interceptors.request.use((config) => {
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// An expired admin session sends the admin back to the admin login page.
adminApi.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLogin = (error.config?.url || "").includes("/admin/login");
    if (error.response?.status === 401 && !isLogin && localStorage.getItem(ADMIN_TOKEN_KEY)) {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
      window.location.assign("/admin/login");
    }
    return Promise.reject(error);
  }
);

export const adminLogin = (data) => adminApi.post("/admin/login", data).then((res) => res.data);
export const getPlatformStats = () => adminApi.get("/admin/stats").then((res) => res.data);
export const getAdminOrganizations = (params) => adminApi.get("/admin/organizations", { params }).then((res) => res.data);
export const setOrganizationActive = (id, isActive) =>
  adminApi.patch(`/admin/organizations/${id}/status`, { isActive }).then((res) => res.data);
export const getAdminEvents = (params) => adminApi.get("/admin/events", { params }).then((res) => res.data);
export const setEventTakedown = (id, takenDown, reason = "") =>
  adminApi.patch(`/admin/events/${id}/takedown`, { takenDown, reason }).then((res) => res.data);
