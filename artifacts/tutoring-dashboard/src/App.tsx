import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import LoginPage from "@/pages/login";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import Dashboard from "@/pages/dashboard";
import Tutors from "@/pages/tutors";
import TutorDetail from "@/pages/tutors/[id]";
import Students from "@/pages/students";
import StudentDetail from "@/pages/students/[id]";
import Bookings from "@/pages/bookings";
import BookingDetail from "@/pages/bookings/[id]";
import BookingsCalendar from "@/pages/bookings/calendar";
import Packages from "@/pages/packages";
import Finance from "@/pages/finance";
import Withdrawals from "@/pages/finance/withdrawals";
import Reports from "@/pages/reports";
import ClaimsAnalytics from "@/pages/reports/claims";
import AnnualReportAdmin from "@/pages/reports/annual-report";
import Reviews from "@/pages/reviews";
import Messages from "@/pages/messages";
import Notifications from "@/pages/notifications";
import Settings from "@/pages/settings";
import Applications from "@/pages/applications";
import TrialBookings from "@/pages/trial-bookings";
import Curricula from "@/pages/curricula";
import Members from "@/pages/members";
import Roles from "@/pages/roles";
import EducationalSystem from "@/pages/educational-system";
import CrmPage from "@/pages/crm";
import SupportPage from "@/pages/support";
import CourseCategories from "@/pages/courses/categories";
import CoursesPage from "@/pages/courses/index";
import EnrollmentsPage from "@/pages/courses/enrollments";
import CourseWizard from "@/pages/courses/wizard";
import ZoomSettingsPage from "@/pages/zoom-settings";
import MembershipsPage from "@/pages/members/memberships";
import MemberPayments from "@/pages/members/payments";
import MemberDetail from "@/pages/members/[id]";
import InsurancePage from "@/pages/insurance/index";
import LibraryPage from "@/pages/library/index";
import { SettingsProvider } from "@/contexts/SettingsContext";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    }
  }
});

function ProtectedRoute({ component: Component }: { component: () => JSX.Element }) {
  const { admin, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#0f172a" }}>
        <div className="w-8 h-8 border-2 border-red-600/30 border-t-red-600 rounded-full animate-spin" />
      </div>
    );
  }
  if (!admin) return <Redirect to="/login" />;
  return <Component />;
}

function Router() {
  const { admin, isLoading } = useAuth();

  return (
    <Switch>
      <Route path="/login">
        {isLoading ? null : admin ? <Redirect to="/" /> : <LoginPage />}
      </Route>
      <Route path="/">{() => <ProtectedRoute component={Dashboard} />}</Route>
      <Route path="/tutors">{() => <ProtectedRoute component={Tutors} />}</Route>
      <Route path="/tutors/:id">{() => <ProtectedRoute component={TutorDetail} />}</Route>
      <Route path="/students">{() => <ProtectedRoute component={Students} />}</Route>
      <Route path="/students/:id">{() => <ProtectedRoute component={StudentDetail} />}</Route>
      <Route path="/bookings/calendar">{() => <ProtectedRoute component={BookingsCalendar} />}</Route>
      <Route path="/bookings">{() => <ProtectedRoute component={Bookings} />}</Route>
      <Route path="/bookings/:id">{() => <ProtectedRoute component={BookingDetail} />}</Route>
      <Route path="/packages">{() => <ProtectedRoute component={Packages} />}</Route>
      <Route path="/finance/withdrawals">{() => <ProtectedRoute component={Withdrawals} />}</Route>
      <Route path="/finance">{() => <ProtectedRoute component={Finance} />}</Route>
      <Route path="/reports/claims">{() => <ProtectedRoute component={ClaimsAnalytics} />}</Route>
      <Route path="/reports/annual">{() => <ProtectedRoute component={AnnualReportAdmin} />}</Route>
      <Route path="/reports">{() => <ProtectedRoute component={Reports} />}</Route>
      <Route path="/reviews">{() => <ProtectedRoute component={Reviews} />}</Route>
      <Route path="/messages">{() => <ProtectedRoute component={Messages} />}</Route>
      <Route path="/notifications">{() => <ProtectedRoute component={Notifications} />}</Route>
      <Route path="/settings">{() => <ProtectedRoute component={Settings} />}</Route>
      <Route path="/applications">{() => <ProtectedRoute component={Applications} />}</Route>
      <Route path="/trial-bookings">{() => <ProtectedRoute component={TrialBookings} />}</Route>
      <Route path="/curricula">{() => <ProtectedRoute component={Curricula} />}</Route>
      <Route path="/members">{() => <ProtectedRoute component={Members} />}</Route>
      <Route path="/members/payments">{() => <ProtectedRoute component={MemberPayments} />}</Route>
      <Route path="/members/:id">{() => <ProtectedRoute component={MemberDetail} />}</Route>
      <Route path="/roles">{() => <ProtectedRoute component={Roles} />}</Route>
      <Route path="/educational-system">{() => <ProtectedRoute component={EducationalSystem} />}</Route>
      <Route path="/crm">{() => <ProtectedRoute component={CrmPage} />}</Route>
      <Route path="/support">{() => <ProtectedRoute component={SupportPage} />}</Route>
      <Route path="/courses/categories">{() => <ProtectedRoute component={CourseCategories} />}</Route>
      <Route path="/courses/enrollments">{() => <ProtectedRoute component={EnrollmentsPage} />}</Route>
      <Route path="/courses/new">{() => <ProtectedRoute component={() => <CourseWizard />} />}</Route>
      <Route path="/courses/:id/edit">{(params) => <ProtectedRoute component={() => <CourseWizard courseId={parseInt(params.id, 10)} />} />}</Route>
      <Route path="/courses">{() => <ProtectedRoute component={CoursesPage} />}</Route>
      <Route path="/members/memberships">{() => <ProtectedRoute component={MembershipsPage} />}</Route>
      <Route path="/insurance">{() => <ProtectedRoute component={InsurancePage} />}</Route>
      <Route path="/zoom-settings">{() => <ProtectedRoute component={ZoomSettingsPage} />}</Route>
      <Route path="/library">{() => <ProtectedRoute component={LibraryPage} />}</Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SettingsProvider>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </SettingsProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
