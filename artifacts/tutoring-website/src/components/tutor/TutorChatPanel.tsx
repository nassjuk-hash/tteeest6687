import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { X, Send, MessageCircle, Loader2 } from "lucide-react";
import { tutorFetch } from "@/lib/tutorApi";
import { useTutorAuth } from "@/contexts/TutorAuthContext";

interface Message {
  id: number;
  conversationId: number;
  senderId: number;
  senderType: string;
  content: string;
  sentAt: string;
  isRead: number;
}

interface Conversation {
  id: number;
  studentId: number;
  tutorId: number;
  studentName: string;
  tutorName: string;
  lastMessage: string | null;
  unreadCount: number;
}

interface Props {
  studentId: number;
  studentName: string;
  studentAvatarUrl?: string | null;
  onClose: () => void;
}

export default function TutorChatPanel({ studentId, studentName, studentAvatarUrl, onClose }: Props) {
  const { tutor } = useTutorAuth();
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [convId, setConvId] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const initConversation = async () => {
    setIsCreating(true);
    try {
      const conv = await tutorFetch<Conversation>("/tutor/portal/conversations", {
        method: "POST",
        body: JSON.stringify({ studentId }),
      });
      setConvId(conv.id);
    } catch (e) {
      console.error(e);
    } finally {
      setIsCreating(false);
    }
  };

  useEffect(() => {
    initConversation();
  }, [studentId]);

  const { data, isLoading, refetch } = useQuery<{ conversation: Conversation; messages: Message[] }>({
    queryKey: ["tutor-conv-messages", convId],
    queryFn: () => tutorFetch(`/tutor/portal/conversations/${convId}/messages`),
    enabled: convId !== null,
    refetchInterval: 4000,
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [data?.messages]);

  const sendMut = useMutation({
    mutationFn: (content: string) =>
      tutorFetch(`/tutor/portal/conversations/${convId}/messages`, {
        method: "POST",
        body: JSON.stringify({ content }),
      }),
    onSuccess: () => {
      refetch();
      qc.invalidateQueries({ queryKey: ["tutor-conversations"] });
    },
  });

  const handleSend = () => {
    const content = text.trim();
    if (!content || !convId || sendMut.isPending) return;
    setText("");
    sendMut.mutate(content);
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const isTutor = (m: Message) => m.senderType === "tutor";

  return (
    <div className="fixed inset-0 z-50 flex" dir="rtl">
      <div className="flex-1 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="w-full max-w-md bg-slate-900 border-r border-slate-800 flex flex-col shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center gap-3">
          {studentAvatarUrl ? (
            <img src={studentAvatarUrl} alt={studentName} className="w-10 h-10 rounded-xl object-cover shrink-0" />
          ) : (
            <div className="w-10 h-10 bg-primary/20 rounded-xl flex items-center justify-center text-primary font-bold text-lg shrink-0">
              {studentName.charAt(0)}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="text-white font-bold truncate">{studentName}</div>
            <div className="text-slate-400 text-xs flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-green-400 rounded-full" />
              محادثة مباشرة
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {(isCreating || isLoading) ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 text-primary animate-spin" />
            </div>
          ) : !data?.messages.length ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <MessageCircle className="w-12 h-12 text-slate-600 mb-3" />
              <p className="text-slate-400 text-sm">لا توجد رسائل بعد</p>
              <p className="text-slate-500 text-xs mt-1">ابدأ المحادثة مع {studentName}</p>
            </div>
          ) : (
            data.messages.map(m => (
              <div key={m.id} className={`flex ${isTutor(m) ? "justify-start" : "justify-end"}`}>
                <div
                  className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    isTutor(m)
                      ? "bg-primary text-white rounded-tr-sm"
                      : "bg-slate-700 text-slate-100 rounded-tl-sm"
                  }`}
                >
                  {m.content}
                  <div className={`text-[10px] mt-1 ${isTutor(m) ? "text-primary-foreground/60" : "text-slate-400"}`}>
                    {new Date(m.sentAt).toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })}
                  </div>
                </div>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        <div className="p-4 border-t border-slate-800">
          <div className="flex gap-2 items-end">
            <textarea
              value={text}
              onChange={e => setText(e.target.value)}
              onKeyDown={handleKey}
              placeholder={`اكتب رسالة لـ ${studentName}...`}
              rows={1}
              className="flex-1 bg-slate-800 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary/60 resize-none"
              style={{ minHeight: "46px", maxHeight: "120px" }}
            />
            <button
              onClick={handleSend}
              disabled={!text.trim() || !convId || sendMut.isPending}
              className="w-11 h-11 bg-primary text-white rounded-xl flex items-center justify-center shrink-0 hover:bg-primary/90 transition-all disabled:opacity-40 shadow-lg shadow-primary/30"
              data-testid="tutor-send-message-btn"
            >
              {sendMut.isPending
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Send className="w-4 h-4" />
              }
            </button>
          </div>
          <p className="text-slate-600 text-[10px] mt-1.5 text-center">Enter للإرسال · Shift+Enter لسطر جديد</p>
        </div>
      </div>
    </div>
  );
}
