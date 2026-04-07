import { useState } from "react";
import { useLocation } from "wouter";
import { Calendar, Clock, Star, X, MessageSquare, FileText, Video, MapPin, ExternalLink } from "lucide-react";
import { useGetStudentBookings, useCancelBooking, useUpdateBookingNote } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePlatformSettings } from "@/contexts/SettingsContext";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

const MONTHS_AR = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
const DAYS_AR = ["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];

function safeFormatDate(raw: string | null | undefined): string {
  if (!raw) return "—";
  const d = new Date(raw);
  if (isNaN(d.getTime())) return "—";
  return `${DAYS_AR[d.getDay()]} ${d.getDate()} ${MONTHS_AR[d.getMonth()]} ${d.getFullYear()}`;
}

function safeFormatTime(raw: string | null | undefined): string {
  if (!raw) return "—";
  const d = new Date(raw);
  if (isNaN(d.getTime())) return "—";
  const h = d.getHours().toString().padStart(2, "0");
  const m = d.getMinutes().toString().padStart(2, "0");
  return `${h}:${m}`;
}

const STATUS_STYLES: Record<string, { label: string; bg: string; text: string; border: string; dot: string }> = {
  pending:   { label: "في الانتظار", bg: "bg-amber-50",  text: "text-amber-700",  border: "border-amber-200",  dot: "bg-amber-400" },
  confirmed: { label: "مؤكد",        bg: "bg-blue-50",   text: "text-blue-700",   border: "border-blue-200",   dot: "bg-blue-400" },
  completed: { label: "مكتملة",      bg: "bg-green-50",  text: "text-green-700",  border: "border-green-200",  dot: "bg-green-400" },
  cancelled: { label: "ملغاة",       bg: "bg-red-50",    text: "text-red-700",    border: "border-red-200",    dot: "bg-red-400" },
};

export default function BookingsPage() {
  const { token } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const [cancelId, setCancelId] = useState<number | null>(null);
  const [noteId, setNoteId] = useState<number | null>(null);
  const [noteText, setNoteText] = useState("");
  const [chattingWith, setChattingWith] = useState<number | null>(null);

  const startChat = async (tutorId: number) => {
    setChattingWith(tutorId);
    try {
      const studentToken = localStorage.getItem("student_token");
      const res = await fetch("/api/portal/conversations/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(studentToken ? { Authorization: `Bearer ${studentToken}` } : {}),
        },
        body: JSON.stringify({ tutorId }),
      });
      if (!res.ok) throw new Error("Failed");
      setLocation("/dashboard/chat");
    } catch {
      toast({ title: "خطأ", description: "تعذر فتح المحادثة", variant: "destructive" });
    } finally {
      setChattingWith(null);
    }
  };

  const { currencySymbol } = usePlatformSettings();
  const { data, isLoading } = useGetStudentBookings();

  const { mutateAsync: cancelBooking, isPending: cancelling } = useCancelBooking();
  const { mutateAsync: updateNote, isPending: savingNote } = useUpdateBookingNote();

  const bookings = data ?? [];

  const handleCancel = async () => {
    if (!cancelId) return;
    try {
      await cancelBooking({ id: cancelId, data: { reason: "إلغاء من الطالب" } });
      toast({ title: "تم إلغاء الحجز", description: "تم إلغاء حجزك بنجاح" });
      queryClient.invalidateQueries({ queryKey: ["student-bookings"] });
      setCancelId(null);
    } catch {
      toast({ title: "خطأ", description: "تعذر إلغاء الحجز", variant: "destructive" });
    }
  };

  const handleSaveNote = async () => {
    if (!noteId) return;
    try {
      await updateNote({ id: noteId, data: { notes: noteText } });
      toast({ title: "تم الحفظ", description: "تم حفظ الملاحظة بنجاح" });
      queryClient.invalidateQueries({ queryKey: ["student-bookings"] });
      setNoteId(null);
    } catch {
      toast({ title: "خطأ", description: "تعذر حفظ الملاحظة", variant: "destructive" });
    }
  };

  return (
    <div dir="rtl">
      {/* Header */}
      <div className="mb-7 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-md shadow-blue-200" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
          <Calendar className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-black text-[#0B2447]">حجوزاتي</h1>
          <p className="text-sm text-gray-400">إدارة جلسات الدروس الخاصة بك</p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => <div key={i} className="h-36 bg-gray-100 animate-pulse rounded-2xl" />)}
        </div>
      ) : bookings.length === 0 ? (
        <div className="text-center py-20 rounded-2xl" style={{ background: "white", border: "1px solid #f1f5f9" }}>
          <div className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center" style={{ background: "linear-gradient(135deg, #f8fafc, #f1f5f9)" }}>
            <Calendar className="w-8 h-8 text-gray-200" />
          </div>
          <h3 className="text-lg font-bold text-gray-700 mb-2">لا توجد حجوزات</h3>
          <p className="text-gray-400 text-sm mb-5">ابدأ باختيار مدرس وحجز أول جلسة</p>
          <Button asChild className="text-white shadow-md" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
            <a href="/tutors" data-testid="browse-tutors-empty">تصفح المدرسين</a>
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map(booking => {
            const statusInfo = STATUS_STYLES[booking.status] ?? { label: booking.status, bg: "bg-gray-50", text: "text-gray-600", border: "border-gray-100", dot: "bg-gray-400" };
            return (
              <div key={booking.id} className="rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow" style={{ background: "white", border: "1px solid #f1f5f9" }} data-testid={`booking-${booking.id}`}>
                {/* Status top bar */}
                <div className={`h-1 w-full ${statusInfo.dot}`} style={{ opacity: 0.7 }} />

                <div className="p-5">
                  <div className="flex items-start justify-between flex-wrap gap-4">
                    <div className="flex-1">
                      {/* Tutor info */}
                      <div className="flex items-center gap-3 mb-4">
                        {(booking as any).tutorAvatarUrl ? (
                          <img src={(booking as any).tutorAvatarUrl} alt={booking.tutorName ?? "م"} className="w-12 h-12 rounded-xl object-cover shadow-sm" />
                        ) : (
                          <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-black text-lg shadow-md" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
                            {booking.tutorName?.charAt(0) ?? "م"}
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-gray-900 text-base">{booking.tutorName ?? "مدرس"}</div>
                          <div className="text-sm text-gray-400 font-medium">{booking.subject ?? ""}</div>
                        </div>
                      </div>

                      {/* Date/time chips */}
                      <div className="flex flex-wrap gap-2 mt-2">
                        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium" style={{ background: "rgba(11,36,71,0.05)", color: "#0B2447" }}>
                          <Calendar className="w-3.5 h-3.5 text-[#19A7CE]" />
                          {safeFormatDate(booking.date as string)}
                        </div>
                        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium" style={{ background: "rgba(11,36,71,0.05)", color: "#0B2447" }}>
                          <Clock className="w-3.5 h-3.5 text-[#19A7CE]" />
                          {safeFormatTime(booking.date as string)}
                        </div>
                      </div>

                      {booking.notes && (
                        <div className="mt-3 text-sm text-gray-500 px-3 py-2.5 rounded-xl" style={{ background: "#f8fafc", border: "1px solid #f1f5f9" }}>
                          <span className="font-semibold text-gray-600">ملاحظة:</span> {booking.notes}
                        </div>
                      )}

                      {/* Meeting link banner */}
                      {(booking as any).meetingLink && booking.status === "confirmed" && (
                        <a
                          href={(booking as any).meetingLink}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 flex items-center gap-2 text-sm font-bold rounded-xl px-4 py-3 w-fit transition-all hover:opacity-90 shadow-md shadow-blue-200"
                          style={{ background: "linear-gradient(135deg, #2563eb, #3b82f6)", color: "white" }}
                          data-testid={`join-lesson-banner-${booking.id}`}
                        >
                          <Video className="w-4 h-4 shrink-0" />
                          الدخول للدرس الآن
                          <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                        </a>
                      )}

                      {/* Location */}
                      {(booking as any).location && (
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((booking as any).location)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 flex items-center gap-1.5 text-sm text-orange-600 hover:text-orange-700 transition-colors w-fit font-medium"
                          data-testid={`booking-location-${booking.id}`}
                        >
                          <MapPin className="w-4 h-4 shrink-0" />
                          <span className="truncate max-w-xs">{(booking as any).location}</span>
                        </a>
                      )}
                    </div>

                    {/* Right side badges */}
                    <div className="flex flex-col items-end gap-2">
                      <span className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${statusInfo.bg} ${statusInfo.text} border ${statusInfo.border}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`} />
                        {statusInfo.label}
                      </span>
                      {(booking as any).sessionType && (
                        <span className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${(booking as any).sessionType === "online" ? "bg-blue-50 text-blue-600 border border-blue-100" : "bg-orange-50 text-orange-600 border border-orange-100"}`}>
                          {(booking as any).sessionType === "online" ? <Video className="w-3 h-3" /> : <MapPin className="w-3 h-3" />}
                          {(booking as any).sessionType === "online" ? "أونلاين" : "حضوري"}
                        </span>
                      )}
                      <div className="font-black text-[#0B2447] text-base">{booking.price} {currencySymbol}</div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-gray-50">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => startChat(booking.tutorId)}
                      disabled={chattingWith === booking.tutorId}
                      className="gap-1.5 text-[#19A7CE] border-[#19A7CE]/30 hover:bg-[#19A7CE]/5 hover:text-[#19A7CE] rounded-lg"
                      data-testid={`chat-btn-${booking.id}`}
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      {chattingWith === booking.tutorId ? "جاري الفتح..." : "دردشة مع المدرس"}
                    </Button>

                    {(booking as any).meetingLink && booking.status === "confirmed" && (
                      <Button
                        asChild
                        size="sm"
                        className="gap-1.5 text-white shadow-sm shadow-blue-100 rounded-lg"
                        style={{ background: "linear-gradient(135deg, #2563eb, #3b82f6)" }}
                        data-testid={`join-lesson-btn-${booking.id}`}
                      >
                        <a href={(booking as any).meetingLink} target="_blank" rel="noreferrer">
                          <Video className="w-3.5 h-3.5" />
                          الدخول للدرس
                        </a>
                      </Button>
                    )}

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => { setNoteId(booking.id); setNoteText(booking.notes ?? ""); }}
                      className="gap-1.5 rounded-lg"
                      data-testid={`add-note-${booking.id}`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      إضافة ملاحظة
                    </Button>

                    {booking.status === "completed" && (
                      <Button variant="outline" size="sm" className="gap-1.5 text-amber-600 border-amber-200 hover:bg-amber-50 rounded-lg" data-testid={`review-btn-${booking.id}`}>
                        <Star className="w-3.5 h-3.5" />
                        تقييم الجلسة
                      </Button>
                    )}

                    {(booking.status === "pending" || booking.status === "confirmed") && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCancelId(booking.id)}
                        className="gap-1.5 text-red-500 hover:text-red-600 border-red-200 hover:bg-red-50 rounded-lg"
                        data-testid={`cancel-btn-${booking.id}`}
                      >
                        <X className="w-3.5 h-3.5" />
                        إلغاء الحجز
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Cancel Dialog */}
      <Dialog open={!!cancelId} onOpenChange={() => setCancelId(null)}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>تأكيد الإلغاء</DialogTitle>
          </DialogHeader>
          <p className="text-gray-500 text-sm">هل أنت متأكد من إلغاء هذا الحجز؟ لا يمكن التراجع عن هذا الإجراء.</p>
          <DialogFooter className="flex-row-reverse gap-2">
            <Button variant="outline" onClick={() => setCancelId(null)}>تراجع</Button>
            <Button variant="destructive" onClick={handleCancel} disabled={cancelling} data-testid="confirm-cancel">
              {cancelling ? "جاري الإلغاء..." : "إلغاء الحجز"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Note Dialog */}
      <Dialog open={!!noteId} onOpenChange={() => setNoteId(null)}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>إضافة ملاحظة</DialogTitle>
          </DialogHeader>
          <Textarea
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="اكتب ملاحظتك هنا..."
            className="min-h-24"
            data-testid="note-textarea"
          />
          <DialogFooter className="flex-row-reverse gap-2">
            <Button variant="outline" onClick={() => setNoteId(null)}>إلغاء</Button>
            <Button onClick={handleSaveNote} disabled={savingNote} className="text-white" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }} data-testid="save-note-btn">
              {savingNote ? "جاري الحفظ..." : "حفظ"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
