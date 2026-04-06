import { useState, useEffect, useRef } from "react";
import { Send, MessageSquare, ChevronRight } from "lucide-react";
import {
  useGetStudentConversations,
  useGetStudentConversationMessages,
  useSendStudentMessage,
  getGetStudentConversationMessagesQueryKey,
  getGetStudentConversationsQueryKey,
} from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export default function ChatPage() {
  const { student } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [selectedConvId, setSelectedConvId] = useState<number | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [showList, setShowList] = useState(true); // mobile: show list or chat

  const { data: conversationsData, isLoading: convLoading } = useGetStudentConversations({
    query: {
      queryKey: getGetStudentConversationsQueryKey(),
      refetchInterval: 4000,
    }
  });

  const { data: messagesData, isLoading: msgLoading } = useGetStudentConversationMessages(
    selectedConvId ?? 0,
    {
      query: {
        enabled: !!selectedConvId,
        queryKey: getGetStudentConversationMessagesQueryKey(selectedConvId ?? 0),
        refetchInterval: 3000,
      }
    }
  );

  const { mutateAsync: sendMessage, isPending: sending } = useSendStudentMessage();

  const conversations = conversationsData ?? [];
  const messages = messagesData ?? [];
  const selectedConv = conversations.find(c => c.id === selectedConvId);

  // Auto-select first conversation on load
  useEffect(() => {
    if (!selectedConvId && conversations.length > 0) {
      setSelectedConvId(conversations[0].id);
      setShowList(false);
    }
  }, [conversations]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!newMessage.trim() || !selectedConvId) return;
    const text = newMessage;
    setNewMessage("");
    try {
      await sendMessage({ id: selectedConvId, data: { content: text } });
      // Invalidate using the correct query key
      queryClient.invalidateQueries({ queryKey: getGetStudentConversationMessagesQueryKey(selectedConvId) });
      queryClient.invalidateQueries({ queryKey: getGetStudentConversationsQueryKey() });
    } catch {
      toast({ title: "خطأ", description: "تعذر إرسال الرسالة", variant: "destructive" });
      setNewMessage(text);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleSelectConv = (id: number) => {
    setSelectedConvId(id);
    setShowList(false);
  };

  // Conversation list panel
  const ConvList = (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-gray-100">
        <h2 className="font-bold text-sm text-gray-700">المحادثات</h2>
      </div>
      <div className="flex-1 overflow-y-auto">
        {convLoading ? (
          <div className="p-4 space-y-3">
            {[1,2,3].map(i => <div key={i} className="h-16 bg-gray-100 animate-pulse rounded-xl" />)}
          </div>
        ) : conversations.length === 0 ? (
          <div className="p-6 text-center text-gray-400 text-sm">
            <MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-30" />
            لا توجد محادثات بعد
          </div>
        ) : (
          conversations.map(conv => (
            <button
              key={conv.id}
              onClick={() => handleSelectConv(conv.id)}
              className={`w-full p-4 text-right hover:bg-gray-50 transition-colors border-b border-gray-50 flex items-center gap-3 ${
                selectedConvId === conv.id ? "bg-primary/8 border-r-2 border-r-primary" : ""
              }`}
              data-testid={`conversation-${conv.id}`}
            >
              {(conv as any).tutorAvatarUrl ? (
                <img src={(conv as any).tutorAvatarUrl} alt={conv.tutorName ?? "م"} className="w-10 h-10 rounded-full object-cover flex-shrink-0" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white font-bold flex-shrink-0 text-sm">
                  {conv.tutorName?.charAt(0) ?? "م"}
                </div>
              )}
              <div className="min-w-0 flex-1 text-right">
                <div className="font-semibold text-sm text-gray-900 truncate">{conv.tutorName ?? "مدرس"}</div>
                <div className="text-xs text-gray-400 truncate mt-0.5">{conv.lastMessage ?? "ابدأ المحادثة"}</div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );

  // Messages panel
  const MsgPanel = (
    <div className="flex-1 flex flex-col h-full">
      {selectedConvId ? (
        <>
          {/* Header */}
          <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-3 bg-white">
            {/* Mobile back button */}
            <button
              onClick={() => setShowList(true)}
              className="md:hidden p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            {(selectedConv as any)?.tutorAvatarUrl ? (
              <img src={(selectedConv as any).tutorAvatarUrl} alt={selectedConv?.tutorName ?? "م"} className="w-9 h-9 rounded-full object-cover flex-shrink-0" />
            ) : (
              <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                {selectedConv?.tutorName?.charAt(0) ?? "م"}
              </div>
            )}
            <div>
              <div className="font-bold text-sm text-gray-900">{selectedConv?.tutorName ?? "مدرس"}</div>
              <div className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span className="text-xs text-gray-400">متاح</span>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50/50">
            {msgLoading ? (
              <div className="space-y-3">
                {[1,2,3].map(i => (
                  <div key={i} className={`h-12 bg-gray-200 animate-pulse rounded-2xl ${i%2===0 ? "w-3/4" : "w-2/3 mr-auto"}`} />
                ))}
              </div>
            ) : messages.length === 0 ? (
              <div className="text-center text-gray-400 text-sm py-16">
                <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-20" />
                ابدأ محادثتك مع المدرس
              </div>
            ) : (
              messages.map(msg => {
                const isStudent = msg.senderType === "student";
                const timeStr = (() => {
                  try { return new Date(msg.sentAt).toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" }); }
                  catch { return ""; }
                })();
                return (
                  <div key={msg.id} className={`flex ${isStudent ? "justify-end" : "justify-start"}`} data-testid={`message-${msg.id}`}>
                    {!isStudent && (
                      (selectedConv as any)?.tutorAvatarUrl ? (
                        <img src={(selectedConv as any).tutorAvatarUrl} alt={selectedConv?.tutorName ?? "م"} className="w-7 h-7 rounded-full object-cover ml-2 flex-shrink-0 self-end mb-1" />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-white text-xs font-bold ml-2 flex-shrink-0 self-end mb-1">
                          {selectedConv?.tutorName?.charAt(0) ?? "م"}
                        </div>
                      )
                    )}
                    <div className={`max-w-[72%] px-4 py-2.5 rounded-2xl text-sm shadow-sm ${
                      isStudent
                        ? "bg-primary text-white rounded-bl-sm"
                        : "bg-white text-gray-800 rounded-br-sm"
                    }`}>
                      <p className="leading-relaxed">{msg.content}</p>
                      <p className={`text-[10px] mt-1 ${isStudent ? "text-white/60 text-left" : "text-gray-400 text-right"}`}>
                        {timeStr}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-3 border-t border-gray-100 bg-white">
            <div className="flex gap-2">
              <Input
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="اكتب رسالتك..."
                className="flex-1 rounded-xl bg-gray-50 border-gray-200"
                data-testid="message-input"
              />
              <Button
                onClick={handleSend}
                disabled={!newMessage.trim() || sending}
                className="bg-primary text-white px-3 rounded-xl"
                data-testid="send-message-btn"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </>
      ) : (
        <div className="flex-1 flex items-center justify-center text-center text-gray-400">
          <div>
            <MessageSquare className="w-16 h-16 mx-auto mb-4 opacity-20" />
            <p className="font-medium">اختر محادثة للبدء</p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div>
      <div className="mb-4 md:mb-6">
        <h1 className="text-xl md:text-2xl font-bold text-gray-900 mb-0.5">الرسائل</h1>
        <p className="text-sm text-gray-500">تواصل مع مدرسيك مباشرة</p>
      </div>

      <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm" style={{ height: "calc(100vh - 220px)", minHeight: 420 }}>
        {/* Desktop: side by side */}
        <div className="hidden md:flex h-full">
          <div className="w-72 border-l border-gray-100 flex-shrink-0 flex flex-col">
            {ConvList}
          </div>
          {MsgPanel}
        </div>

        {/* Mobile: show list OR chat */}
        <div className="md:hidden h-full flex flex-col">
          {showList || !selectedConvId ? ConvList : MsgPanel}
        </div>
      </div>
    </div>
  );
}
