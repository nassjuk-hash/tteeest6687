import { useState } from "react";
import { Star, Plus, MessageSquare } from "lucide-react";
import { useGetStudentReviews, useSubmitStudentReview, useGetStudentBookings } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { StarRating } from "@/components/StarRating";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export default function ReviewsPage() {
  const { token } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [showForm, setShowForm] = useState(false);
  const [selectedBookingId, setSelectedBookingId] = useState<number | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const { data, isLoading } = useGetStudentReviews();
  const { data: bookingsData } = useGetStudentBookings();
  const { mutateAsync: submitReview, isPending: submitting } = useSubmitStudentReview();

  const reviews = data?.submittedReviews ?? [];
  const completedBookings = (bookingsData ?? []).filter(b => b.status === "completed");
  const reviewedBookingIds = reviews.map((r: any) => r.bookingId).filter(Boolean);
  const unreviewedBookings = completedBookings.filter(b => !reviewedBookingIds.includes(b.id));

  const handleSubmit = async () => {
    if (!selectedBookingId) {
      toast({ title: "خطأ", description: "يرجى اختيار جلسة للتقييم", variant: "destructive" });
      return;
    }
    try {
      const booking = completedBookings.find(b => b.id === selectedBookingId);
      await submitReview({ data: { bookingId: selectedBookingId, tutorId: booking?.tutorId ?? 0, studentId: booking?.studentId ?? 0, rating, comment: comment || "" } });
      toast({ title: "شكراً لتقييمك!", description: "تم إرسال تقييمك بنجاح" });
      queryClient.invalidateQueries({ queryKey: ["student-reviews"] });
      setShowForm(false);
      setSelectedBookingId(null);
      setRating(5);
      setComment("");
    } catch {
      toast({ title: "خطأ", description: "تعذر إرسال التقييم", variant: "destructive" });
    }
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }).map((_, i) => (
      <Star
        key={i}
        className="w-4 h-4"
        style={i < rating ? { fill: "#F5A623", color: "#F5A623" } : { color: "#e2e8f0" }}
      />
    ));
  };

  return (
    <div dir="rtl">
      {/* Header */}
      <div className="flex items-start justify-between mb-7">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center shadow-md shadow-[#0B2447]/15" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
            <Star className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black text-[#0B2447]">تقييماتي</h1>
            <p className="text-sm text-gray-400">إدارة تقييماتك للمدرسين</p>
          </div>
        </div>
        {unreviewedBookings.length > 0 && (
          <Button
            onClick={() => setShowForm(true)}
            className="text-white gap-2 shadow-md rounded-xl"
            style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
            data-testid="add-review-btn"
          >
            <Plus className="w-4 h-4" />
            إضافة تقييم
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map(i => <div key={i} className="h-44 bg-gray-100 animate-pulse rounded-2xl" />)}
        </div>
      ) : reviews.length === 0 ? (
        <div className="text-center py-20 rounded-2xl" style={{ background: "white", border: "1px solid #f1f5f9" }}>
          <div className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center" style={{ background: "linear-gradient(135deg, rgba(245,166,35,0.10), rgba(245,166,35,0.05))", border: "1px solid rgba(245,166,35,0.15)" }}>
            <Star className="w-8 h-8 text-[#F5A623]/40" />
          </div>
          <h3 className="text-lg font-bold text-gray-700 mb-2">لم تضف أي تقييمات بعد</h3>
          <p className="text-gray-400 text-sm mb-5">أتمم جلسة وقيّم مدرسك لمساعدة الطلاب الآخرين</p>
          {unreviewedBookings.length > 0 && (
            <Button
              onClick={() => setShowForm(true)}
              className="text-white shadow-md rounded-xl"
              style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
              data-testid="first-review-btn"
            >
              إضافة أول تقييم
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map(review => (
            <div
              key={review.id}
              className="rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow"
              style={{ background: "white", border: "1px solid #f1f5f9" }}
              data-testid={`review-${review.id}`}
            >
              {/* Top accent */}
              <div className="h-1 w-full" style={{ background: "linear-gradient(90deg, #F5A623, #f59e0b)" }} />

              <div className="p-5">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-black text-lg shadow-md" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
                      {review.tutorName?.charAt(0) ?? "م"}
                    </div>
                    <div>
                      <div className="font-bold text-gray-800 text-base">{review.tutorName ?? "مدرس"}</div>
                      <div className="flex items-center gap-0.5 mt-1">
                        {renderStars(review.rating)}
                        <span className="text-xs text-gray-400 mr-2 font-medium">{review.rating}/5</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-xs text-gray-400 font-medium">
                    {new Date(review.createdAt).toLocaleDateString("ar-SA")}
                  </div>
                </div>

                {review.comment && (
                  <div className="flex items-start gap-2 p-3.5 rounded-xl" style={{ background: "#f8fafc", border: "1px solid #f1f5f9" }}>
                    <MessageSquare className="w-4 h-4 text-gray-300 mt-0.5 flex-shrink-0" />
                    <p className="text-gray-600 text-sm leading-relaxed">{review.comment}</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Review Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent dir="rtl" className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg, #F5A623, #f59e0b)" }}>
                <Star className="w-4 h-4 text-white" />
              </div>
              إضافة تقييم
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-semibold text-gray-600 mb-2 block">اختر الجلسة</label>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {unreviewedBookings.map(b => (
                  <button
                    key={b.id}
                    onClick={() => setSelectedBookingId(b.id)}
                    className="w-full text-right px-3 py-2.5 rounded-xl text-sm transition-all"
                    style={selectedBookingId === b.id
                      ? { background: "rgba(25,167,206,0.08)", color: "#0B2447", border: "1px solid rgba(25,167,206,0.25)" }
                      : { background: "#f8fafc", border: "1px solid #f1f5f9", color: "#374151" }
                    }
                    data-testid={`select-booking-${b.id}`}
                  >
                    <span className="font-bold">{b.tutorName ?? "مدرس"}</span>
                    <span className="text-gray-400 mr-2 font-normal">— {new Date(b.date).toLocaleDateString("ar-SA")}</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-600 mb-2 block">تقييمك</label>
              <StarRating rating={rating} size="lg" interactive onChange={setRating} />
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-600 mb-2 block">تعليقك (اختياري)</label>
              <Textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="شارك تجربتك مع المدرس..."
                className="min-h-24 rounded-xl border-gray-200"
                data-testid="review-comment"
              />
            </div>
          </div>
          <DialogFooter className="flex-row-reverse gap-2">
            <Button variant="outline" onClick={() => setShowForm(false)} className="rounded-xl">إلغاء</Button>
            <Button
              onClick={handleSubmit}
              disabled={submitting || !selectedBookingId}
              className="text-white rounded-xl shadow-md"
              style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
              data-testid="submit-review-btn"
            >
              {submitting ? "جاري الإرسال..." : "إرسال التقييم"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
