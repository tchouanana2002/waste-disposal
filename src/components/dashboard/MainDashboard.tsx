import { useAuth } from "@/hooks/useAuth";
import Header from "./Header";
import CitizenDashboard from "./citizen/CitizenDashboard";
import DispatcherDashboard from "./dispatcher/DispatcherDashboard";
import CollectorDashboard from "./collector/CollectorDashboard";

const MainDashboard = () => {
  const { profile, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return null; // Auth component will handle redirection
  }

  const renderDashboard = () => {
    switch (profile.role) {
      case 'citizen':
        return <CitizenDashboard />;
      case 'dispatcher':
        return <DispatcherDashboard />;
      case 'collector':
        return <CollectorDashboard />;
      case 'admin':
        return <DispatcherDashboard />; // Admin can use dispatcher dashboard for now
      default:
        return <CitizenDashboard />; // Default to citizen dashboard
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-6 py-8">
        {renderDashboard()}
      </main>
    </div>
  );
};

export default MainDashboard;