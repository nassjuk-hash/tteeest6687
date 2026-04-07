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
  const [showList, setShowList] = useState(true);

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

  useEffect(() => {
    if (!selectedConvId && conversations.length > 0) {
      setSelectedConvId(conversations[0].id);
      setShowList(false);
    }
  }, [conversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!newMessage.trim() || !selectedConvId) return;
    const text = newMessage;
    setNewMessage("");
    try {
      await sendMessage({ id: selectedConvId, data: { content: text } });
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

  const ConvList = (
    <div className="flex flex-col h-full">
      {/* List header */}
      <div className="px-4 py-3.5" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)", background: "rgba(0,0,0,0.15)" }}>
        <h2 className="font-black text-sm text-white/80">المحادثات</h2>
      </div>
      <div className="flex-1 overflow-y-auto">
        {convLoading ? (
          <div className="p-4 space-y-3">
            {[1,2,3].map(i => <div key={i} className="h-16 rounded-xl animate-pulse" style={{ background: "rgba(255,255,255,0.06)" }} />)}
          </div>
        ) : conversations.length === 0 ? (
          <div className="p-6 text-center">
            <MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-20 text-white" />
            <p className="text-white/40 text-sm">لا توجد محادثات بعد</p>
          </div>
        ) : (
          conversations.map(conv => {
            const isSelected = selectedConvId === conv.id;
            return (
              <button
                key={conv.id}
                onClick={() => handleSelectConv(conv.id)}
                className={`w-full p-4 text-right flex items-center gap-3 transition-all ${!isSelected ? "hover:bg-white/5" : ""}`}
                style={isSelected
                  ? { background: "rgba(25,167,206,0.15)", borderRight: "2px solid #19A7CE" }
                  : { borderRight: "2px solid transparent" }
                }
                data-testid={`conversation-${conv.id}`}
              >
                {(conv as any).tutorAvatarUrl ? (
                  <img src={(conv as any).tutorAvatarUrl} alt={conv.tutorName ?? "م"} className="w-10 h-10 rounded-full object-cover flex-shrink-0 ring-2 ring-white/10" />
                ) : (
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-black flex-shrink-0 text-sm shadow-md" style={{ background: "linear-gradient(135deg, #19A7CE, #0B2447)" }}>
                    {conv.tutorName?.charAt(0) ?? "م"}
                  </div>
                )}
                <div className="min-w-0 flex-1 text-right">
                  <div className="font-bold text-sm text-white/90 truncate">{conv.tutorName ?? "مدرس"}</div>
                  <div className="text-xs text-white/40 truncate mt-0.5">{conv.lastMessage ?? "ابدأ المحادثة"}</div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );

  const MsgPanel = (
    <div className="flex-1 flex flex-col h-full bg-white">
      {selectedConvId ? (
        <>
          {/* Chat header */}
          <div className="px-4 py-3 flex items-center gap-3 shadow-sm" style={{ background: "white", borderBottom: "1px solid #f1f5f9" }}>
            <button
              onClick={() => setShowList(true)}
              className="md:hidden p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            {(selectedConv as any)?.tutorAvatarUrl ? (
              <img src={(selectedConv as any).tutorAvatarUrl} alt={selectedConv?.tutorName ?? "م"} className="w-10 h-10 rounded-full object-cover flex-shrink-0 shadow-sm" />
            ) : (
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-black text-sm flex-shrink-0 shadow-md" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
                {selectedConv?.tutorName?.charAt(0) ?? "م"}
              </div>
            )}
            <div className="flex-1">
              <div className="font-black text-sm text-[#0B2447]">{selectedConv?.tutorName ?? "مدرس"}</div>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs text-gray-400">متاح للمراسلة</span>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3" style={{ background: "#f8fafc" }}>
            {msgLoading ? (
              <div className="space-y-3">
                {[1,2,3].map(i => (
                  <div key={i} className={`h-10 bg-gray-200 animate-pulse rounded-2xl ${i%2===0 ? "w-3/4" : "w-2/3 mr-auto"}`} />
                ))}
              </div>
            ) : messages.length === 0 ? (
              <div className="text-center text-gray-400 py-16">
                <div className="w-14 h-14 rounded-2xl mx-auto mb-3 flex items-center justify-center" style={{ background: "rgba(25,167,206,0.06)" }}>
                  <MessageSquare className="w-7 h-7 text-[#19A7CE]/30" />
                </div>
                <p className="font-medium text-sm">ابدأ محادثتك مع المدرس</p>
                <p className="text-xs text-gray-300 mt-1">أرسل رسالتك الأولى</p>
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
                        <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold ml-2 flex-shrink-0 self-end mb-1" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
                          {selectedConv?.tutorName?.charAt(0) ?? "م"}
                        </div>
                      )
                    )}
                    <div
                      className={`max-w-[72%] px-4 py-2.5 rounded-2xl text-sm shadow-sm ${isStudent ? "rounded-bl-sm" : "rounded-br-sm"}`}
                      style={isStudent
                        ? { background: "linear-gradient(135deg, #0B2447, #19A7CE)", color: "white" }
                        : { background: "white", color: "#1e293b", border: "1px solid #f1f5f9" }
                      }
                    >
                      <p className="leading-relaxed">{msg.content}</p>
                      <p className={`text-[10px] mt-1 ${isStudent ? "text-white/50 text-left" : "text-gray-400 text-right"}`}>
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
          <div className="p-3" style={{ background: "white", borderTop: "1px solid #f1f5f9" }}>
            <div className="flex gap-2">
              <Input
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="اكتب رسالتك..."
                className="flex-1 rounded-xl border-gray-200 bg-gray-50 focus:bg-white focus:border-[#19A7CE] transition-all"
                data-testid="message-input"
              />
              <Button
                onClick={handleSend}
                disabled={!newMessage.trim() || sending}
                className="px-3 rounded-xl text-white shadow-md transition-all hover:opacity-90"
                style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
                data-testid="send-message-btn"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </>
      ) : (
        <div className="flex-1 flex items-center justify-center text-center">
          <div>
            <div className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center" style={{ background: "rgba(25,167,206,0.06)" }}>
              <MessageSquare className="w-8 h-8 text-[#19A7CE]/30" />
            </div>
            <p className="font-bold text-gray-400">اختر محادثة للبدء</p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div dir="rtl">
      <div className="mb-5 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-md" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
          <MessageSquare className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-black text-[#0B2447]">الرسائل</h1>
          <p className="text-sm text-gray-400">تواصل مع مدرسيك مباشرة</p>
        </div>
      </div>

      <div className="rounded-2xl overflow-hidden shadow-lg" style={{ height: "calc(100vh - 220px)", minHeight: 420, border: "1px solid #f1f5f9" }}>
        {/* Desktop: side by side */}
        <div className="hidden md:flex h-full">
          <div className="w-72 flex-shrink-0 flex flex-col" style={{ background: "linear-gradient(180deg, #0B2447 0%, #0d2d56 50%, #122d5e 100%)", borderLeft: "1px solid rgba(255,255,255,0.05)" }}>
            {ConvList}
          </div>
          {MsgPanel}
        </div>

        {/* Mobile: show list OR chat */}
        <div className="md:hidden h-full flex flex-col">
          {showList || !selectedConvId ? (
            <div className="h-full" style={{ background: "linear-gradient(180deg, #0B2447 0%, #0d2d56 100%)" }}>
              {ConvList}
            </div>
          ) : MsgPanel}
        </div>
      </div>
    </div>
  );
}
