import { AdminLayout } from "@/components/layout/AdminLayout";
import {
  useListConversations,
  useGetConversationMessages,
  getListConversationsQueryKey,
  getGetConversationMessagesQueryKey,
} from "@workspace/api-client-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useSettings } from "@/contexts/SettingsContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Search, Send, MessageSquare, Phone, Video, MoreVertical,
  CheckCheck, Check, Clock, User, BookOpen, GraduationCap,
  ShieldCheck, RefreshCw, Plus, X, Users, ChevronRight,
} from "lucide-react";
import { useState, useRef, useEffect, useCallback } from "react";
import { format, isToday, isYesterday, formatDistanceToNow } from "date-fns";
import { ar } from "date-fns/locale";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";

function getInitials(name: string) {
  return name.trim().charAt(0).toUpperCase();
}

function formatLastSeen(dateStr: string | null) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isToday(d)) return format(d, "HH:mm");
  if (isYesterday(d)) return "أمس";
  return formatDistanceToNow(d, { locale: ar, addSuffix: true });
}

function DateSeparator({ date }: { date: string }) {
  const d = new Date(date);
  let label = "";
  if (isToday(d)) label = "اليوم";
  else if (isYesterday(d)) label = "أمس";
  else label = format(d, "d MMMM yyyy", { locale: ar });
  return (
    <div className="flex items-center gap-3 my-4">
      <div className="flex-1 h-px bg-border" />
      <span className="text-[11px] text-muted-foreground bg-muted px-3 py-1 rounded-full">{label}</span>
      <div className="flex-1 h-px bg-border" />
    </div>
  );
}

type SenderType = "student" | "tutor" | "admin";

function SenderIcon({ type }: { type: SenderType }) {
  if (type === "student") return <GraduationCap className="w-3 h-3" />;
  if (type === "tutor") return <BookOpen className="w-3 h-3" />;
  return <ShieldCheck className="w-3 h-3" />;
}

function SenderLabel({ type }: { type: SenderType }) {
  if (type === "student") return "طالب";
  if (type === "tutor") return "مدرس";
  return "الإدارة";
}

type Person = { id: number; name: string };

