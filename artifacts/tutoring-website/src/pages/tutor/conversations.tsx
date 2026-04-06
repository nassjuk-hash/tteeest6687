import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, Send, Loader2, ArrowRight, User2, Search } from "lucide-react";
import { tutorFetch } from "@/lib/tutorApi";

interface Conversation {
  id: number;
  studentId: number;
  tutorId: number;
  studentName: string;
  tutorName: string;
  lastMessage: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
}

interface Message {
  id: number;
  conversationId: number;
  senderId: number;
  senderType: string;
  content: string;
  sentAt: string;
  isRead: number;
}

function timeAgo(dateStr: string | null) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  const now = new Date();
  const diff = Math.floor((now.getTime() - d.getTime()) / 1000);
  if (diff < 60) return "الآن";
  if (diff < 3600) return `${Math.floor(diff / 60)} د`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} س`;
  return d.toLocaleDateString("ar-SA", { month: "short", day: "numeric" });
}

export default function TutorConversationsPage() {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const [mobileView, setMobileView] = useState<"list" | "chat">("list");

  const { data: convs = [], isLoading: convsLoading } = useQuery<Conversation[]>({
    queryKey: ["tutor-conversations"],
    queryFn: () => tutorFetch("/tutor/portal/conversations"),
    refetchInterval: 6000,
  });

  const { data: chatData, isLoading: chatLoading } = useQuery<{ conversation: Conversation; messages: Message[] }>({
    queryKey: ["tutor-conv-messages", selectedId],
    queryFn: () => tutorFetch(`/tutor/portal/conversations/${selectedId}/messages`),
    enabled: selectedId !== null,
    refetchInterval: 4000,
  });

  useEffect(() => {
    if (selectedId !== null) {
      qc.invalidateQueries({ queryKey: ["tutor-conversations"] });
    }
  }, [chatData]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatData?.messages]);

  const sendMut = useMutation({
    mutationFn: (content: string) =>
      tutorFetch(`/tutor/portal/conversations/${selectedId}/messages`, {
        method: "POST",
        body: JSON.stringify({ content }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tutor-conv-messages", selectedId] });
      qc.invalidateQueries({ queryKey: ["tutor-conversations"] });
    },
  });

  const handleSend = () => {
    const content = text.trim();
    if (!content || !selectedId || sendMut.isPending) return;
    setText("");
    sendMut.mutate(content);
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const selectConv = (conv: Conversation) => {
    setSelectedId(conv.id);
    setMobileView("chat");
  };

  const filtered = convs.filter(c =>
    c.studentName.toLowerCase().includes(search.toLowerCase())
  );

  const selectedConv = convs.find(c => c.id === selectedId);
  const totalUnread = convs.reduce((s, c) => s + (c.unreadCount || 0), 0);

  return (
    <div className="flex" style={{ height: "calc(100vh - 56px)" }} dir="rtl">

      {/* ── Sidebar: conversation list ── */}
      <aside
        className={`w-full md:w-80 lg:w-96 border-l border-slate-800 flex flex-col bg-slate-950 shrink-0
          ${mobileView === "chat" ? "hidden md:flex" : "flex"}`}
      >
        {/* Header */}
        <div className="px-4 pt-5 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2 mb-3">
            <MessageCircle className="w-5 h-5 text-primary" />
            <h2 className="text-white font-bold text-lg">دردشاتي</h2>
            {totalUnread > 0 && (
              <span className="bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center mr-auto">
                {totalUnread}
              </span>
            )}
          </div>
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="ابحث عن طالب..."
              className="w-full bg-slate-800 border border-slate-700 rounded-xl pr-9 pl-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-primary/50"
            />
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto">
          {convsLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-6 h-6 text-primary animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center px-6">
              <MessageCircle className="w-14 h-14 text-slate-700 mb-3" />
              <p className="text-slate-400 text-sm font-medium">لا توجد محادثات بعد</p>
              <p className="text-slate-600 text-xs mt-1">تبدأ المحادثات عند تواصلك مع طلابك</p>
            </div>
          ) : (
            filtered.map(conv => (
              <button
                key={conv.id}
                onClick={() => selectConv(conv)}
                className={`w-full text-right px-4 py-3.5 flex items-start gap-3 transition-all border-b border-slate-800/60 hover:bg-slate-800/50
                  ${selectedId === conv.id ? "bg-slate-800 border-r-2 border-r-primary" : ""}`}
              >
                <div className="relative shrink-0">
                  <div className="w-11 h-11 bg-primary/20 rounded-xl flex items-center justify-center text-primary font-bold text-base">
                    {conv.studentName.charAt(0)}
                  </div>
                  {conv.unreadCount > 0 && (
                    <span className="absolute -top-1 -left-1 bg-red-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                      {conv.unreadCount}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className={`text-sm font-semibold truncate ${conv.unreadCount > 0 ? "text-white" : "text-slate-200"}`}>
                      {conv.studentName}
                    </span>
                    <span className="text-slate-500 text-[11px] shrink-0 mr-1">
                      {timeAgo(conv.lastMessageAt)}
                    </span>
                  </div>
                  <p className={`text-xs truncate ${conv.unreadCount > 0 ? "text-slate-300 font-medium" : "text-slate-500"}`}>
                    {conv.lastMessage || "لا توجد رسائل"}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </aside>

      {/* ── Chat Panel ── */}
      <main
        className={`flex-1 flex flex-col bg-slate-900 min-w-0
          ${mobileView === "list" ? "hidden md:flex" : "flex"}`}
      >
        {!selectedConv ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
            <div className="w-20 h-20 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
              <MessageCircle className="w-10 h-10 text-primary/60" />
            </div>
            <h3 className="text-white font-semibold text-lg mb-1">اختر محادثة</h3>
            <p className="text-slate-400 text-sm">اختر طالباً من القائمة لعرض الدردشة</p>
          </div>
        ) : (
          <>
            {/* Chat header */}
            <div className="px-5 py-4 border-b border-slate-800 flex items-center gap-3 bg-slate-900 shrink-0">
              <button
                onClick={() => setMobileView("list")}
                className="md:hidden w-8 h-8 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-all"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
              <div className="w-10 h-10 bg-primary/20 rounded-xl flex items-center justify-center text-primary font-bold text-base shrink-0">
                {selectedConv.studentName.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-white font-bold truncate">{selectedConv.studentName}</div>
                <div className="text-slate-400 text-xs flex items-center gap-1">
                  <User2 className="w-3 h-3" /> طالب
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {chatLoading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="w-6 h-6 text-primary animate-spin" />
                </div>
              ) : !chatData?.messages.length ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <MessageCircle className="w-12 h-12 text-slate-700 mb-3" />
                  <p className="text-slate-400 text-sm">لا توجد رسائل بعد</p>
                  <p className="text-slate-500 text-xs mt-1">ابدأ المحادثة مع {selectedConv.studentName}</p>
                </div>
              ) : (
                chatData.messages.map(m => {
                  const isMine = m.senderType === "tutor";
                  return (
                    <div key={m.id} className={`flex ${isMine ? "justify-start" : "justify-end"}`}>
                      <div
                        className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
                          isMine
                            ? "bg-primary text-white rounded-tr-sm"
                            : m.senderType === "admin"
                            ? "bg-amber-500/20 text-amber-100 rounded-tl-sm border border-amber-500/30"
                            : "bg-slate-700 text-slate-100 rounded-tl-sm"
                        }`}
                      >
                        {m.senderType === "admin" && (
                          <div className="text-amber-400 text-[10px] font-semibold mb-1">فريق ثقة</div>
                        )}
                        {m.content}
                        <div className={`text-[10px] mt-1 ${isMine ? "text-white/50" : "text-slate-400"}`}>
                          {new Date(m.sentAt).toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t border-slate-800 bg-slate-900 shrink-0">
              <div className="flex gap-2 items-end">
                <textarea
                  value={text}
                  onChange={e => setText(e.target.value)}
                  onKeyDown={handleKey}
                  placeholder={`اكتب رسالة لـ ${selectedConv.studentName}...`}
                  rows={1}
                  className="flex-1 bg-slate-800 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary/50 resize-none"
                  style={{ minHeight: "46px", maxHeight: "140px" }}
                />
                <button
                  onClick={handleSend}
                  disabled={!text.trim() || sendMut.isPending}
                  className="w-11 h-11 bg-primary text-white rounded-xl flex items-center justify-center shrink-0 hover:bg-primary/90 transition-all disabled:opacity-40 shadow-lg shadow-primary/20"
                >
                  {sendMut.isPending
                    ? <Loader2 className="w-4 h-4 animate-spin" />
                    : <Send className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-slate-600 text-[10px] mt-1.5 text-center">Enter للإرسال · Shift+Enter لسطر جديد</p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
