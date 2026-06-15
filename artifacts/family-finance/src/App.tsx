import { Switch, Route, Router as WouterRouter, useLocation, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { HouseholdProvider, useHousehold } from "@/context/HouseholdContext";
import { AppConfigProvider } from "@/context/AppConfigContext";
import { AppShell } from "@/components/layout/AppShell";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import SetupRequiredPage from "@/pages/SetupRequiredPage";

import LoginPage from "@/pages/LoginPage";
import OnboardingPage from "@/pages/OnboardingPage";
import DashboardPage from "@/pages/DashboardPage";
import AccountsPage from "@/pages/AccountsPage";
import TransactionsPage from "@/pages/TransactionsPage";
import InvestmentsPage from "@/pages/InvestmentsPage";
import GoalsPage from "@/pages/GoalsPage";
import InsurancePage from "@/pages/InsurancePage";
import CardsPage from "@/pages/CardsPage";
import ChecklistPage from "@/pages/ChecklistPage";
import AnnouncementsPage from "@/pages/AnnouncementsPage";
import MembersPage from "@/pages/MembersPage";
import BudgetsPage from "@/pages/BudgetsPage";
import SettingsPage from "@/pages/SettingsPage";
import ImportPage from "@/pages/ImportPage";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="space-y-3 w-64">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    </div>
  );
}

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const { householdId, loading: hhLoading } = useHousehold();
  const [location] = useLocation();

  if (authLoading || hhLoading) return <LoadingScreen />;
  if (!user) return <Redirect to="/login" />;
  if (!householdId && location !== "/onboarding") return <Redirect to="/onboarding" />;

  return (
    <AppConfigProvider>
      <AppShell>{children}</AppShell>
    </AppConfigProvider>
  );
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const { householdId, loading: hhLoading } = useHousehold();

  if (authLoading || hhLoading) return <LoadingScreen />;
  if (user && householdId) return <Redirect to="/dashboard" />;
  if (user && !householdId) return <Redirect to="/onboarding" />;

  return <>{children}</>;
}

function OnboardingRoute({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const { householdId, loading: hhLoading } = useHousehold();

  if (authLoading || hhLoading) return <LoadingScreen />;
  if (!user) return <Redirect to="/login" />;
  if (householdId) return <Redirect to="/dashboard" />;

  return <>{children}</>;
}

function AppRouter() {
  return (
    <Switch>
      <Route path="/login">
        <PublicRoute><LoginPage /></PublicRoute>
      </Route>
      <Route path="/onboarding">
        <OnboardingRoute><OnboardingPage /></OnboardingRoute>
      </Route>
      <Route path="/dashboard">
        <ProtectedLayout><DashboardPage /></ProtectedLayout>
      </Route>
      <Route path="/accounts">
        <ProtectedLayout><AccountsPage /></ProtectedLayout>
      </Route>
      <Route path="/transactions/import">
        <ProtectedLayout><ImportPage /></ProtectedLayout>
      </Route>
      <Route path="/transactions">
        <ProtectedLayout><TransactionsPage /></ProtectedLayout>
      </Route>
      <Route path="/budgets">
        <ProtectedLayout><BudgetsPage /></ProtectedLayout>
      </Route>
      <Route path="/investments">
        <ProtectedLayout><InvestmentsPage /></ProtectedLayout>
      </Route>
      <Route path="/goals">
        <ProtectedLayout><GoalsPage /></ProtectedLayout>
      </Route>
      <Route path="/insurance">
        <ProtectedLayout><InsurancePage /></ProtectedLayout>
      </Route>
      <Route path="/cards">
        <ProtectedLayout><CardsPage /></ProtectedLayout>
      </Route>
      <Route path="/checklist">
        <ProtectedLayout><ChecklistPage /></ProtectedLayout>
      </Route>
      <Route path="/announcements">
        <ProtectedLayout><AnnouncementsPage /></ProtectedLayout>
      </Route>
      <Route path="/members">
        <ProtectedLayout><MembersPage /></ProtectedLayout>
      </Route>
      <Route path="/settings/:tab?">
        <ProtectedLayout><SettingsPage /></ProtectedLayout>
      </Route>
      <Route path="/">
        <Redirect to="/dashboard" />
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  if (!isFirebaseConfigured) {
    return <SetupRequiredPage />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <HouseholdProvider>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <AppRouter />
            </WouterRouter>
            <Toaster position="top-right" richColors />
          </TooltipProvider>
        </HouseholdProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
