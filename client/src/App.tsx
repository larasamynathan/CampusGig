import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { PublicLayout } from "./components/layout/PublicLayout";
import { DashboardLayout } from "./components/layout/DashboardLayout";
import { ProtectedRoute } from "./components/layout/ProtectedRoute";
import { ErrorBoundary } from "./components/ui/ErrorBoundary";
import { Spinner } from "./components/ui/Spinner";

import Landing from "./pages/public/Landing";
import Login from "./pages/public/Login";
import Register from "./pages/public/Register";
import ExploreGigs from "./pages/public/ExploreGigs";
import NotFound from "./pages/NotFound";
import ComingSoon from "./pages/ComingSoon";

const VerifyOTP = lazy(() => import("./pages/public/VerifyOTP"));
const ForgotPassword = lazy(() => import("./pages/public/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/public/ResetPassword"));
const GigDetails = lazy(() => import("./pages/public/GigDetails"));
const HowItWorks = lazy(() => import("./pages/public/HowItWorks"));
const PublicStudentProfile = lazy(() => import("./pages/public/PublicStudentProfile"));

const StudentDashboard = lazy(() => import("./pages/student/Dashboard"));
const StudentProfile = lazy(() => import("./pages/student/Profile"));
const EditStudentProfile = lazy(() => import("./pages/student/EditProfile"));
const StudentVerification = lazy(() => import("./pages/student/Verification"));
const AvailabilitySettings = lazy(() => import("./pages/student/Availability"));
const MyApplications = lazy(() => import("./pages/student/MyApplications"));
const SavedGigs = lazy(() => import("./pages/student/SavedGigs"));
const StudentProjects = lazy(() => import("./pages/student/Projects"));
const StudentProjectWorkspace = lazy(() => import("./pages/student/ProjectWorkspace"));
const StudentEarnings = lazy(() => import("./pages/student/Earnings"));
const StudentPortfolio = lazy(() => import("./pages/student/Portfolio"));
const StudentAIAssistant = lazy(() => import("./pages/student/AIAssistant"));

const ClientDashboard = lazy(() => import("./pages/client/Dashboard"));
const ClientAIAssistant = lazy(() => import("./pages/client/AIAssistant"));
const StudentDiscovery = lazy(() => import("./pages/client/StudentDiscovery"));
const ClientReviews = lazy(() => import("./pages/client/Reviews"));
const ClientProfile = lazy(() => import("./pages/client/Profile"));
const EditClientProfile = lazy(() => import("./pages/client/EditProfile"));
const PostGig = lazy(() => import("./pages/client/PostGig"));
const MyGigs = lazy(() => import("./pages/client/MyGigs"));
const GigApplications = lazy(() => import("./pages/client/GigApplications"));
const ClientProjects = lazy(() => import("./pages/client/Projects"));
const ClientProjectWorkspace = lazy(() => import("./pages/client/ProjectWorkspace"));
const ClientCheckout = lazy(() => import("./pages/client/Checkout"));
const ClientPayments = lazy(() => import("./pages/client/Payments"));

const Notifications = lazy(() => import("./pages/Notifications"));
const SettingsPage = lazy(() => import("./pages/Settings"));
const AdminDashboard = lazy(() => import("./pages/admin/Dashboard"));
const AdminVerifications = lazy(() => import("./pages/admin/Verifications"));
const AdminVerificationDetail = lazy(() => import("./pages/admin/VerificationDetail"));
const AdminPayments = lazy(() => import("./pages/admin/Payments"));
const AdminReviews = lazy(() => import("./pages/admin/Reviews"));
const AdminReports = lazy(() => import("./pages/admin/Reports"));
const AdminUsers = lazy(() => import("./pages/admin/Users"));
const AdminGigs = lazy(() => import("./pages/admin/Gigs"));
const AdminAnalytics = lazy(() => import("./pages/admin/Analytics"));
const AdminSettings = lazy(() => import("./pages/admin/Settings"));

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center bg-[#F4ECE1]">
              <Spinner size="lg" />
            </div>
          }
        >
          <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Landing />} />
          <Route path="gigs" element={<ExploreGigs />} />
          <Route path="gigs/:id" element={<GigDetails />} />
          <Route path="how-it-works" element={<HowItWorks />} />
          <Route path="students/:userId" element={<PublicStudentProfile />} />
          <Route path="about" element={<ComingSoon title="About CampusGig" />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="verify-otp" element={<VerifyOTP />} />
          <Route path="forgot-password" element={<ForgotPassword />} />
          <Route path="reset-password" element={<ResetPassword />} />
          <Route
            path="privacy"
            element={<ComingSoon title="Privacy Policy" />}
          />
          <Route
            path="terms"
            element={<ComingSoon title="Terms of Service" />}
          />
        </Route>

        <Route
          path="student"
          element={
            <ProtectedRoute role="student">
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<StudentDashboard />} />
          <Route path="explore" element={<ExploreGigs />} />
          <Route path="gigs/:id" element={<GigDetails />} />
          <Route path="saved" element={<SavedGigs />} />
          <Route path="applications" element={<MyApplications />} />
          <Route path="projects" element={<StudentProjects />} />
          <Route path="contracts" element={<StudentProjects />} />
          <Route path="contracts/:id" element={<StudentProjectWorkspace />} />
          <Route
            path="portfolio"
            element={<StudentPortfolio />}
          />
          <Route path="earnings" element={<StudentEarnings />} />
          <Route path="ai" element={<StudentAIAssistant />} />
          <Route
            path="availability"
            element={<AvailabilitySettings />}
          />
          <Route
            path="verification"
            element={<StudentVerification />}
          />
          <Route path="notifications" element={<Notifications />} />
          <Route path="profile" element={<StudentProfile />} />
          <Route path="profile/edit" element={<EditStudentProfile />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>

        <Route
          path="client"
          element={
            <ProtectedRoute role="client">
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<ClientDashboard />} />
          <Route path="post-gig" element={<PostGig />} />
          <Route path="gigs" element={<MyGigs />} />
          <Route path="gigs/:id/edit" element={<PostGig />} />
          <Route path="gigs/:gigId/applications" element={<GigApplications />} />
          <Route path="applications" element={<GigApplications />} />
          <Route
            path="discover"
            element={<StudentDiscovery />}
          />
          <Route path="students/:userId" element={<PublicStudentProfile />} />
          <Route path="projects" element={<ClientProjects />} />
          <Route path="contracts" element={<ClientProjects />} />
          <Route path="contracts/:id" element={<ClientProjectWorkspace />} />
          <Route path="contracts/:contractId/pay" element={<ClientCheckout />} />
          <Route path="payments" element={<ClientPayments />} />
          <Route path="reviews" element={<ClientReviews />} />
          <Route path="ai" element={<ClientAIAssistant />} />
          <Route path="profile" element={<ClientProfile />} />
          <Route path="profile/edit" element={<EditClientProfile />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="notifications" element={<Notifications />} />
        </Route>

        <Route
          path="admin"
          element={
            <ProtectedRoute role="admin">
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route
            path="verifications"
            element={<AdminVerifications />}
          />
          <Route
            path="verifications/:id"
            element={<AdminVerificationDetail />}
          />
          <Route
            path="users"
            element={<AdminUsers />}
          />
          <Route path="gigs" element={<AdminGigs />} />
          <Route
            path="reports"
            element={<AdminReports />}
          />
          <Route
            path="payments"
            element={<AdminPayments />}
          />
          <Route path="reviews" element={<AdminReviews />} />
          <Route
            path="analytics"
            element={<AdminAnalytics />}
          />
          <Route path="notifications" element={<Notifications />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
        </Suspense>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
