import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ProtectedRoute, PublicOnlyRoute } from "@/components/common/RouteGuards";
import AuthLayout from "@/layouts/AuthLayout";
import DashboardLayout from "@/layouts/DashboardLayout";
import HomePage from "@/pages/public/HomePage";
import PublicEventPage from "@/pages/public/PublicEventPage";
import NotFoundPage from "@/pages/public/NotFoundPage";
import LoginPage from "@/pages/auth/LoginPage";
import SignupPage from "@/pages/auth/SignupPage";
import VerifyEmailPage from "@/pages/auth/VerifyEmailPage";
import OverviewPage from "@/pages/dashboard/OverviewPage";
import SettingsPage from "@/pages/dashboard/SettingsPage";
import EventsPage from "@/pages/events/EventsPage";
import EventFormPage from "@/pages/events/EventFormPage";
import EventManagePage from "@/pages/events/EventManagePage";
import AdminLayout from "@/layouts/AdminLayout";
import AdminLoginPage from "@/pages/admin/AdminLoginPage";
import AdminDashboardPage from "@/pages/admin/AdminDashboardPage";
import AdminOrganizationsPage from "@/pages/admin/AdminOrganizationsPage";
import AdminEventsPage from "@/pages/admin/AdminEventsPage";
import ParticipantsPage from "@/pages/participants/ParticipantsPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public pages */}
        <Route path="/" element={<HomePage />} />
        <Route path="/event/:slug" element={<PublicEventPage />} />

        {/* Login and signup: hidden when already logged in */}
        <Route element={<PublicOnlyRoute />}>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
          </Route>
        </Route>

        {/* Email verification happens before login, so it is always reachable */}
        <Route element={<AuthLayout />}>
          <Route path="/verify-email" element={<VerifyEmailPage />} />
        </Route>

        {/* Organizer dashboard: login required */}
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<OverviewPage />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/events/create" element={<EventFormPage />} />
            <Route path="/events/:id/edit" element={<EventFormPage />} />
            <Route path="/events/:id/manage" element={<EventManagePage />} />
            <Route path="/participants" element={<ParticipantsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Route>

        {/* Platform admin (separate login) */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="organizations" element={<AdminOrganizationsPage />} />
          <Route path="events" element={<AdminEventsPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
