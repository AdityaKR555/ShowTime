import api from "./api";

export const getParticipants = (params) =>
  api.get("/registrations/participants", { params }).then((res) => res.data);

// The export comes back as a CSV file, so we ask Axios for a blob instead of JSON.
export const exportParticipants = (params) =>
  api.get("/registrations/participants/export", { params, responseType: "blob" }).then((res) => res.data);

export const getRegistrationByCode = (code) =>
  api.get(`/registrations/code/${encodeURIComponent(code)}`).then((res) => res.data);

export const cancelRegistration = (id) => api.patch(`/registrations/${id}/cancel`).then((res) => res.data);

export const checkInRegistration = (registrationCode) =>
  api.post("/registrations/check-in", { registrationCode }).then((res) => res.data);
