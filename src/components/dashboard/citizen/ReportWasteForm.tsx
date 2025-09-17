import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { MapPin, Camera, AlertTriangle } from "lucide-react";

interface ReportData {
  title: string;
  description: string;
  waste_type: string;
  location_name: string;
  urgency_level: number;
}

const ReportWasteForm = ({ onReportSubmitted }: { onReportSubmitted?: () => void }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reportData, setReportData] = useState<ReportData>({
    title: "",
    description: "",
    waste_type: "",
    location_name: "",
    urgency_level: 1
  });
  
  const { profile } = useAuth();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    setIsSubmitting(true);

    try {
      const { error } = await supabase
        .from('waste_reports')
        .insert({
          citizen_id: profile.id,
          title: reportData.title,
          description: reportData.description,
          waste_type: reportData.waste_type as any,
          location_name: reportData.location_name,
          urgency_level: reportData.urgency_level,
        });

      if (error) {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Report submitted!",
          description: "Your waste report has been submitted successfully.",
        });
        
        // Reset form
        setReportData({
          title: "",
          description: "",
          waste_type: "",
          location_name: "",
          urgency_level: 1
        });
        
        onReportSubmitted?.();
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getUrgencyLabel = (level: number) => {
    switch (level) {
      case 1: return "Low";
      case 2: return "Medium-Low";
      case 3: return "Medium";
      case 4: return "Medium-High";
      case 5: return "High";
      default: return "Low";
    }
  };

  const getUrgencyColor = (level: number) => {
    if (level <= 2) return "text-success";
    if (level <= 3) return "text-warning";
    return "text-destructive";
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-accent" />
          Report Waste Issue
        </CardTitle>
        <CardDescription>
          Help keep your community clean by reporting waste accumulation
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={reportData.title}
              onChange={(e) => setReportData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Brief description of the issue"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="waste_type">Waste Type</Label>
            <Select 
              value={reportData.waste_type} 
              onValueChange={(value) => setReportData(prev => ({ ...prev, waste_type: value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select waste type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="household">Household Waste</SelectItem>
                <SelectItem value="recyclable">Recyclable Materials</SelectItem>
                <SelectItem value="organic">Organic Waste</SelectItem>
                <SelectItem value="hazardous">Hazardous Materials</SelectItem>
                <SelectItem value="bulky">Bulky Items</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="location">Location</Label>
            <div className="flex gap-2">
              <Input
                id="location"
                value={reportData.location_name}
                onChange={(e) => setReportData(prev => ({ ...prev, location_name: e.target.value }))}
                placeholder="Street address or landmark"
                required
              />
              <Button type="button" variant="outline" size="icon">
                <MapPin className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={reportData.description}
              onChange={(e) => setReportData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Detailed description of the waste issue..."
              rows={3}
            />
          </div>

          <div className="space-y-4">
            <Label>Urgency Level</Label>
            <div className="px-2">
              <Slider
                value={[reportData.urgency_level]}
                onValueChange={(value) => setReportData(prev => ({ ...prev, urgency_level: value[0] }))}
                max={5}
                min={1}
                step={1}
                className="w-full"
              />
              <div className="flex justify-between text-sm text-muted-foreground mt-1">
                <span>Low</span>
                <span className={getUrgencyColor(reportData.urgency_level)}>
                  {getUrgencyLabel(reportData.urgency_level)}
                </span>
                <span>High</span>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <Button type="button" variant="outline" className="flex-1">
              <Camera className="mr-2 h-4 w-4" />
              Add Photos
            </Button>
            <Button type="submit" className="flex-1" disabled={isSubmitting}>
              {isSubmitting ? "Submitting..." : "Submit Report"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default ReportWasteForm;