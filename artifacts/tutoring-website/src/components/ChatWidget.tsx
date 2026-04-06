import { useState, useRef, useEffect } from "react";
import { MessageCircle, X, Send, Loader2, Ticket, ChevronDown, Bot, User } from "lucide-react";
import { cn } from "@/lib/utils";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface TicketFormData {
  name: string;
  phone: string;
  email: string;
  subject: string;
  description: string;
}

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "أهلاً وسهلاً! 👋 أنا مساعد WACML الذكي. كيف أقدر أساعدك اليوم في مجال المسؤولية الطبية والتعليم المهني؟",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [suggestTicket, setSuggestTicket] = useState(false);
  const [showTicketForm, setShowTicketForm] = useState(false);
  const [ticketForm, setTicketForm] = useState<TicketFormData>({
    name: "", phone: "", email: "", subject: "", description: ""
  });
  const [ticketSubmitted, setTicketSubmitted] = useState(false);
  const [ticketLoading, setTicketLoading] = useState(false);
  const [unread, setUnread] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setUnread(0);
      setTimeout(() => inputRef.current?.focus(), 200);
    }
  }, [isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, showTicketForm]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || isLoading) return;

    const newMessages: Message[] = [...messages, { role: "user", content: text }];
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);
    setSuggestTicket(false);

    try {
      const response = await fetch("/api/support/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages }),
      });

      if (!response.ok) throw new Error("فشل الاتصال");

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let assistantMsg = "";
      let assistantIndex = -1;

      setMessages(prev => {
        assistantIndex = prev.length;
        return [...prev, { role: "assistant", content: "" }];
      });

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value);
        const lines = text.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.content) {
                assistantMsg += data.content;
                setMessages(prev => {
                  const updated = [...prev];
                  updated[updated.length - 1] = { role: "assistant", content: assistantMsg };
                  return updated;
                });
              }
              if (data.done) {
                if (data.suggestTicket) setSuggestTicket(true);
              }
            } catch {}
          }
        }
      }

      if (!isOpen) setUnread(u => u + 1);
    } catch (err) {
      setMessages(prev => [...prev, {
        role: "assistant",
        content: "عذرًا، حدث خطأ في الاتصال. يرجى المحاولة مرة أخرى أو إنشاء تذكرة دعم."
      }]);
      setSuggestTicket(true);
    } finally {
      setIsLoading(false);
    }
  };

  const submitTicket = async () => {
    if (!ticketForm.name || !ticketForm.subject || !ticketForm.description) return;
    setTicketLoading(true);

    const chatHistory = messages
      .map(m => `${m.role === "user" ? "المستخدم" : "المساعد"}: ${m.content}`)
      .join("\n");

    try {
      await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...ticketForm, chatHistory }),
      });
      setTicketSubmitted(true);
    } catch {
      alert("حدث خطأ، يرجى المحاولة مرة أخرى");
    } finally {
      setTicketLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(o => !o)}
        className="fixed bottom-6 left-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-lg shadow-rose-500/40 flex items-center justify-center hover:scale-105 transition-all duration-200"
        aria-label="فتح المحادثة"
      >
        {isOpen ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
        {!isOpen && unread > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-xs flex items-center justify-center font-bold">
            {unread}
          </span>
        )}
      </button>

      <div className={cn(
        "fixed bottom-24 left-6 z-50 w-[360px] max-w-[calc(100vw-24px)] bg-white rounded-2xl shadow-2xl border border-gray-100 flex flex-col transition-all duration-300 origin-bottom-left",
        isOpen ? "scale-100 opacity-100 pointer-events-auto" : "scale-90 opacity-0 pointer-events-none"
      )} style={{ height: "520px" }}>
        <div className="bg-gradient-to-l from-rose-500 to-red-600 rounded-t-2xl px-4 py-3 flex items-center gap-3 shrink-0">
          <div className="w-9 h-9 bg-white/20 rounded-full flex items-center justify-center">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1 text-right">
            <div className="text-white font-bold text-sm">مساعد WACML</div>
            <div className="text-white/80 text-xs flex items-center gap-1 justify-end">
              <span className="w-1.5 h-1.5 bg-green-300 rounded-full inline-block" />
              متاح الآن
            </div>
          </div>
          <button onClick={() => setIsOpen(false)} className="text-white/70 hover:text-white transition-colors">
            <ChevronDown className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3 scroll-smooth" dir="rtl">
          {messages.map((msg, i) => (
            <div key={i} className={cn("flex gap-2", msg.role === "user" ? "flex-row-reverse" : "flex-row")}>
              <div className={cn(
                "w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5",
                msg.role === "user" ? "bg-rose-100" : "bg-gray-100"
              )}>
                {msg.role === "user" ? <User className="w-4 h-4 text-rose-600" /> : <Bot className="w-4 h-4 text-gray-600" />}
              </div>
              <div className={cn(
                "max-w-[78%] px-3 py-2 rounded-2xl text-sm leading-relaxed",
                msg.role === "user"
                  ? "bg-gradient-to-br from-rose-500 to-red-600 text-white rounded-tr-none"
                  : "bg-gray-50 text-gray-800 border border-gray-100 rounded-tl-none"
              )}>
                {msg.content || (msg.role === "assistant" && isLoading && i === messages.length - 1 ? (
                  <span className="flex gap-1 items-center py-1">
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0ms]" />
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:150ms]" />
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:300ms]" />
                  </span>
                ) : msg.content)}
              </div>
            </div>
          ))}

          {suggestTicket && !showTicketForm && !ticketSubmitted && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-right">
              <p className="text-amber-800 text-xs mb-2">هل تريد إرسال تذكرة دعم لفريقنا البشري؟</p>
              <button
                onClick={() => setShowTicketForm(true)}
                className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors"
              >
                <Ticket className="w-3.5 h-3.5" />
                إنشاء تذكرة دعم
              </button>
            </div>
          )}

          {showTicketForm && !ticketSubmitted && (
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 space-y-2" dir="rtl">
              <p className="font-bold text-gray-800 text-sm flex items-center gap-1.5">
                <Ticket className="w-4 h-4 text-rose-500" />
                إنشاء تذكرة دعم
              </p>
              <input
                placeholder="اسمك *"
                value={ticketForm.name}
                onChange={e => setTicketForm(f => ({ ...f, name: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-right outline-none focus:border-rose-400"
              />
              <input
                placeholder="رقم الهاتف"
                value={ticketForm.phone}
                onChange={e => setTicketForm(f => ({ ...f, phone: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-right outline-none focus:border-rose-400"
              />
              <input
                placeholder="الموضوع *"
                value={ticketForm.subject}
                onChange={e => setTicketForm(f => ({ ...f, subject: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-right outline-none focus:border-rose-400"
              />
              <textarea
                placeholder="وصف المشكلة بالتفصيل *"
                value={ticketForm.description}
                onChange={e => setTicketForm(f => ({ ...f, description: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-right outline-none focus:border-rose-400 resize-none"
                rows={3}
              />
              <div className="flex gap-2">
                <button
                  onClick={submitTicket}
                  disabled={ticketLoading || !ticketForm.name || !ticketForm.subject || !ticketForm.description}
                  className="flex-1 bg-gradient-to-l from-rose-500 to-red-600 text-white text-xs font-bold py-1.5 rounded-lg disabled:opacity-50 flex items-center justify-center gap-1"
                >
                  {ticketLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "إرسال التذكرة"}
                </button>
                <button
                  onClick={() => setShowTicketForm(false)}
                  className="px-3 bg-gray-200 text-gray-600 text-xs rounded-lg"
                >
                  إلغاء
                </button>
              </div>
            </div>
          )}

          {ticketSubmitted && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-center">
              <div className="text-green-600 font-bold text-sm mb-1">✅ تم إرسال تذكرتك</div>
              <p className="text-green-700 text-xs">سيتواصل معك فريق الدعم في أقرب وقت</p>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {!showTicketForm && !ticketSubmitted && (
          <div className="border-t border-gray-100 p-3 shrink-0" dir="rtl">
            {!suggestTicket && (
              <button
                onClick={() => setShowTicketForm(true)}
                className="w-full mb-2 text-xs text-gray-400 hover:text-rose-500 transition-colors flex items-center justify-center gap-1"
              >
                <Ticket className="w-3 h-3" />
                إنشاء تذكرة دعم مباشرة
              </button>
            )}
            <div className="flex gap-2 items-center">
              <button
                onClick={sendMessage}
                disabled={isLoading || !input.trim()}
                className="w-9 h-9 bg-gradient-to-br from-rose-500 to-red-600 rounded-xl flex items-center justify-center shrink-0 disabled:opacity-40 transition-opacity"
              >
                {isLoading ? <Loader2 className="w-4 h-4 text-white animate-spin" /> : <Send className="w-4 h-4 text-white" style={{ transform: "scaleX(-1)" }} />}
              </button>
              <input
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && sendMessage()}
                placeholder="اكتب رسالتك..."
                className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm text-right outline-none focus:border-rose-400 transition-colors"
                disabled={isLoading}
              />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
