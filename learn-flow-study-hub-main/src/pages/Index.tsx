
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Calendar, BookOpen, MessageCircle, Bell, Target, Clock, CheckCircle2, Star, TrendingUp, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import StudyPlanner from "@/components/StudyPlanner";
import AIChatTutor from "@/components/AIChatTutor";
import NoteSummarizer from "@/components/NoteSummarizer";
import TaskReminders from "@/components/TaskReminders";

const Index = () => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast({
      title: "Logged out",
      description: "You have been successfully logged out.",
    });
    navigate("/auth");
  };
  
  // Dynamic stats that start from 0 and increase based on student progress
  const [studyStreak, setStudyStreak] = useState(0);
  const [hoursThisWeek, setHoursThisWeek] = useState(0);
  const [tasksCompleted, setTasksCompleted] = useState(0);
  const [averageScore, setAverageScore] = useState(0);

  // Simulate progress tracking - in a real app, this would come from actual user data
  useEffect(() => {
    // Check for stored progress in localStorage or initialize
    const storedStreak = localStorage.getItem('studyStreak') || '0';
    const storedHours = localStorage.getItem('hoursThisWeek') || '0';
    const storedTasks = localStorage.getItem('tasksCompleted') || '0';
    const storedScore = localStorage.getItem('averageScore') || '0';

    setStudyStreak(parseInt(storedStreak));
    setHoursThisWeek(parseFloat(storedHours));
    setTasksCompleted(parseInt(storedTasks));
    setAverageScore(parseInt(storedScore));
  }, []);

  // Automatic progress simulation
  useEffect(() => {
    const interval = setInterval(() => {
      // Simulate random study activity
      const activities = [
        () => updateProgress('streak', Math.random() > 0.8 ? 1 : 0), // 20% chance to increase streak
        () => updateProgress('hours', Math.random() * 0.5), // Random hours up to 0.5
        () => updateProgress('tasks', Math.random() > 0.7 ? 1 : 0), // 30% chance to complete a task
        () => updateProgress('score', Math.random() > 0.6 ? Math.floor(Math.random() * 3) : 0), // 40% chance to improve score
      ];

      // Run a random activity
      const randomActivity = activities[Math.floor(Math.random() * activities.length)];
      randomActivity();

      // Randomly update subject progress
      const subjects = ['Mathematics', 'Physics', 'Chemistry', 'History'];
      const randomSubject = subjects[Math.floor(Math.random() * subjects.length)];
      if (Math.random() > 0.6) { // 40% chance to update subject progress
        updateSubjectProgress(randomSubject, Math.floor(Math.random() * 3) + 1);
      }
    }, 24 * 60 * 60 * 1000); // Update every 24 hours

    return () => clearInterval(interval);
  }, []);

  // Function to update progress (this would be called when students complete activities)
  const updateProgress = (type: string, value: number) => {
    switch (type) {
      case 'streak':
        setStudyStreak(prev => {
          const newValue = prev + value;
          localStorage.setItem('studyStreak', newValue.toString());
          return newValue;
        });
        break;
      case 'hours':
        setHoursThisWeek(prev => {
          const newValue = prev + value;
          localStorage.setItem('hoursThisWeek', newValue.toString());
          return newValue;
        });
        break;
      case 'tasks':
        setTasksCompleted(prev => {
          const newValue = prev + value;
          localStorage.setItem('tasksCompleted', newValue.toString());
          return newValue;
        });
        break;
      case 'score':
        setAverageScore(prev => {
          const newValue = Math.min(100, prev + value);
          localStorage.setItem('averageScore', newValue.toString());
          return newValue;
        });
        break;
    }
  };

  const upcomingTasks = [];

  const studyStats = [
    { label: "Study Streak", value: `${studyStreak} days`, icon: Star, color: "text-yellow-600" },
    { label: "Hours This Week", value: `${hoursThisWeek.toFixed(1)}`, icon: Clock, color: "text-blue-600" },
    { label: "Tasks Completed", value: `${tasksCompleted}`, icon: CheckCircle2, color: "text-green-600" },
    { label: "Average Score", value: `${averageScore}%`, icon: TrendingUp, color: "text-purple-600" },
  ];

  // Dynamic subject progress that starts from 0%
  const [subjects, setSubjects] = useState([
    { name: "Mathematics", progress: 0, nextTopic: "Integration", color: "bg-blue-500" },
    { name: "Physics", progress: 0, nextTopic: "Quantum Mechanics", color: "bg-purple-500" },
    { name: "Chemistry", progress: 0, nextTopic: "Organic Compounds", color: "bg-green-500" },
    { name: "History", progress: 0, nextTopic: "Industrial Revolution", color: "bg-orange-500" },
  ]);

  // Function to update subject progress
  const updateSubjectProgress = (subjectName: string, increment: number) => {
    setSubjects(prev => prev.map(subject => 
      subject.name === subjectName 
        ? { ...subject, progress: Math.min(100, subject.progress + increment) }
        : subject
    ));
  };

  // Function to clear all progress back to 0
  const clearProgress = () => {
    setStudyStreak(0);
    setHoursThisWeek(0);
    setTasksCompleted(0);
    setAverageScore(0);
    setSubjects(prev => prev.map(subject => ({ ...subject, progress: 0 })));
    
    // Clear localStorage
    localStorage.removeItem('studyStreak');
    localStorage.removeItem('hoursThisWeek');
    localStorage.removeItem('tasksCompleted');
    localStorage.removeItem('averageScore');
  };

  const renderDashboard = () => (
    <div className="space-y-4 sm:space-y-6">
      {/* Welcome Section */}
      <div className="text-center py-6 sm:py-8 bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg border">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Welcome back, Student! 📚</h1>
        <p className="text-gray-600 text-base sm:text-lg px-4">Your progress is being tracked automatically as you study!</p>
        <div className="flex justify-center mt-4">
          <Button 
            onClick={clearProgress}
            variant="outline" 
            className="text-sm text-red-600 hover:text-red-700"
          >
            Reset Progress
          </Button>
        </div>
        <p className="text-xs text-gray-500 mt-2">Progress updates automatically every 24 hours</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {studyStats.map((stat, index) => (
          <Card key={index} className="p-3 sm:p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm text-gray-600">{stat.label}</p>
                <p className="text-xl sm:text-2xl font-bold text-gray-900">{stat.value}</p>
              </div>
              <stat.icon className={`h-6 w-6 sm:h-8 sm:w-8 ${stat.color}`} />
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6">
        {/* Upcoming Tasks */}
        <Card>
          <CardHeader className="pb-3 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
              <Bell className="h-4 w-4 sm:h-5 sm:w-5 text-orange-500" />
              Upcoming Tasks
            </CardTitle>
            <CardDescription className="text-sm">Don't miss any deadlines!</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 sm:space-y-3">
            {upcomingTasks.map((task) => (
              <div key={task.id} className="flex items-center justify-between p-2 sm:p-3 bg-gray-50 rounded-lg">
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-sm sm:text-base text-gray-900 truncate">{task.title}</h3>
                  <p className="text-xs sm:text-sm text-gray-600">{task.dueDate}</p>
                </div>
                <div className="flex items-center gap-2 ml-2">
                  <Badge variant={task.priority === "high" ? "destructive" : task.priority === "medium" ? "default" : "secondary"} className="text-xs">
                    {task.priority}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Subject Progress */}
        <Card>
          <CardHeader className="pb-3 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
              <Target className="h-4 w-4 sm:h-5 sm:w-5 text-green-500" />
              Subject Progress
            </CardTitle>
            <CardDescription className="text-sm">Track your learning journey</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 sm:space-y-4">
            {subjects.map((subject, index) => (
              <div key={index} className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-sm sm:text-base text-gray-900">{subject.name}</span>
                  <span className="text-xs sm:text-sm text-gray-600">{subject.progress}%</span>
                </div>
                <Progress value={subject.progress} className="h-2" />
                <p className="text-xs text-gray-500">Next: {subject.nextTopic}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader className="pb-3 sm:pb-4">
          <CardTitle className="text-lg sm:text-xl">Quick Actions</CardTitle>
          <CardDescription className="text-sm">Jump into your study tools</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
            <Button
              onClick={() => setActiveTab("planner")}
              className="h-16 sm:h-20 flex flex-col items-center justify-center gap-1 sm:gap-2 text-xs sm:text-sm"
              variant="outline"
            >
              <Calendar className="h-4 w-4 sm:h-6 sm:w-6" />
              Study Planner
            </Button>
            <Button
              onClick={() => setActiveTab("chat")}
              className="h-16 sm:h-20 flex flex-col items-center justify-center gap-1 sm:gap-2 text-xs sm:text-sm"
              variant="outline"
            >
              <MessageCircle className="h-4 w-4 sm:h-6 sm:w-6" />
              AI Tutor
            </Button>
            <Button
              onClick={() => setActiveTab("summarizer")}
              className="h-16 sm:h-20 flex flex-col items-center justify-center gap-1 sm:gap-2 text-xs sm:text-sm"
              variant="outline"
            >
              <BookOpen className="h-4 w-4 sm:h-6 sm:w-6" />
              Summarizer
            </Button>
            <Button
              onClick={() => setActiveTab("reminders")}
              className="h-16 sm:h-20 flex flex-col items-center justify-center gap-1 sm:gap-2 text-xs sm:text-sm"
              variant="outline"
            >
              <Bell className="h-4 w-4 sm:h-6 sm:w-6" />
              Reminders
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Navigation */}
      <nav className="bg-white shadow-sm border-b sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <div className="flex justify-between items-center h-14 sm:h-16">
            <div className="flex items-center gap-2">
              <BookOpen className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600" />
              <h1 className="text-lg sm:text-xl font-bold text-gray-900">StudyMate</h1>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="ml-2 sm:ml-4 flex items-center gap-1 sm:gap-2 min-h-[40px]"
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Logout</span>
              </Button>
            </div>
            
            {/* Mobile-friendly Navigation with better touch targets */}
            <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto scrollbar-hide">
              <Button
                variant={activeTab === "dashboard" ? "default" : "ghost"}
                onClick={() => setActiveTab("dashboard")}
                className="min-h-[44px] px-3 sm:px-4 text-xs sm:text-sm whitespace-nowrap"
              >
                Dashboard
              </Button>
              <Button
                variant={activeTab === "planner" ? "default" : "ghost"}
                onClick={() => setActiveTab("planner")}
                className="min-h-[44px] px-3 sm:px-4 text-xs sm:text-sm whitespace-nowrap"
              >
                Planner
              </Button>
              <Button
                variant={activeTab === "chat" ? "default" : "ghost"}
                onClick={() => setActiveTab("chat")}
                className="min-h-[44px] px-3 sm:px-4 text-xs sm:text-sm whitespace-nowrap"
              >
                AI Tutor
              </Button>
              <Button
                variant={activeTab === "summarizer" ? "default" : "ghost"}
                onClick={() => setActiveTab("summarizer")}
                className="min-h-[44px] px-3 sm:px-4 text-xs sm:text-sm whitespace-nowrap"
              >
                Summarizer
              </Button>
              <Button
                variant={activeTab === "reminders" ? "default" : "ghost"}
                onClick={() => setActiveTab("reminders")}
                className="min-h-[44px] px-3 sm:px-4 text-xs sm:text-sm whitespace-nowrap"
              >
                Reminders
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6 lg:py-8">
        {activeTab === "dashboard" && renderDashboard()}
        {activeTab === "planner" && <StudyPlanner />}
        {activeTab === "chat" && <AIChatTutor />}
        {activeTab === "summarizer" && <NoteSummarizer />}
        {activeTab === "reminders" && <TaskReminders />}
      </main>
    </div>
  );
};

export default Index;
