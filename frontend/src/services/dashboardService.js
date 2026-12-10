import api from "./api";

export const getDashboardStats = () => api.get("/dashboard/stats").then((res) => res.data);
export const getEventStats = (id) => api.get(`/events/${id}/stats`).then((res) => res.data);
