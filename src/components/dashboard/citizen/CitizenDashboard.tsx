import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import ReportWasteForm from "./ReportWasteForm";
import { AlertCircle, Clock, CheckCircle, FileText, Trash2 } from "lucide-react";

interface WasteReport {
  id: string;
  title: string;
  description: string;
  waste_type: string;
  location_name: string;
  status: string;
  urgency_level: number;
  created_at: string;
}

const CitizenDashboard = () => {
  const [reports, setReports] = useState<WasteReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { profile } = useAuth();

  const fetchReports = async () => {
    if (!profile) return;

    try {
      const { data, error } = await supabase
        .from('waste_reports')
        .select('*')
        .eq('citizen_id', profile.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching reports:', error);
      } else {
        setReports(data || []);
      }
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [profile]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4" />;
      case 'assigned':
        return <FileText className="h-4 w-4" />;
      case 'in_progress':
        return <Trash2 className="h-4 w-4" />;
      case 'completed':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'pending':
        return 'secondary';
      case 'assigned':
        return 'outline';
      case 'in_progress':
        return 'default';
      case 'completed':
        return 'default';
      default:
        return 'outline';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending':
        return 'Pending';
      case 'assigned':
        return 'Assigned';
      case 'in_progress':
        return 'In Progress';
      case 'completed':
        return 'Completed';
      default:
        return status;
    }
  };

  const formatWasteType = (type: string) => {
    return type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' ');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Citizen Dashboard</h2>
        <p className="text-muted-foreground">
          Report waste issues and track their resolution progress
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <ReportWasteForm onReportSubmitted={fetchReports} />
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>My Reports</CardTitle>
              <CardDescription>
                Track the status of your submitted waste reports
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-4">
                  <p className="text-muted-foreground">Loading reports...</p>
                </div>
              ) : reports.length === 0 ? (
                <div className="text-center py-8">
                  <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No reports submitted yet</p>
                  <p className="text-sm text-muted-foreground">
                    Submit your first waste report to get started
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {reports.slice(0, 5).map((report) => (
                    <div key={report.id} className="border rounded-lg p-4">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium">{report.title}</h4>
                        <Badge variant={getStatusVariant(report.status)} className="flex items-center gap-1">
                          {getStatusIcon(report.status)}
                          {getStatusLabel(report.status)}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground space-y-1">
                        <p>Type: {formatWasteType(report.waste_type)}</p>
                        <p>Location: {report.location_name}</p>
                        <p>Submitted: {formatDate(report.created_at)}</p>
                      </div>
                    </div>
                  ))}
                  {reports.length > 5 && (
                    <p className="text-sm text-muted-foreground text-center">
                      And {reports.length - 5} more reports...
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default CitizenDashboard;