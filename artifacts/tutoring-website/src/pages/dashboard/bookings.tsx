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

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  pending: { label: "في الانتظار", color: "bg-amber-100 text-amber-700" },
  confirmed: { label: "مؤكد", color: "bg-blue-100 text-blue-700" },
  completed: { label: "مكتملة", color: "bg-green-100 text-green-700" },
  cancelled: { label: "ملغاة", color: "bg-red-100 text-red-700" },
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
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground mb-1">حجوزاتي</h1>
        <p className="text-muted-foreground">إدارة جلسات الدروس الخاصة بك</p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => <div key={i} className="h-32 bg-muted animate-pulse rounded-2xl" />)}
        </div>
      ) : bookings.length === 0 ? (
        <div className="text-center py-20 bg-card border border-card-border rounded-2xl">
          <Calendar className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-foreground mb-2">لا توجد حجوزات</h3>
          <p className="text-muted-foreground mb-4">ابدأ باختيار مدرس وحجز أول جلسة</p>
          <Button asChild className="bg-primary text-white">
            <a href="/tutors" data-testid="browse-tutors-empty">تصفح المدرسين</a>
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map(booking => {
            const statusInfo = STATUS_LABELS[booking.status] ?? { label: booking.status, color: "bg-gray-100 text-gray-700" };
            return (
              <div key={booking.id} className="bg-card border border-card-border rounded-2xl p-6" data-testid={`booking-${booking.id}`}>
                <div className="flex items-start justify-between flex-wrap gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      {(booking as any).tutorAvatarUrl ? (
                        <img src={(booking as any).tutorAvatarUrl} alt={booking.tutorName ?? "م"} className="w-10 h-10 rounded-xl object-cover" />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white font-bold">
                          {booking.tutorName?.charAt(0) ?? "م"}
                        </div>
                      )}
                      <div>
                        <div className="font-semibold text-foreground">{booking.tutorName ?? "مدرس"}</div>
                        <div className="text-sm text-muted-foreground">{booking.subject ?? ""}</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-4 text-sm text-gray-500 mt-3">
                      <div className="flex items-center gap-1.5 bg-gray-50 px-3 py-1.5 rounded-lg">
                        <Calendar className="w-3.5 h-3.5 text-primary" />
                        <span className="font-medium text-gray-700">{safeFormatDate(booking.date as string)}</span>
                      </div>
                      <div className="flex items-center gap-1.5 bg-gray-50 px-3 py-1.5 rounded-lg">
                        <Clock className="w-3.5 h-3.5 text-primary" />
                        <span className="font-medium text-gray-700">{safeFormatTime(booking.date as string)}</span>
                      </div>
                    </div>

                    {booking.notes && (
                      <div className="mt-3 text-sm text-muted-foreground bg-muted/50 px-3 py-2 rounded-lg">
                        <span className="font-medium">ملاحظة:</span> {booking.notes}
                      </div>
                    )}

                    {/* Meeting link banner for online sessions */}
                    {(booking as any).meetingLink && booking.status === "confirmed" && (
                      <a
                        href={(booking as any).meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 flex items-center gap-2 bg-blue-50 border border-blue-200 text-blue-700 rounded-xl px-4 py-2.5 text-sm font-semibold hover:bg-blue-100 transition-colors group w-fit"
                        data-testid={`join-lesson-banner-${booking.id}`}
                      >
                        <Video className="w-4 h-4 shrink-0" />
                        الدخول للدرس الآن
                        <ExternalLink className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 transition-opacity" />
                      </a>
                    )}

                    {/* Location for in-person sessions */}
                    {(booking as any).location && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((booking as any).location)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 flex items-center gap-1.5 text-sm text-orange-600 hover:text-orange-700 transition-colors w-fit"
                        data-testid={`booking-location-${booking.id}`}
                      >
                        <MapPin className="w-4 h-4 shrink-0" />
                        <span className="truncate max-w-xs">{(booking as any).location}</span>
                      </a>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusInfo.color}`}>
                      {statusInfo.label}
                    </span>
                    {(booking as any).sessionType && (
                      <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${(booking as any).sessionType === "online" ? "bg-blue-100 text-blue-600" : "bg-orange-100 text-orange-600"}`}>
                        {(booking as any).sessionType === "online" ? <Video className="w-3 h-3" /> : <MapPin className="w-3 h-3" />}
                        {(booking as any).sessionType === "online" ? "أونلاين" : "حضوري"}
                      </span>
                    )}
                    <div className="text-primary font-bold">{booking.price} {currencySymbol}</div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-border">
                  {/* Chat button */}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => startChat(booking.tutorId)}
                    disabled={chattingWith === booking.tutorId}
                    className="gap-1.5 text-primary border-primary/30 hover:bg-primary/5 hover:text-primary"
                    data-testid={`chat-btn-${booking.id}`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    {chattingWith === booking.tutorId ? "جاري الفتح..." : "دردشة مع المدرس"}
                  </Button>

                  {/* Join lesson button in actions row too (for confirmed online sessions) */}
                  {(booking as any).meetingLink && booking.status === "confirmed" && (
                    <Button
                      asChild
                      size="sm"
                      className="gap-1.5 bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-200"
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
                    className="gap-1.5"
                    data-testid={`add-note-${booking.id}`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    إضافة ملاحظة
                  </Button>
                  {booking.status === "completed" && (
                    <Button variant="outline" size="sm" className="gap-1.5" data-testid={`review-btn-${booking.id}`}>
                      <Star className="w-3.5 h-3.5" />
                      تقييم الجلسة
                    </Button>
                  )}
                  {(booking.status === "pending" || booking.status === "confirmed") && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCancelId(booking.id)}
                      className="gap-1.5 text-destructive hover:text-destructive border-destructive/30 hover:bg-destructive/5"
                      data-testid={`cancel-btn-${booking.id}`}
                    >
                      <X className="w-3.5 h-3.5" />
                      إلغاء الحجز
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={!!cancelId} onOpenChange={() => setCancelId(null)}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>تأكيد الإلغاء</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground">هل أنت متأكد من إلغاء هذا الحجز؟ لا يمكن التراجع عن هذا الإجراء.</p>
          <DialogFooter className="flex-row-reverse gap-2">
            <Button variant="outline" onClick={() => setCancelId(null)}>تراجع</Button>
            <Button variant="destructive" onClick={handleCancel} disabled={cancelling} data-testid="confirm-cancel">
              {cancelling ? "جاري الإلغاء..." : "إلغاء الحجز"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
            <Button onClick={handleSaveNote} disabled={savingNote} data-testid="save-note-btn">
              {savingNote ? "جاري الحفظ..." : "حفظ"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
