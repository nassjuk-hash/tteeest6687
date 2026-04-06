import { useState } from "react";
import { Star, Plus } from "lucide-react";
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

  return (
    <div>
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-foreground mb-1">تقييماتي</h1>
          <p className="text-muted-foreground">إدارة تقييماتك للمدرسين</p>
        </div>
        {unreviewedBookings.length > 0 && (
          <Button onClick={() => setShowForm(true)} className="bg-primary text-white gap-2" data-testid="add-review-btn">
            <Plus className="w-4 h-4" />
            إضافة تقييم
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map(i => <div key={i} className="h-40 bg-muted animate-pulse rounded-2xl" />)}
        </div>
      ) : reviews.length === 0 ? (
        <div className="text-center py-20 bg-card border border-card-border rounded-2xl">
          <Star className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-foreground mb-2">لم تضف أي تقييمات بعد</h3>
          <p className="text-muted-foreground mb-4">أتمم جلسة وقيّم مدرسك لمساعدة الطلاب الآخرين</p>
          {unreviewedBookings.length > 0 && (
            <Button onClick={() => setShowForm(true)} className="bg-primary text-white" data-testid="first-review-btn">
              إضافة أول تقييم
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map(review => (
            <div key={review.id} className="bg-card border border-card-border rounded-2xl p-6" data-testid={`review-${review.id}`}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center text-white font-bold text-lg">
                    {review.tutorName?.charAt(0) ?? "م"}
                  </div>
                  <div>
                    <div className="font-semibold text-foreground">{review.tutorName ?? "مدرس"}</div>
                  </div>
                </div>
                <div className="text-sm text-muted-foreground">
                  {new Date(review.createdAt).toLocaleDateString("ar-SA")}
                </div>
              </div>
              <StarRating rating={review.rating} size="md" />
              {review.comment && (
                <p className="text-muted-foreground text-sm mt-3 leading-relaxed">{review.comment}</p>
              )}
            </div>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent dir="rtl" className="max-w-md">
          <DialogHeader>
            <DialogTitle>إضافة تقييم</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">اختر الجلسة</label>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {unreviewedBookings.map(b => (
                  <button
                    key={b.id}
                    onClick={() => setSelectedBookingId(b.id)}
                    className={`w-full text-right px-3 py-2 rounded-xl text-sm transition-colors ${
                      selectedBookingId === b.id ? "bg-primary/10 text-primary border border-primary" : "bg-muted hover:bg-muted/80 border border-transparent"
                    }`}
                    data-testid={`select-booking-${b.id}`}
                  >
                    <span className="font-medium">{b.tutorName ?? "مدرس"}</span>
                    <span className="text-muted-foreground mr-2">— {new Date(b.date).toLocaleDateString("ar-SA")}</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">تقييمك</label>
              <StarRating rating={rating} size="lg" interactive onChange={setRating} />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">تعليقك (اختياري)</label>
              <Textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="شارك تجربتك مع المدرس..."
                className="min-h-24"
                data-testid="review-comment"
              />
            </div>
          </div>
          <DialogFooter className="flex-row-reverse gap-2">
            <Button variant="outline" onClick={() => setShowForm(false)}>إلغاء</Button>
            <Button onClick={handleSubmit} disabled={submitting || !selectedBookingId} data-testid="submit-review-btn">
              {submitting ? "جاري الإرسال..." : "إرسال التقييم"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
