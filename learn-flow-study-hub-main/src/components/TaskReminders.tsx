import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Bell, Plus, Calendar, Clock, AlertTriangle, CheckCircle2, BookOpen } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

interface TaskReminder {
  id: string;
  title: string;
  description: string;
  due_date: string;
  priority: "high" | "medium" | "low";
  type: "homework" | "exam" | "study" | "project";
  completed: boolean;
  subject: string;
}

const TaskReminders = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [newReminder, setNewReminder] = useState({
    title: "",
    description: "",
    dueDate: "",
    priority: "medium" as "high" | "medium" | "low",
    type: "homework" as "homework" | "exam" | "study" | "project",
    subject: "",
  });

  const [showAddForm, setShowAddForm] = useState(false);

  // Fetch reminders from database
  const { data: reminders = [], isLoading } = useQuery({
    queryKey: ["task-reminders"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from("task_reminders")
        .select("*")
        .order("due_date", { ascending: true });

      if (error) throw error;
      return data as TaskReminder[];
    },
  });

  // Add reminder mutation
  const addReminderMutation = useMutation({
    mutationFn: async (reminder: typeof newReminder) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase.from("task_reminders").insert({
        user_id: user.id,
        title: reminder.title,
        description: reminder.description,
        due_date: reminder.dueDate,
        priority: reminder.priority,
        type: reminder.type,
        subject: reminder.subject,
        completed: false,
      });

      if (error) throw error;
      return reminder;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["task-reminders"] });
      setNewReminder({
        title: "",
        description: "",
        dueDate: "",
        priority: "medium",
        type: "homework",
        subject: "",
      });
      setShowAddForm(false);

      // Check if due date is in the past
      const isOverdue = new Date(variables.dueDate) < new Date();
      
      toast({
        title: isOverdue ? "⚠️ Overdue Task Added" : "✅ Reminder Added",
        description: isOverdue 
          ? "Warning: This task's due date has already passed. Please review the deadline." 
          : "Your task reminder has been created successfully!",
        variant: isOverdue ? "destructive" : "default",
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

  // Delete reminder mutation
  const deleteReminderMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("task_reminders")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["task-reminders"] });
      toast({
        title: "Reminder Deleted",
        description: "The task reminder has been removed.",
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

  // Complete reminder mutation (deletes the reminder)
  const completeReminderMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("task_reminders")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["task-reminders"] });
      toast({
        title: "Task Completed! ✅",
        description: "The task has been marked as complete and removed.",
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

  const addReminder = () => {
    if (!newReminder.title || !newReminder.dueDate || !newReminder.subject) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    addReminderMutation.mutate(newReminder);
  };

  const toggleReminder = (id: string) => {
    completeReminderMutation.mutate(id);
  };

  const deleteReminder = (id: string) => {
    deleteReminderMutation.mutate(id);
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

  const getTypeColor = (type: string) => {
    switch (type) {
      case "exam":
        return "destructive";
      case "project":
        return "default";
      case "homework":
        return "secondary";
      case "study":
        return "outline";
      default:
        return "secondary";
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "exam":
        return AlertTriangle;
      case "project":
        return BookOpen;
      case "homework":
        return BookOpen;
      case "study":
        return Clock;
      default:
        return BookOpen;
    }
  };

  const isOverdue = (dueDate: string) => {
    return new Date(dueDate) < new Date();
  };

  const pendingReminders = reminders;
  const overdueCount = reminders.filter(r => isOverdue(r.due_date)).length;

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
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Task Reminders</h1>
          <p className="text-sm sm:text-base text-gray-600">Keep track of your assignments and deadlines</p>
        </div>
        <Button
          onClick={() => setShowAddForm(!showAddForm)}
          className="w-full sm:w-auto flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Add Reminder
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs sm:text-sm text-gray-600">Pending Tasks</p>
              <p className="text-xl sm:text-2xl font-bold text-gray-900">{pendingReminders.length}</p>
            </div>
            <Bell className="h-6 w-6 sm:h-8 sm:w-8 text-orange-600" />
          </div>
        </Card>

        <Card className="p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs sm:text-sm text-gray-600">Overdue</p>
              <p className="text-xl sm:text-2xl font-bold text-red-600">{overdueCount}</p>
            </div>
            <AlertTriangle className="h-6 w-6 sm:h-8 sm:w-8 text-red-600" />
          </div>
        </Card>
      </div>

      {/* Add Reminder Form */}
      {showAddForm && (
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg sm:text-xl">Add New Reminder</CardTitle>
            <CardDescription className="text-sm">Create a new task reminder</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                <Input
                  placeholder="e.g., Math Assignment"
                  value={newReminder.title}
                  onChange={(e) => setNewReminder(prev => ({ ...prev, title: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                <Input
                  placeholder="e.g., Mathematics"
                  value={newReminder.subject}
                  onChange={(e) => setNewReminder(prev => ({ ...prev, subject: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                className="w-full p-2 border border-gray-300 rounded-md text-sm resize-none"
                rows={3}
                placeholder="Additional details about the task..."
                value={newReminder.description}
                onChange={(e) => setNewReminder(prev => ({ ...prev, description: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                <Input
                  type="datetime-local"
                  value={newReminder.dueDate}
                  onChange={(e) => setNewReminder(prev => ({ ...prev, dueDate: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                <select
                  className="w-full p-2 border border-gray-300 rounded-md text-sm"
                  value={newReminder.type}
                  onChange={(e) => setNewReminder(prev => ({ ...prev, type: e.target.value as "homework" | "exam" | "study" | "project" }))}
                >
                  <option value="homework">Homework</option>
                  <option value="exam">Exam</option>
                  <option value="study">Study</option>
                  <option value="project">Project</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                <select
                  className="w-full p-2 border border-gray-300 rounded-md text-sm"
                  value={newReminder.priority}
                  onChange={(e) => setNewReminder(prev => ({ ...prev, priority: e.target.value as "high" | "medium" | "low" }))}
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-4">
              <Button onClick={addReminder} className="flex-1 sm:flex-none" disabled={addReminderMutation.isPending}>
                {addReminderMutation.isPending ? "Adding..." : "Add Reminder"}
              </Button>
              <Button variant="outline" onClick={() => setShowAddForm(false)} className="flex-1 sm:flex-none">
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pending Reminders */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
            <Bell className="h-5 w-5 text-orange-500" />
            Pending Tasks
          </CardTitle>
          <CardDescription className="text-sm">Tasks that need your attention</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 sm:space-y-4">
          {pendingReminders.length === 0 ? (
            <p className="text-center text-gray-500 py-8 text-sm sm:text-base">No pending tasks. Great job staying on top of everything!</p>
          ) : (
            pendingReminders.map((reminder) => {
              const TypeIcon = getTypeIcon(reminder.type);
              const overdue = isOverdue(reminder.due_date);
              
              return (
                <div
                  key={reminder.id}
                  className={`p-3 sm:p-4 rounded-lg border-2 transition-all ${
                    overdue
                      ? "bg-red-50 border-red-200"
                      : "bg-white border-gray-200 hover:border-blue-300"
                  }`}
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start gap-2 mb-2">
                          <TypeIcon className={`h-4 w-4 sm:h-5 sm:w-5 mt-0.5 ${overdue ? 'text-red-600' : 'text-blue-600'}`} />
                          <div className="flex-1 min-w-0">
                            <h3 className={`font-medium text-sm sm:text-base ${overdue ? 'text-red-800' : 'text-gray-900'}`}>
                              {reminder.title}
                            </h3>
                            {reminder.description && (
                              <p className={`text-xs sm:text-sm mt-1 ${overdue ? 'text-red-600' : 'text-gray-600'}`}>
                                {reminder.description}
                              </p>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex flex-wrap gap-2 mb-2">
                          <Badge variant={getTypeColor(reminder.type) as any} className="text-xs">
                            {reminder.type}
                          </Badge>
                          <Badge variant={getPriorityColor(reminder.priority) as any} className="text-xs">
                            {reminder.priority}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {reminder.subject}
                          </Badge>
                          {overdue && (
                            <Badge variant="destructive" className="text-xs">
                              Overdue
                            </Badge>
                          )}
                        </div>
                        
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-xs sm:text-sm text-gray-600">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 sm:h-4 sm:w-4" />
                            Due: {new Date(reminder.due_date).toLocaleString()}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => toggleReminder(reminder.id)}
                        className="flex-1 sm:flex-none text-xs sm:text-sm"
                        disabled={completeReminderMutation.isPending}
                      >
                        Mark Complete
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => deleteReminder(reminder.id)}
                        className="flex-1 sm:flex-none text-xs sm:text-sm text-red-600 hover:text-red-700"
                        disabled={deleteReminderMutation.isPending}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default TaskReminders;
