import api from "./api";

// ----- Events -----
export const getEvents = () => api.get("/events").then((res) => res.data);
export const getEvent = (id) => api.get(`/events/${id}`).then((res) => res.data);
export const createEvent = (data) => api.post("/events", data).then((res) => res.data);
export const updateEvent = (id, data) => api.put(`/events/${id}`, data).then((res) => res.data);
export const updateEventStatus = (id, status) =>
  api.patch(`/events/${id}/status`, { status }).then((res) => res.data);
export const deleteEvent = (id) => api.delete(`/events/${id}`).then((res) => res.data);

// ----- Landing page -----
export const getLandingPage = (id) => api.get(`/landing-pages/${id}`).then((res) => res.data);
export const saveLandingPage = (id, landingPage) =>
  api.put(`/landing-pages/${id}`, { landingPage }).then((res) => res.data);
export const previewLandingPage = (id) => api.get(`/landing-pages/${id}/preview`).then((res) => res.data);
export const uploadEventImage = (id, file) => {
  const formData = new FormData();
  formData.append("image", file);
  return api
    .post(`/landing-pages/${id}/upload`, formData, { headers: { "Content-Type": "multipart/form-data" } })
    .then((res) => res.data);
};

// ----- Registration form -----
export const getFormFields = (id) => api.get(`/forms/${id}/fields`).then((res) => res.data);
export const saveFormFields = (id, fields) => api.put(`/forms/${id}/fields`, { fields }).then((res) => res.data);

// ----- Tickets -----
export const getTickets = (id) => api.get(`/tickets/${id}`).then((res) => res.data);
export const saveTickets = (id, body) => api.put(`/tickets/${id}`, body).then((res) => res.data);

// ----- Public event (no login needed) -----
// Uploads one file for a "file" form field and returns { file: { url, name } }.
export const uploadAttendeeFile = (slug, file) => {
  const formData = new FormData();
  formData.append("file", file);
  return api
    .post(`/public/events/${slug}/upload`, formData, { headers: { "Content-Type": "multipart/form-data" } })
    .then((res) => res.data);
};

export const getPublicEvent = (slug) => api.get(`/public/events/${slug}`).then((res) => res.data);
export const registerForEvent = (slug, body) =>
  api.post(`/public/events/${slug}/register`, body).then((res) => res.data);
