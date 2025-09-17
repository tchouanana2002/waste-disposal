import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { MapPin, Clock, CheckCircle, Play, Pause } from "lucide-react";

interface WasteReport {
  id: string;
  title: string;
  description: string;
  waste_type: string;
  location_name: string;
  status: string;
  urgency_level: number;
  created_at: string;
  profiles: {
    full_name: string;
  };
}

const CollectorDashboard = () => {
  const [assignedReports, setAssignedReports] = useState<WasteReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { profile } = useAuth();
  const { toast } = useToast();

  const fetchAssignedReports = async () => {
    if (!profile) return;

    try {
      const { data, error } = await supabase
        .from('waste_reports')
        .select(`
          *,
          profiles!waste_reports_citizen_id_fkey (full_name)
        `)
        .eq('assigned_to', profile.id)
        .in('status', ['assigned', 'in_progress'])
        .order('urgency_level', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching reports:', error);
      } else {
        setAssignedReports(data || []);
      }
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignedReports();
  }, [profile]);

  const updateReportStatus = async (reportId: string, newStatus: 'assigned' | 'in_progress' | 'pending' | 'completed' | 'cancelled') => {
    if (!profile) return;

    try {
      const { error: reportError } = await supabase
        .from('waste_reports')
        .update({ status: newStatus })
        .eq('id', reportId);

      if (reportError) {
        toast({
          title: "Error",
          description: reportError.message,
          variant: "destructive",
        });
        return;
      }

      // Add status update record
      const { error: statusError } = await supabase
        .from('status_updates')
        .insert({
          report_id: reportId,
          updated_by: profile.id,
          new_status: newStatus,
        });

      if (statusError) {
        console.error('Error creating status update:', statusError);
      }

      toast({
        title: "Status updated",
        description: `Report status changed to ${newStatus.replace('_', ' ')}.`,
      });
      
      fetchAssignedReports();
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      });
    }
  };

  const formatWasteType = (type: string) => {
    return type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' ');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getUrgencyColor = (level: number) => {
    if (level <= 2) return "border-success";
    if (level <= 3) return "border-warning";
    return "border-destructive";
  };

  const assignedCount = assignedReports.filter(r => r.status === 'assigned').length;
  const inProgressCount = assignedReports.filter(r => r.status === 'in_progress').length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Collector Dashboard</h2>
        <p className="text-muted-foreground">
          Manage your assigned waste collection tasks
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-primary" />
              <div className="text-2xl font-bold">{assignedCount}</div>
            </div>
            <p className="text-xs text-muted-foreground">Assigned Tasks</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Play className="h-4 w-4 text-accent" />
              <div className="text-2xl font-bold">{inProgressCount}</div>
            </div>
            <p className="text-xs text-muted-foreground">In Progress</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-4 w-4 text-success" />
              <div className="text-2xl font-bold">{assignedReports.length}</div>
            </div>
            <p className="text-xs text-muted-foreground">Total Active</p>
          </CardContent>
        </Card>
      </div>

      {/* Assigned Tasks */}
      <Card>
        <CardHeader>
          <CardTitle>Assigned Tasks</CardTitle>
          <CardDescription>
            Your assigned waste collection tasks
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-4">
              <p className="text-muted-foreground">Loading tasks...</p>
            </div>
          ) : assignedReports.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No active tasks</p>
              <p className="text-sm text-muted-foreground">
                All assigned tasks have been completed
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {assignedReports.map((report) => (
                <div 
                  key={report.id} 
                  className={`border rounded-lg p-4 ${getUrgencyColor(report.urgency_level)} border-l-4`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="font-medium">{report.title}</h4>
                        <Badge variant={report.status === 'assigned' ? 'secondary' : 'default'}>
                          {report.status === 'assigned' ? 'Assigned' : 'In Progress'}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground space-y-1">
                        <p>Reported by: {report.profiles?.full_name}</p>
                        <p>Type: {formatWasteType(report.waste_type)}</p>
                        <div className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          <span>{report.location_name}</span>
                        </div>
                        <p>Urgency: Level {report.urgency_level}/5</p>
                        <p>Assigned: {formatDate(report.created_at)}</p>
                      </div>
                    </div>
                    
                    <div className="flex flex-col gap-2 ml-4">
                      {report.status === 'assigned' && (
                        <Button 
                          size="sm"
                          onClick={() => updateReportStatus(report.id, 'in_progress')}
                          className="flex items-center gap-1"
                        >
                          <Play className="h-3 w-3" />
                          Start
                        </Button>
                      )}
                      
                      {report.status === 'in_progress' && (
                        <Button 
                          size="sm"
                          onClick={() => updateReportStatus(report.id, 'completed')}
                          className="flex items-center gap-1"
                        >
                          <CheckCircle className="h-3 w-3" />
                          Complete
                        </Button>
                      )}
                    </div>
                  </div>
                  
                  {report.description && (
                    <p className="text-sm text-muted-foreground italic border-t pt-2">
                      "{report.description}"
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default CollectorDashboard;