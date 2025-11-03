import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileText, Sparkles, Copy, Download, Clock, BookOpen, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";

interface Summary {
  id: number;
  title: string;
  originalText: string;
  summary: string;
  keyPoints: string[];
  summaryType: string;
  timestamp: Date;
  wordCount: {
    original: number;
    summary: number;
  };
}

const NoteSummarizer = () => {
  const { toast } = useToast();
  const [inputText, setInputText] = useState("");
  const [summaryType, setSummaryType] = useState("brief");
  const [isProcessing, setIsProcessing] = useState(false);
  const [summaries, setSummaries] = useState<Summary[]>([]);

  const summaryTypes = [
    { value: "brief", label: "Brief Summary", description: "Quick overview with main points" },
    { value: "detailed", label: "Detailed Summary", description: "Comprehensive summary with examples" },
    { value: "keypoints", label: "Key Points", description: "Bullet points of important concepts" },
    { value: "studyguide", label: "Study Guide", description: "Formatted for exam preparation" },
  ];

  const handleSummarize = async () => {
    if (!inputText.trim()) {
      toast({
        title: "No Text Provided",
        description: "Please enter some text to summarize.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    const SUMMARIZE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/summarize-text`;

    try {
      const response = await fetch(SUMMARIZE_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          text: inputText,
          summaryType
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Request failed with status ${response.status}`);
      }

      const { summary, keyPoints } = await response.json();

      const newSummary: Summary = {
        id: Date.now(),
        title: `Summary - ${new Date().toLocaleDateString()}`,
        originalText: inputText,
        summary,
        keyPoints,
        summaryType,
        timestamp: new Date(),
        wordCount: {
          original: inputText.split(' ').filter(Boolean).length,
          summary: summary.split(' ').filter(Boolean).length
        }
      };

      setSummaries([newSummary, ...summaries]);
      setInputText("");
      setIsProcessing(false);

      toast({
        title: "Summary Generated",
        description: "Your text has been successfully summarized with AI!",
      });
    } catch (error) {
      console.error('Error generating summary:', error);
      setIsProcessing(false);
      
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate summary. Please try again.",
        variant: "destructive",
      });
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied to Clipboard",
      description: "Summary has been copied to your clipboard.",
    });
  };

  const exportSummary = (summary: Summary) => {
    const exportText = `${summary.title}
Generated: ${summary.timestamp.toLocaleDateString()}
Type: ${summary.summaryType}

SUMMARY:
${summary.summary}

KEY POINTS:
${summary.keyPoints.map((point, index) => `${index + 1}. ${point}`).join('\n')}

---
Original word count: ${summary.wordCount.original}
Summary word count: ${summary.wordCount.summary}
Compression ratio: ${Math.round((1 - summary.wordCount.summary / summary.wordCount.original) * 100)}%`;

    const blob = new Blob([exportText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${summary.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.txt`;
    a.click();
    URL.revokeObjectURL(url);

    toast({
      title: "Summary Exported",
      description: "Summary has been downloaded as a text file.",
    });
  };

  const deleteSummary = (id: number) => {
    setSummaries(prev => prev.filter(summary => summary.id !== id));
    toast({
      title: "Summary Deleted",
      description: "Summary has been removed successfully.",
    });
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Note Summarizer</h1>
          <p className="text-sm sm:text-base text-gray-600">Transform lengthy texts into concise, digestible summaries</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Input Section */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="pb-3 sm:pb-4">
              <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                <FileText className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500" />
                Input Text
              </CardTitle>
              <CardDescription className="text-sm">Paste your notes, chapters, or any text you want to summarize</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                placeholder="Paste your text here..."
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="min-h-[200px] sm:min-h-[250px] resize-none text-sm sm:text-base"
                disabled={isProcessing}
              />
              
              <div className="flex justify-end items-center text-xs sm:text-sm text-gray-500">
                <span>{inputText.length} characters, {inputText.split(' ').filter(w => w.length > 0).length} words</span>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Summary Type</label>
                <Select value={summaryType} onValueChange={setSummaryType}>
                  <SelectTrigger className="min-h-[44px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {summaryTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value} className="py-3">
                        <div className="flex flex-col">
                          <span className="text-sm sm:text-base">{type.label}</span>
                          <span className="text-xs text-gray-500">{type.description}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button 
                onClick={handleSummarize} 
                disabled={isProcessing || !inputText.trim()}
                className="w-full min-h-[44px] text-sm sm:text-base"
              >
                {isProcessing ? (
                  <>
                    <Sparkles className="h-4 w-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Generate Summary
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Tips Section */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader className="pb-3 sm:pb-4">
              <CardTitle className="text-base sm:text-lg">Tips for Better Summaries</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs sm:text-sm">
              <div className="flex items-start gap-2">
                <BookOpen className="h-4 w-4 text-blue-500 mt-0.5" />
                <div>
                  <p className="font-medium">Clear Structure</p>
                  <p className="text-gray-600">Well-organized text produces better summaries</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <FileText className="h-4 w-4 text-green-500 mt-0.5" />
                <div>
                  <p className="font-medium">Length Matters</p>
                  <p className="text-gray-600">Longer texts (200+ words) work best</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Clock className="h-4 w-4 text-purple-500 mt-0.5" />
                <div>
                  <p className="font-medium">Choose Right Type</p>
                  <p className="text-gray-600">Brief for quick review, detailed for study</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Previous Summaries */}
      <Card>
        <CardHeader className="pb-3 sm:pb-4">
          <CardTitle className="text-lg sm:text-xl">Recent Summaries</CardTitle>
          <CardDescription className="text-sm">Your previously generated summaries</CardDescription>
        </CardHeader>
        <CardContent>
          {summaries.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <FileText className="h-10 w-10 sm:h-12 sm:w-12 mx-auto mb-4 text-gray-300" />
              <p className="text-sm sm:text-base">No summaries yet</p>
              <p className="text-xs sm:text-sm">Generate your first summary to see it here!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {summaries.map((summary) => (
                <div key={summary.id} className="border rounded-lg p-3 sm:p-4">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm sm:text-base text-gray-900">{summary.title}</h3>
                      <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-gray-500 mt-1">
                        <span>{summary.timestamp.toLocaleDateString()}</span>
                        <Badge variant="secondary" className="text-xs">{summary.summaryType}</Badge>
                        <span className="hidden sm:inline">{summary.wordCount.original} → {summary.wordCount.summary} words</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => copyToClipboard(summary.summary)} className="min-h-[36px] min-w-[36px] p-2">
                        <Copy className="h-3 w-3 sm:h-4 sm:w-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => exportSummary(summary)} className="min-h-[36px] min-w-[36px] p-2">
                        <Download className="h-3 w-3 sm:h-4 sm:w-4" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => deleteSummary(summary.id)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50 min-h-[36px] min-w-[36px] p-2"
                      >
                        <Trash2 className="h-3 w-3 sm:h-4 sm:w-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <h4 className="font-medium text-xs sm:text-sm text-gray-700 mb-1">Summary:</h4>
                      <p className="text-xs sm:text-sm text-gray-900 bg-gray-50 p-2 sm:p-3 rounded">{summary.summary}</p>
                    </div>
                    
                    <div>
                      <h4 className="font-medium text-xs sm:text-sm text-gray-700 mb-2">Key Points:</h4>
                      <ul className="text-xs sm:text-sm text-gray-900 space-y-1">
                        {summary.keyPoints.map((point, index) => (
                          <li key={index} className="flex items-start gap-2">
                            <span className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-1.5 sm:mt-2 flex-shrink-0"></span>
                            <span className="flex-1">{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default NoteSummarizer;
