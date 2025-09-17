import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { MapPin, Clock, AlertTriangle, Users, CheckCircle, Trash2 } from "lucide-react";

interface WasteReport {
  id: string;
  title: string;
  description: string;
  waste_type: string;
  location_name: string;
  status: string;
  urgency_level: number;
  created_at: string;
  citizen_id: string;
  assigned_to?: string;
  profiles: {
    full_name: string;
  };
}

interface Collector {
  id: string;
  full_name: string;
}

const DispatcherDashboard = () => {
  const [reports, setReports] = useState<WasteReport[]>([]);
  const [collectors, setCollectors] = useState<Collector[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { profile } = useAuth();
  const { toast } = useToast();

  const fetchReports = async () => {
    try {
      const { data, error } = await supabase
        .from('waste_reports')
        .select(`
          *,
          profiles!waste_reports_citizen_id_fkey (full_name)
        `)
        .order('urgency_level', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching reports:', error);
      } else {
        setReports(data || []);
      }
    } catch (error) {
      console.error('Error fetching reports:', error);
    }
  };

  const fetchCollectors = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name')
        .eq('role', 'collector');

      if (error) {
        console.error('Error fetching collectors:', error);
      } else {
        setCollectors(data || []);
      }
    } catch (error) {
      console.error('Error fetching collectors:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
    fetchCollectors();
  }, []);

  const assignReport = async (reportId: string, collectorId: string) => {
    if (!profile) return;

    try {
      const { error } = await supabase
        .from('waste_reports')
        .update({
          assigned_to: collectorId,
          assigned_by: profile.id,
          status: 'assigned'
        })
        .eq('id', reportId);

      if (error) {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Report assigned",
          description: "The report has been assigned to a collector.",
        });
        fetchReports();
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      });
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4" />;
      case 'assigned':
        return <Users className="h-4 w-4" />;
      case 'in_progress':
        return <Trash2 className="h-4 w-4" />;
      case 'completed':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <AlertTriangle className="h-4 w-4" />;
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

  const getUrgencyColor = (level: number) => {
    if (level <= 2) return "border-success";
    if (level <= 3) return "border-warning";
    return "border-destructive";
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

  const pendingReports = reports.filter(r => r.status === 'pending');
  const assignedReports = reports.filter(r => r.status === 'assigned');
  const inProgressReports = reports.filter(r => r.status === 'in_progress');
  const completedToday = reports.filter(r => 
    r.status === 'completed' && 
    new Date(r.created_at).toDateString() === new Date().toDateString()
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Dispatcher Dashboard</h2>
        <p className="text-muted-foreground">
          Manage and assign waste collection reports to collection teams
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-warning" />
              <div className="text-2xl font-bold">{pendingReports.length}</div>
            </div>
            <p className="text-xs text-muted-foreground">Pending Reports</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4 text-primary" />
              <div className="text-2xl font-bold">{assignedReports.length}</div>
            </div>
            <p className="text-xs text-muted-foreground">Assigned Reports</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Trash2 className="h-4 w-4 text-accent" />
              <div className="text-2xl font-bold">{inProgressReports.length}</div>
            </div>
            <p className="text-xs text-muted-foreground">In Progress</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-4 w-4 text-success" />
              <div className="text-2xl font-bold">{completedToday.length}</div>
            </div>
            <p className="text-xs text-muted-foreground">Completed Today</p>
          </CardContent>
        </Card>
      </div>

      {/* Reports Management */}
      <Card>
        <CardHeader>
          <CardTitle>Waste Reports</CardTitle>
          <CardDescription>
            Assign pending reports to collection teams and monitor progress
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-4">
              <p className="text-muted-foreground">Loading reports...</p>
            </div>
          ) : reports.length === 0 ? (
            <div className="text-center py-8">
              <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No reports available</p>
            </div>
          ) : (
            <div className="space-y-4">
              {reports.map((report) => (
                <div 
                  key={report.id} 
                  className={`border rounded-lg p-4 ${getUrgencyColor(report.urgency_level)} border-l-4`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-medium">{report.title}</h4>
                        <Badge variant={getStatusVariant(report.status)} className="flex items-center gap-1">
                          {getStatusIcon(report.status)}
                          {report.status.replace('_', ' ')}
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
                        <p>Submitted: {formatDate(report.created_at)}</p>
                      </div>
                    </div>
                    
                    {report.status === 'pending' && (
                      <div className="flex items-center gap-2 ml-4">
                        <Select 
                          onValueChange={(collectorId) => assignReport(report.id, collectorId)}
                        >
                          <SelectTrigger className="w-48">
                            <SelectValue placeholder="Assign to collector" />
                          </SelectTrigger>
                          <SelectContent>
                            {collectors.map((collector) => (
                              <SelectItem key={collector.id} value={collector.id}>
                                {collector.full_name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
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

export default DispatcherDashboard;