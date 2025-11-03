import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, Send, Bot, User, BookOpen, Calculator, Atom, Globe, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Label } from "@/components/ui/label";

interface ChatMessage {
  id: number;
  content: string;
  sender: "user" | "ai";
  timestamp: Date;
  subject?: string;
}

const AIChatTutor = () => {
  const { toast } = useToast();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      content: "Hello! I'm your AI Study Tutor powered by GPT-5. Ask me anything about any subject!",
      sender: "ai",
      timestamp: new Date(),
    },
  ]);
  const [newMessage, setNewMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [answerLength, setAnswerLength] = useState<"short" | "long">("short");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-tutor-chat`;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const quickQuestions: { icon: React.ElementType; text: string; subject: string; answer: string; longAnswer: string }[] = [
    { 
      icon: Calculator, 
      text: "What is the Pythagorean theorem?", 
      subject: "Math", 
      answer: "The Pythagorean theorem states that in a right-angled triangle, a² + b² = c².",
      longAnswer: "The Pythagorean theorem states that in a right-angled triangle, the square of the length of the hypotenuse (the side opposite the right angle) is equal to the sum of the squares of the lengths of the other two sides. This is expressed as a² + b² = c². This fundamental theorem is named after the ancient Greek mathematician Pythagoras, though it was known by Babylonian mathematicians long before his time. It's one of the most important theorems in mathematics and has countless applications in geometry, trigonometry, physics, and engineering." 
    },
    { 
      icon: Atom, 
      text: "Explain Newton's laws of motion", 
      subject: "Physics", 
      answer: "Newton's three laws: 1) Inertia - objects at rest stay at rest, 2) F=ma, 3) Action-reaction pairs.",
      longAnswer: "Newton's laws of motion are three basic laws of classical mechanics that form the foundation of our understanding of how objects move:\n\n1. **First Law (Law of Inertia):** An object remains at rest or in uniform motion in a straight line unless acted upon by an external force. This means that objects have a natural tendency to maintain their current state of motion.\n\n2. **Second Law (Law of Acceleration):** The acceleration of an object is directly proportional to the net force acting on it and inversely proportional to its mass. This is expressed as F = ma, where F is force, m is mass, and a is acceleration.\n\n3. **Third Law (Law of Action-Reaction):** For every action, there is an equal and opposite reaction. When one object exerts a force on another object, the second object exerts an equal force in the opposite direction on the first object.\n\nThese laws, formulated by Sir Isaac Newton in his 1687 work 'Principia Mathematica,' revolutionized physics and remain fundamental to understanding motion today." 
    },
    { 
      icon: BookOpen, 
      text: "What were the causes of WW1?", 
      subject: "History", 
      answer: "Main causes: Militarism, Alliances, Imperialism, and Nationalism (M.A.I.N.).",
      longAnswer: "The main causes of World War I are often summarized by the acronym M.A.I.N.:\n\n- **Militarism:** The arms race between European powers, with countries building up powerful armies and navies. Germany and Britain were particularly competitive in naval expansion.\n\n- **Alliances:** A complex web of military agreements divided Europe into two camps. The Triple Alliance (Germany, Austria-Hungary, Italy) faced the Triple Entente (France, Russia, Britain).\n\n- **Imperialism:** Competition for colonies and global influence created tensions, particularly in Africa and the Balkans. European powers competed for resources and strategic advantages.\n\n- **Nationalism:** Intense ethnic pride and desire for independence, especially in the Balkans where Slavic peoples sought freedom from Austro-Hungarian rule.\n\nThe immediate trigger was the assassination of Archduke Franz Ferdinand of Austria-Hungary by a Serbian nationalist in Sarajevo on June 28, 1914. This event activated the alliance system, turning a regional conflict into a global war." 
    },
    { 
      icon: Globe, 
      text: "What is DNA?", 
      subject: "Biology", 
      answer: "DNA carries genetic instructions for life - it's the blueprint of all living organisms.",
      longAnswer: "DNA (Deoxyribonucleic acid) is a molecule that carries the genetic instructions for the development, functioning, growth, and reproduction of all known organisms and many viruses. It's often described as the blueprint of life.\n\nDNA is composed of four chemical bases: adenine (A), guanine (G), cytosine (C), and thymine (T). These bases pair specifically (A with T, G with C) to form the famous double helix structure discovered by Watson and Crick in 1953.\n\nKey functions of DNA include:\n- Storing genetic information in the sequence of its bases\n- Replicating itself during cell division\n- Providing instructions for protein synthesis through RNA\n- Passing hereditary traits from parents to offspring\n\nDNA is found in the nucleus of every cell in eukaryotes and freely floating in prokaryotes. Understanding DNA has revolutionized medicine, forensics, agriculture, and our understanding of evolution and life itself." 
    },
  ];

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;
    const currentMessage = newMessage;

    const userMessage: ChatMessage = {
      id: Date.now(),
      content: currentMessage,
      sender: "user",
      timestamp: new Date(),
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setNewMessage("");
    setIsLoading(true);

    try {
      const response = await fetch(CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          messages: updatedMessages.map(m => ({
            role: m.sender === 'user' ? 'user' : 'assistant',
            content: m.content
          })),
          answerLength
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Request failed with status ${response.status}`);
      }

      if (!response.body) {
        throw new Error('No response body');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = '';
      let streamDone = false;
      let aiContent = '';

      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        content: '',
        sender: 'ai',
        timestamp: new Date()
      }]);

      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf('\n')) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (line.startsWith(':') || line.trim() === '') continue;
          if (!line.startsWith('data: ')) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === '[DONE]') {
            streamDone = true;
            break;
          }

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              aiContent += content;
              setMessages(prev => {
                const updated = [...prev];
                updated[updated.length - 1] = {
                  ...updated[updated.length - 1],
                  content: aiContent
                };
                return updated;
              });
            }
          } catch {
            textBuffer = line + '\n' + textBuffer;
            break;
          }
        }
      }

      setIsLoading(false);
    } catch (error) {
      console.error('Error getting AI response:', error);
      setIsLoading(false);
      
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to get AI response. Please try again.",
        variant: "destructive",
      });

      setMessages(prev => prev.filter((_, idx) => idx !== prev.length - 1));
    }
  };

  const handleQuickQuestion = (question: string) => {
    setNewMessage(question);
  };

  const clearChat = () => {
    setMessages([
      {
        id: 1,
        content: "Hello! I'm your AI Study Tutor powered by GPT-5. Ask me anything about any subject!",
        sender: "ai",
        timestamp: new Date(),
      },
    ]);
    toast({
      title: "Chat Cleared",
      description: "All messages have been cleared. Starting fresh!",
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">AI Study Tutor</h1>
          <p className="text-sm sm:text-base text-gray-600">Get instant help with your studies from your personal AI tutor</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* Quick Questions Sidebar */}
        <div className="lg:col-span-1 order-2 lg:order-1">
          <Card>
            <CardHeader className="pb-3 sm:pb-4">
              <CardTitle className="text-base sm:text-lg">Quick Questions</CardTitle>
              <CardDescription className="text-sm">Popular study topics</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 sm:space-y-3">
              {quickQuestions.map((question, index) => (
                <Button
                  key={index}
                  variant="outline"
                  className="w-full p-3 sm:p-4 h-auto text-left justify-start"
                  onClick={() => handleQuickQuestion(question.text)}
                >
                  <div className="flex items-start gap-2 sm:gap-3">
                    <question.icon className="h-4 w-4 sm:h-5 sm:w-5 mt-0.5 text-blue-600 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-medium leading-tight">{question.text}</p>
                      <Badge variant="secondary" className="mt-1 text-xs">
                        {question.subject}
                      </Badge>
                    </div>
                  </div>
                </Button>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Chat Interface */}
        <div className="lg:col-span-3 order-1 lg:order-2">
          <Card className="h-[600px] sm:h-[700px] lg:h-[800px] flex flex-col">
            <CardHeader className="pb-3 sm:pb-4">
              <div className="flex justify-between items-start sm:items-center gap-2">
                <div className="flex-1 min-w-0">
                  <CardTitle className="flex items-center gap-2 text-base sm:text-xl">
                    <MessageCircle className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500" />
                    Chat with AI Tutor
                  </CardTitle>
                  <CardDescription className="text-xs sm:text-sm">Ask questions, get explanations, and learn interactively</CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearChat}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50 flex-shrink-0 min-h-[36px]"
                >
                  <Trash2 className="h-3 w-3 sm:h-4 sm:w-4 sm:mr-1" />
                  <span className="hidden sm:inline">Clear</span>
                </Button>
              </div>
            </CardHeader>
            
            {/* Messages Area */}
            <CardContent className="flex-1 overflow-y-auto space-y-3 sm:space-y-4 p-3 sm:p-6">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex items-start gap-2 sm:gap-3 ${
                    message.sender === "user" ? "flex-row-reverse" : ""
                  }`}
                >
                  <div className={`w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    message.sender === "user" 
                      ? "bg-blue-500 text-white" 
                      : "bg-purple-500 text-white"
                  }`}>
                    {message.sender === "user" ? (
                      <User className="h-3 w-3 sm:h-4 sm:w-4" />
                    ) : (
                      <Bot className="h-3 w-3 sm:h-4 sm:w-4" />
                    )}
                  </div>
                  
                  <div className={`max-w-[75%] sm:max-w-xs lg:max-w-md xl:max-w-lg ${
                    message.sender === "user" ? "text-right" : ""
                  }`}>
                    <div className={`p-2 sm:p-3 rounded-lg ${
                      message.sender === "user"
                        ? "bg-blue-500 text-white"
                        : "bg-gray-100 text-gray-900"
                    }`}>
                      <p className="text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">{message.content}</p>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}
              
              <div ref={messagesEndRef} />
              
              {isLoading && (
                <div className="flex items-start gap-2 sm:gap-3">
                  <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-purple-500 text-white flex items-center justify-center">
                    <Bot className="h-3 w-3 sm:h-4 sm:w-4" />
                  </div>
                  <div className="bg-gray-100 text-gray-900 p-2 sm:p-3 rounded-lg">
                    <div className="flex space-x-1">
                      <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>

            {/* Input Area */}
            <div className="p-3 sm:p-4 border-t space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <Label className="text-xs sm:text-sm font-medium">Answer Length:</Label>
                <ToggleGroup 
                  type="single" 
                  value={answerLength} 
                  onValueChange={(value) => value && setAnswerLength(value as "short" | "long")}
                  className="justify-start"
                >
                  <ToggleGroupItem value="short" aria-label="Short answers" className="min-h-[36px] px-3 text-xs sm:text-sm">
                    Short
                  </ToggleGroupItem>
                  <ToggleGroupItem value="long" aria-label="Long answers" className="min-h-[36px] px-3 text-xs sm:text-sm">
                    Long
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>
              <div className="flex gap-2">
                <Input
                  placeholder="Ask any question..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  disabled={isLoading}
                  className="text-sm min-h-[44px]"
                />
                <Button 
                  onClick={handleSendMessage} 
                  disabled={isLoading || !newMessage.trim()}
                  className="flex-shrink-0 min-h-[44px] min-w-[44px]"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AIChatTutor;