function NewChatPanel({
  onClose,
  onConvOpened,
}: {
  onClose: () => void;
  onConvOpened: (convId: number) => void;
}) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"tutor" | "student">("tutor");
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState<number | null>(null);

  const { data: tutors = [] } = useQuery<Person[]>({
    queryKey: ["admin-tutors-list"],
    queryFn: async () => {
      const res = await fetch(`/api/tutors`);
      const d = await res.json();
      return (d.tutors ?? d).map((t: any) => ({ id: t.id, name: t.name }));
    },
    staleTime: 60000,
  });

  const { data: students = [] } = useQuery<Person[]>({
    queryKey: ["admin-students-list"],
    queryFn: async () => {
      const res = await fetch(`/api/students`);
      const d = await res.json();
      return (d.students ?? d).map((s: any) => ({ id: s.id, name: s.name }));
    },
    staleTime: 60000,
  });

  const list = tab === "tutor" ? tutors : students;
  const filtered = list.filter(p => p.name.toLowerCase().includes(query.toLowerCase()));

  const openChat = async (person: Person) => {
    setCreating(person.id);
    try {
      const body = tab === "tutor"
        ? { type: "tutor", tutorId: person.id, tutorName: person.name }
        : { type: "student", studentId: person.id, studentName: person.name };

      const res = await fetch(`/api/messages/conversations/find-or-create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Failed");
      const conv = await res.json();
      await queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
      onConvOpened(conv.id);
      onClose();
    } catch {
    } finally {
      setCreating(null);
    }
  };

  return (
    <div className="absolute inset-0 bg-card z-10 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b flex items-center gap-2">
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
          <X className="w-4 h-4" />
        </button>
        <span className="font-semibold text-sm">محادثة جديدة</span>
      </div>

      {/* Tabs */}
      <div className="flex border-b shrink-0">
        <button
          onClick={() => { setTab("tutor"); setQuery(""); }}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-sm font-medium transition-colors border-b-2 ${tab === "tutor" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          مدرس
        </button>
        <button
          onClick={() => { setTab("student"); setQuery(""); }}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-sm font-medium transition-colors border-b-2 ${tab === "student" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
        >
          <GraduationCap className="w-3.5 h-3.5" />
          طالب
        </button>
      </div>

      {/* Search */}
      <div className="p-3 border-b">
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input
            autoFocus
            placeholder={tab === "tutor" ? "ابحث عن مدرس..." : "ابحث عن طالب..."}
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="pr-9 h-9 bg-background text-sm"
          />
        </div>
      </div>

      {/* List */}
      <ScrollArea className="flex-1">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground text-sm">
            <Users className="w-7 h-7 mb-2 opacity-30" />
            {query ? "لا توجد نتائج" : (tab === "tutor" ? "لا يوجد مدرسون" : "لا يوجد طلاب")}
          </div>
        ) : (
          <div className="divide-y divide-border/30">
            {filtered.map(person => (
              <button
                key={person.id}
                onClick={() => openChat(person)}
                disabled={creating === person.id}
                className="w-full flex items-center gap-3 px-4 py-3 text-right hover:bg-accent/40 transition-colors"
              >
                <Avatar className="w-9 h-9 border shrink-0">
                  <AvatarFallback className={`text-sm font-bold ${tab === "tutor" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}`}>
                    {getInitials(person.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{person.name}</p>
                  <p className="text-[11px] text-muted-foreground">{tab === "tutor" ? "مدرس" : "طالب"}</p>
                </div>
                {creating === person.id
                  ? <Clock className="w-4 h-4 text-muted-foreground animate-spin shrink-0" />
                  : <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0 rotate-180" />}
              </button>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}

export default function Messages() {
  const { settings } = useSettings();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [senderRole, setSenderRole] = useState<SenderType>("admin");
  const [showNewChat, setShowNewChat] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: conversations = [], isLoading: loadingConversations, refetch: refetchConvs } =
    useListConversations({ query: { refetchInterval: 8000 } });

  const selectedConv = conversations.find((c) => c.id === selectedId);

  const { data: messages = [], isLoading: loadingMessages } = useGetConversationMessages(
    selectedId!,
    { query: { enabled: !!selectedId, refetchInterval: 5000 } }
  );

  const sendMutation = useMutation({
    mutationFn: async ({ content, senderType }: { content: string; senderType: SenderType }) => {
      const res = await fetch(`/api/messages/conversations/${selectedId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, senderType }),
      });
      if (!res.ok) throw new Error("Failed to send");
      return res.json();
    },
    onSuccess: () => {
      setMessage("");
      queryClient.invalidateQueries({ queryKey: getGetConversationMessagesQueryKey(selectedId!) });
      queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    },
  });

  const handleSend = useCallback(() => {
    const trimmed = message.trim();
    if (!trimmed || !selectedId || sendMutation.isPending) return;
    sendMutation.mutate({ content: trimmed, senderType: senderRole });
  }, [message, selectedId, senderRole, sendMutation]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  useEffect(() => {
    if (messages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  useEffect(() => {
    if (selectedId) {
      setTimeout(() => inputRef.current?.focus(), 100);
      queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
    }
  }, [selectedId, queryClient]);

  const filteredConvs = conversations.filter((c) => {
    const q = search.toLowerCase();
    return (
      c.studentName.toLowerCase().includes(q) ||
      c.tutorName.toLowerCase().includes(q) ||
      (c.lastMessage || "").toLowerCase().includes(q)
    );
  });

  // Group messages by date
  const groupedMessages: Array<{ date: string; msgs: typeof messages }> = [];
  messages.forEach((msg) => {
    const day = format(new Date(msg.sentAt), "yyyy-MM-dd");
    const last = groupedMessages[groupedMessages.length - 1];
    if (!last || last.date !== day) {
      groupedMessages.push({ date: day, msgs: [msg] });
    } else {
      last.msgs.push(msg);
    }
  });

  const totalUnread = conversations.reduce((s, c) => s + (c.unreadCount || 0), 0);

  return (
    <AdminLayout>
      <div className="h-[calc(100vh-5.5rem)] flex bg-card border border-border/60 rounded-2xl overflow-hidden shadow-md">

        {/* ── Right Sidebar ── Conversations */}
        <div className="w-80 border-l border-border/60 flex flex-col shrink-0 relative">

          {/* Sidebar Header */}
          <div className="relative overflow-hidden bg-gradient-to-b from-slate-900 to-slate-800 p-4 shrink-0">
            <div className="pointer-events-none absolute -top-8 -right-6 w-32 h-32 rounded-full bg-violet-500/15 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-6 left-4 w-24 h-24 rounded-full bg-indigo-500/10 blur-2xl" />
            <div className="relative">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 border border-white/10">
                    <MessageSquare className="w-3.5 h-3.5 text-white/80" />
                  </div>
                  <h2 className="text-sm font-bold text-white">الرسائل</h2>
                  {totalUnread > 0 && (
                    <span className="bg-primary text-white text-[10px] h-5 min-w-5 px-1.5 rounded-full flex items-center justify-center font-bold">{totalUnread}</span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => refetchConvs()} title="تحديث"
                    className="w-7 h-7 rounded-lg bg-white/8 hover:bg-white/15 flex items-center justify-center transition-colors">
                    <RefreshCw className="w-3.5 h-3.5 text-white/60" />
                  </button>
                  <button onClick={() => setShowNewChat(true)} title="محادثة جديدة"
                    className="w-7 h-7 rounded-lg bg-primary hover:bg-primary/90 flex items-center justify-center transition-colors shadow-lg shadow-primary/25">
                    <Plus className="w-3.5 h-3.5 text-white" />
                  </button>
                </div>
              </div>
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/30" />
                <input
                  placeholder="بحث في المحادثات..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pr-9 h-8 bg-white/8 border border-white/10 rounded-xl text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-1 focus:ring-white/20 px-3"
                  style={{ direction: "rtl" }}
                />
              </div>
            </div>
          </div>

          {/* Conversations List */}
          <ScrollArea className="flex-1">
            {loadingConversations ? (
              <div className="p-3 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex gap-3 p-2">
                    <Skeleton className="w-11 h-11 rounded-full shrink-0" />
                    <div className="flex-1 space-y-2 py-1">
                      <Skeleton className="h-3.5 w-28" />
                      <Skeleton className="h-3 w-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredConvs.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-32 text-muted-foreground text-sm gap-2">
                <MessageSquare className="w-6 h-6 opacity-40" />
                {search ? "لا توجد نتائج" : "لا توجد محادثات"}
                {!search && (
                  <button
                    onClick={() => setShowNewChat(true)}
                    className="text-xs text-primary hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> ابدأ محادثة جديدة
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-border/30">
                {filteredConvs.map((conv) => {
                  const isSelected = selectedId === conv.id;
                  const isTutorOnly = conv.studentId === 0;
                  const isStudentOnly = conv.tutorId === 0;
                  const displayName = isTutorOnly ? conv.tutorName : conv.studentName;
                  const subName = isTutorOnly ? "مدرس" : isStudentOnly ? `طالب` : `مع: ${conv.tutorName}`;
                  const avatarColor = isTutorOnly
                    ? (isSelected ? "bg-green-100 text-green-700" : "bg-green-50 text-green-600")
                    : (isSelected ? "bg-primary/20 text-primary" : "bg-muted");

                  return (
                    <button
                      key={conv.id}
                      onClick={() => setSelectedId(conv.id)}
                      className={`w-full flex items-start gap-3 p-3.5 text-right transition-colors hover:bg-accent/40 ${isSelected ? "bg-primary/10 border-r-2 border-primary" : ""}`}
                    >
                      <div className="relative shrink-0">
                        <Avatar className="w-11 h-11 border-2 border-border">
                          <AvatarImage src={(isTutorOnly ? (conv as any).tutorAvatarUrl : (conv as any).studentAvatarUrl) ?? undefined} alt={displayName} />
                          <AvatarFallback className={`text-sm font-bold ${avatarColor}`}>
                            {getInitials(displayName)}
                          </AvatarFallback>
                        </Avatar>
                        {isTutorOnly && (
                          <span className="absolute -bottom-0.5 -left-0.5 w-4 h-4 bg-green-500 rounded-full border-2 border-card flex items-center justify-center">
                            <BookOpen className="w-2 h-2 text-white" />
                          </span>
                        )}
                        {conv.unreadCount > 0 && (
                          <span className="absolute -top-0.5 -left-0.5 w-2.5 h-2.5 rounded-full bg-primary border-2 border-card" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-baseline mb-0.5">
                          <span className={`text-sm truncate ${conv.unreadCount > 0 ? "font-bold" : "font-medium"}`}>
                            {displayName}
                          </span>
                          <span className="text-[10px] text-muted-foreground shrink-0 mr-1">
                            {formatLastSeen(conv.lastMessageAt)}
                          </span>
                        </div>
                        <div className="text-[11px] text-muted-foreground mb-0.5">{subName}</div>
                        <div className="flex items-center justify-between gap-1">
                          <p className={`text-xs truncate flex-1 ${conv.unreadCount > 0 ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                            {conv.lastMessage || "لا توجد رسائل"}
                          </p>
                          {conv.unreadCount > 0 && (
                            <span className="shrink-0 w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] flex items-center justify-center font-bold">
                              {conv.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </ScrollArea>

          {/* New Chat Panel (overlay) */}
          {showNewChat && (
            <NewChatPanel
              onClose={() => setShowNewChat(false)}
              onConvOpened={(id) => { setSelectedId(id); refetchConvs(); }}
            />
          )}
        </div>

        {/* ── Left Area ── Messages */}
        <div className="flex-1 flex flex-col min-w-0 bg-gradient-to-b from-background/50 to-background">

          {selectedId && selectedConv ? (
            <>
              {/* Chat Header */}
              <div className="h-[60px] border-b flex items-center justify-between px-5 bg-card/90 backdrop-blur-sm shrink-0">
                <div className="flex items-center gap-3">
                  <Avatar className="w-9 h-9 border">
                    <AvatarFallback className={`font-bold text-sm ${selectedConv.studentId === 0 ? "bg-green-100 text-green-700" : "bg-primary/10 text-primary"}`}>
                      {getInitials(selectedConv.studentId === 0 ? selectedConv.tutorName : selectedConv.studentName)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="font-semibold text-sm leading-tight">
                      {selectedConv.studentId === 0 ? selectedConv.tutorName : selectedConv.studentName}
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      {selectedConv.studentId === 0
                        ? "محادثة مع مدرس"
                        : selectedConv.tutorId === 0
                        ? "محادثة مع طالب"
                        : `مع المدرس: ${selectedConv.tutorName}`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="icon" className="w-8 h-8 rounded-full text-muted-foreground" disabled>
                    <Phone className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="w-8 h-8 rounded-full text-muted-foreground" disabled>
                    <Video className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="w-8 h-8 rounded-full text-muted-foreground">
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Messages Area */}
              <ScrollArea className="flex-1 px-5 py-3">
                {loadingMessages ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className={`flex gap-2 ${i % 2 === 0 ? "flex-row-reverse" : ""}`}>
                        <Skeleton className="w-8 h-8 rounded-full shrink-0" />
                        <Skeleton className={`h-10 rounded-2xl ${i % 2 === 0 ? "w-44" : "w-56"}`} />
                      </div>
                    ))}
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full py-20 text-muted-foreground">
                    <MessageSquare className="w-10 h-10 mb-3 opacity-30" />
                    <p className="text-sm">لا توجد رسائل في هذه المحادثة</p>
                    <p className="text-xs mt-1 opacity-60">ابدأ المحادثة من خلال حقل الإدخال أدناه</p>
                  </div>
                ) : (
                  <>
                    {groupedMessages.map(({ date, msgs }) => (
                      <div key={date}>
                        <DateSeparator date={date} />
                        <div className="space-y-2">
                          {msgs.map((msg, idx) => {
                            const isStudent = msg.senderType === "student";
                            const isTutor = msg.senderType === "tutor";
                            const isAdmin = msg.senderType === "admin";
                            const isRight = isStudent;
                            const prevMsg = msgs[idx - 1];
                            const isSameAuthor = prevMsg && prevMsg.senderType === msg.senderType;

                            return (
                              <div
                                key={msg.id}
                                className={`flex gap-2 items-end ${isRight ? "flex-row-reverse" : ""} ${isSameAuthor ? "mt-0.5" : "mt-3"}`}
                              >
                                {!isSameAuthor ? (
                                  <Avatar className="w-7 h-7 shrink-0 border">
                                    <AvatarImage
                                      src={isStudent
                                        ? ((selectedConv as any).studentAvatarUrl ?? undefined)
                                        : isTutor
                                        ? ((selectedConv as any).tutorAvatarUrl ?? undefined)
                                        : (settings.adminAvatar || undefined)}
                                      alt={isStudent ? selectedConv.studentName : isTutor ? selectedConv.tutorName : "الإدارة"}
                                    />
                                    <AvatarFallback className={`text-[11px] font-bold ${isStudent ? "bg-blue-100 text-blue-700" : isTutor ? "bg-green-100 text-green-700" : "bg-purple-100 text-purple-700"}`}>
                                      {isStudent
                                        ? getInitials(selectedConv.studentName)
                                        : isTutor
                                        ? getInitials(selectedConv.tutorName)
                                        : "إد"}
                                    </AvatarFallback>
                                  </Avatar>
                                ) : (
                                  <div className="w-7 shrink-0" />
                                )}

                                <div className="max-w-[65%] group">
                                  {!isSameAuthor && (
                                    <div className={`flex items-center gap-1 mb-1 ${isRight ? "flex-row-reverse" : ""}`}>
                                      <span className={`text-[10px] font-semibold flex items-center gap-0.5 ${isStudent ? "text-blue-600" : isTutor ? "text-green-600" : "text-purple-600"}`}>
                                        <SenderIcon type={msg.senderType as SenderType} />
                                        {isStudent
                                          ? selectedConv.studentName
                                          : isTutor
                                          ? selectedConv.tutorName
                                          : "الإدارة"}
                                        {" · "}
                                        <SenderLabel type={msg.senderType as SenderType} />
                                      </span>
                                    </div>
                                  )}

                                  <div
                                    className={`relative px-3.5 py-2 rounded-2xl text-sm leading-relaxed shadow-sm
                                      ${isStudent
                                        ? "bg-primary text-primary-foreground rounded-bl-sm"
                                        : isTutor
                                        ? "bg-card border rounded-br-sm"
                                        : "bg-purple-100 text-purple-900 border border-purple-200 rounded-br-sm"
                                      }`}
                                  >
                                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                                    <div className={`flex items-center gap-1 mt-1 ${isRight ? "flex-row-reverse" : ""}`}>
                                      <span className="text-[10px] opacity-70">
                                        {format(new Date(msg.sentAt), "HH:mm")}
                                      </span>
                                      {isRight && (
                                        msg.isRead
                                          ? <CheckCheck className="w-3 h-3 opacity-70" />
                                          : <Check className="w-3 h-3 opacity-50" />
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </>
                )}
              </ScrollArea>

              {/* Send Area */}
              <div className="p-4 bg-card border-t shrink-0">
                <div className="flex gap-2 mb-3">
                  <p className="text-xs text-muted-foreground flex items-center gap-1"><User className="w-3 h-3" /> الإرسال باسم:</p>
                  {(["admin", "student", "tutor"] as SenderType[]).map((role) => (
                    <button
                      key={role}
                      onClick={() => setSenderRole(role)}
                      className={`text-[11px] px-2 py-0.5 rounded-full border transition-colors flex items-center gap-0.5 ${senderRole === role ? "bg-primary text-primary-foreground border-primary" : "bg-muted text-muted-foreground hover:bg-accent"}`}
                    >
                      <SenderIcon type={role} />
                      <SenderLabel type={role} />
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <Input
                    ref={inputRef}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={`اكتب رسالة باسم ${senderRole === "admin" ? "الإدارة" : senderRole === "student" ? selectedConv.studentName : selectedConv.tutorName}...`}
                    className="flex-1 bg-muted/40 border-border h-10 text-sm"
                    disabled={sendMutation.isPending}
                  />
                  <Button
                    onClick={handleSend}
                    disabled={!message.trim() || sendMutation.isPending}
                    size="icon"
                    className="w-10 h-10 rounded-full bg-primary hover:bg-primary/90 shrink-0"
                  >
                    {sendMutation.isPending
                      ? <Clock className="w-4 h-4 animate-spin" />
                      : <Send className="w-4 h-4" />
                    }
                  </Button>
                </div>
                <p className="text-[10px] text-muted-foreground mt-2 text-center">
                  اضغط Enter للإرسال · يعمل النظام في وضع مراقبة المحادثات
                </p>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground select-none">
              <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mb-5">
                <MessageSquare className="w-9 h-9 opacity-30" />
              </div>
              <h3 className="text-base font-medium mb-1">اختر محادثة</h3>
              <p className="text-sm opacity-60 mb-4">اضغط على أي محادثة لعرض الرسائل</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowNewChat(true)}
                className="gap-2"
              >
                <Plus className="w-4 h-4" />
                محادثة جديدة
              </Button>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
