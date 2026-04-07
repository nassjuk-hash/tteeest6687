import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { TutorAuthProvider } from "@/contexts/TutorAuthContext";
import { PlatformSettingsProvider } from "@/contexts/SettingsContext";
import NotFound from "@/pages/not-found";
import HomePage from "@/pages/home";
import TutorsPage from "@/pages/tutors";
import TutorProfilePage from "@/pages/tutor-profile";
import CheckoutPage from "@/pages/checkout";
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";

import DashboardLayout from "@/pages/dashboard/layout";
import DashboardHome from "@/pages/dashboard/home";
import BookingsPage from "@/pages/dashboard/bookings";
import ChatPage from "@/pages/dashboard/chat";
import ReviewsPage from "@/pages/dashboard/reviews";
import ProfilePage from "@/pages/dashboard/profile";
import DashboardTrialSessions from "@/pages/dashboard/trial-sessions";
import SupportPage from "@/pages/dashboard/support";
import MembershipPage from "@/pages/dashboard/membership";
import MyCoursesPage from "@/pages/dashboard/courses";
import PaymentsPage from "@/pages/dashboard/payments";

import SubjectsPage from "@/pages/subjects";
import PackagesPage from "@/pages/packages";
import PackageCheckoutPage from "@/pages/package-checkout";
import BecomeTutorPage from "@/pages/become-tutor";
import TrialBookingPage from "@/pages/trial-booking";
import TutorLoginPage from "@/pages/tutor/login";
import TutorDashboardLayout from "@/pages/tutor/layout";
import TutorDashboard from "@/pages/tutor/dashboard";
import TutorBookings from "@/pages/tutor/bookings";
import TutorEarnings from "@/pages/tutor/earnings";
import TutorStudents from "@/pages/tutor/students";
import TutorReviews from "@/pages/tutor/reviews";
import TutorProfilePage2 from "@/pages/tutor/profile";
import TutorAvailability from "@/pages/tutor/availability";
import TutorTrialSessions from "@/pages/tutor/trial-sessions";
import TutorConversationsPage from "@/pages/tutor/conversations";
import TrialStatusPage from "@/pages/trial-status";
import ContactPage from "@/pages/contact";
import LibraryPage from "@/pages/library";
import CoursesPage from "@/pages/courses";
import CourseDetailPage from "@/pages/course-detail";
import CourseEnrollPage from "@/pages/course-enroll";
import CourseLearnPage from "@/pages/course-learn";
import AnnualReportPage from "@/pages/annual-report";
import InsurancePage from "@/pages/insurance";
import ChatWidget from "@/components/ChatWidget";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    }
  }
});

function Router() {
  return (
    <Switch>
      {/* Public pages */}
      <Route path="/" component={HomePage} />
      <Route path="/tutors" component={TutorsPage} />
      <Route path="/tutors/:id" component={TutorProfilePage} />
      <Route path="/checkout" component={CheckoutPage} />
      <Route path="/login" component={LoginPage} />
      <Route path="/register" component={RegisterPage} />

      {/* Student portal */}
      <Route path="/dashboard/trial-sessions">
        {() => <DashboardLayout><DashboardTrialSessions /></DashboardLayout>}
      </Route>
      <Route path="/dashboard/bookings">
        {() => <DashboardLayout><BookingsPage /></DashboardLayout>}
      </Route>
      <Route path="/dashboard/chat">
        {() => <DashboardLayout><ChatPage /></DashboardLayout>}
      </Route>
      <Route path="/dashboard/reviews">
        {() => <DashboardLayout><ReviewsPage /></DashboardLayout>}
      </Route>
      <Route path="/dashboard/profile">
        {() => <DashboardLayout><ProfilePage /></DashboardLayout>}
      </Route>
      <Route path="/dashboard/support">
        {() => <DashboardLayout><SupportPage /></DashboardLayout>}
      </Route>
      <Route path="/dashboard/membership">
        {() => <DashboardLayout><MembershipPage /></DashboardLayout>}
      </Route>
      <Route path="/dashboard/courses">
        {() => <DashboardLayout><MyCoursesPage /></DashboardLayout>}
      </Route>
      <Route path="/dashboard/payments">
        {() => <DashboardLayout><PaymentsPage /></DashboardLayout>}
      </Route>
      <Route path="/dashboard">
        {() => <DashboardLayout><DashboardHome /></DashboardLayout>}
      </Route>

      {/* Tutor portal */}
      <Route path="/tutor/login" component={TutorLoginPage} />
      <Route path="/tutor/dashboard">
        {() => <TutorDashboardLayout><TutorDashboard /></TutorDashboardLayout>}
      </Route>
      <Route path="/tutor/bookings">
        {() => <TutorDashboardLayout><TutorBookings /></TutorDashboardLayout>}
      </Route>
      <Route path="/tutor/earnings">
        {() => <TutorDashboardLayout><TutorEarnings /></TutorDashboardLayout>}
      </Route>
      <Route path="/tutor/students">
        {() => <TutorDashboardLayout><TutorStudents /></TutorDashboardLayout>}
      </Route>
      <Route path="/tutor/reviews">
        {() => <TutorDashboardLayout><TutorReviews /></TutorDashboardLayout>}
      </Route>
      <Route path="/tutor/profile">
        {() => <TutorDashboardLayout><TutorProfilePage2 /></TutorDashboardLayout>}
      </Route>
      <Route path="/tutor/availability">
        {() => <TutorDashboardLayout><TutorAvailability /></TutorDashboardLayout>}
      </Route>
      <Route path="/tutor/trial-sessions">
        {() => <TutorDashboardLayout><TutorTrialSessions /></TutorDashboardLayout>}
      </Route>
      <Route path="/tutor/conversations">
        {() => <TutorDashboardLayout><TutorConversationsPage /></TutorDashboardLayout>}
      </Route>
      <Route path="/tutor">
        {() => <TutorDashboardLayout><TutorDashboard /></TutorDashboardLayout>}
      </Route>

      <Route path="/subjects" component={SubjectsPage} />
      <Route path="/packages/:id/checkout" component={PackageCheckoutPage} />
      <Route path="/packages" component={PackagesPage} />
      <Route path="/trial-booking" component={TrialBookingPage} />
      <Route path="/trial-status" component={TrialStatusPage} />
      <Route path="/become-tutor" component={BecomeTutorPage} />
      <Route path="/annual-report" component={AnnualReportPage} />
      <Route path="/insurance" component={InsurancePage} />
      <Route path="/contact" component={ContactPage} />
      <Route path="/library" component={LibraryPage} />
      <Route path="/courses" component={CoursesPage} />
      <Route path="/courses/:id/enroll" component={CourseEnrollPage} />
      <Route path="/courses/:id/learn" component={CourseLearnPage} />
      <Route path="/courses/:id" component={CourseDetailPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <PlatformSettingsProvider>
        <AuthProvider>
          <TutorAuthProvider>
            <TooltipProvider>
              <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
                <Router />
              </WouterRouter>
              <ChatWidget />
              <Toaster />
            </TooltipProvider>
          </TutorAuthProvider>
        </AuthProvider>
      </PlatformSettingsProvider>
    </QueryClientProvider>
  );
}

export default App;
