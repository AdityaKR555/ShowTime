import api from "./api";

export const signupRequest = (data) => api.post("/auth/signup", data).then((res) => res.data);
export const verifyOtpRequest = (data) => api.post("/auth/verify-otp", data).then((res) => res.data);
export const resendOtpRequest = (data) => api.post("/auth/resend-otp", data).then((res) => res.data);
export const loginRequest = (data) => api.post("/auth/login", data).then((res) => res.data);
export const updateProfileRequest = (data) => api.put("/auth/profile", data).then((res) => res.data);
export const getMeRequest = () => api.get("/auth/me").then((res) => res.data);
