import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Calendar, Plus, Clock, Target, CheckCircle2, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

interface StudySession {
  id: string;
  subject: string;
  topic: string;
  duration: number;
  scheduled_time: string;
  priority: "high" | "medium" | "low";
  completed: boolean;
}

const StudyPlanner = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [newSession, setNewSession] = useState({
    subject: "",
    topic: "",
    duration: 60,
    scheduledTime: "",
    priority: "medium" as "high" | "medium" | "low",
  });

  const [showAddForm, setShowAddForm] = useState(false);

  // Fetch sessions from database
  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ["study-sessions"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from("study_sessions")
        .select("*")
        .order("scheduled_time", { ascending: true });

      if (error) throw error;
      return data as StudySession[];
    },
  });

  // Add session mutation
  const addSessionMutation = useMutation({
    mutationFn: async (session: typeof newSession) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase.from("study_sessions").insert({
        user_id: user.id,
        subject: session.subject,
        topic: session.topic,
        duration: session.duration,
        scheduled_time: session.scheduledTime,
        priority: session.priority,
        completed: false,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["study-sessions"] });
      setNewSession({
        subject: "",
        topic: "",
        duration: 60,
        scheduledTime: "",
        priority: "medium",
      });
      setShowAddForm(false);
      toast({
        title: "Session Added",
        description: "Your study session has been scheduled successfully!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Delete session mutation
  const deleteSessionMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("study_sessions")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["study-sessions"] });
      toast({
        title: "Session Deleted",
        description: "Study session has been removed successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Complete session mutation (deletes the session)
  const completeSessionMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("study_sessions")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["study-sessions"] });
      toast({
        title: "Session Completed! ✅",
        description: "Your study session has been marked as complete and removed.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const addSession = () => {
    if (!newSession.subject || !newSession.topic || !newSession.scheduledTime) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    addSessionMutation.mutate(newSession);
  };

  const deleteSession = (id: string) => {
    deleteSessionMutation.mutate(id);
  };

  const toggleSession = (id: string) => {
    completeSessionMutation.mutate(id);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "destructive";
      case "medium":
        return "default";
      case "low":
        return "secondary";
      default:
        return "default";
    }
  };

  const totalSessions = sessions.length;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Study Planner</h1>
          <p className="text-sm sm:text-base text-gray-600">Plan and track your study sessions</p>
        </div>
        <Button
          onClick={() => setShowAddForm(!showAddForm)}
          className="w-full sm:w-auto flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Add Session
        </Button>
      </div>

      {/* Progress Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs sm:text-sm text-gray-600">Total Sessions</p>
              <p className="text-xl sm:text-2xl font-bold text-gray-900">{totalSessions}</p>
            </div>
            <Calendar className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600" />
          </div>
        </Card>

        <Card className="p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs sm:text-sm text-gray-600">Scheduled</p>
              <p className="text-xl sm:text-2xl font-bold text-gray-900">{totalSessions}</p>
            </div>
            <CheckCircle2 className="h-6 w-6 sm:h-8 sm:w-8 text-green-600" />
          </div>
        </Card>
      </div>

      {/* Add Session Form */}
      {showAddForm && (
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg sm:text-xl">Add New Study Session</CardTitle>
            <CardDescription className="text-sm">Schedule your next study session</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                <Input
                  placeholder="e.g., Mathematics"
                  value={newSession.subject}
                  onChange={(e) => setNewSession(prev => ({ ...prev, subject: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Topic</label>
                <Input
                  placeholder="e.g., Calculus - Integration"
                  value={newSession.topic}
                  onChange={(e) => setNewSession(prev => ({ ...prev, topic: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Duration (minutes)</label>
                <Input
                  type="number"
                  min="15"
                  max="300"
                  value={newSession.duration}
                  onChange={(e) => setNewSession(prev => ({ ...prev, duration: parseInt(e.target.value) }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Scheduled Time</label>
                <Input
                  type="datetime-local"
                  value={newSession.scheduledTime}
                  onChange={(e) => setNewSession(prev => ({ ...prev, scheduledTime: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                <select
                  className="w-full p-2 border border-gray-300 rounded-md text-sm"
                  value={newSession.priority}
                  onChange={(e) => setNewSession(prev => ({ ...prev, priority: e.target.value as "high" | "medium" | "low" }))}
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-4">
              <Button onClick={addSession} className="flex-1 sm:flex-none" disabled={addSessionMutation.isPending}>
                {addSessionMutation.isPending ? "Adding..." : "Add Session"}
              </Button>
              <Button variant="outline" onClick={() => setShowAddForm(false)} className="flex-1 sm:flex-none">
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sessions List */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
            <Target className="h-5 w-5 text-green-500" />
            Scheduled Sessions
          </CardTitle>
          <CardDescription className="text-sm">Your upcoming study sessions</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 sm:space-y-4">
          {sessions.length === 0 ? (
            <p className="text-center text-gray-500 py-8 text-sm sm:text-base">No study sessions scheduled yet. Add your first session!</p>
          ) : (
            sessions.map((session) => (
              <div
                key={session.id}
                className="p-3 sm:p-4 rounded-lg border-2 bg-white border-gray-200 hover:border-blue-300 transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                      <h3 className="font-medium text-sm sm:text-base text-gray-900">
                        {session.subject} - {session.topic}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        <Badge variant={getPriorityColor(session.priority) as any} className="text-xs">
                          {session.priority}
                        </Badge>
                      </div>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 mt-2 text-xs sm:text-sm text-gray-600">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3 sm:h-4 sm:w-4" />
                        {session.duration} minutes
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3 sm:h-4 sm:w-4" />
                        {new Date(session.scheduled_time).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => toggleSession(session.id)}
                      className="flex-1 sm:flex-none text-xs sm:text-sm"
                      disabled={completeSessionMutation.isPending}
                    >
                      Mark Complete
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteSession(session.id)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      disabled={deleteSessionMutation.isPending}
                    >
                      <Trash2 className="h-3 w-3 sm:h-4 sm:w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default StudyPlanner;
