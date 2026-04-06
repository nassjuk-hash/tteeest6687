import { AdminLayout } from "@/components/layout/AdminLayout";
import { useListReviews, useToggleReviewVisibility, getListReviewsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Eye, EyeOff, Star, MessageSquare, TrendingUp, ThumbsUp } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

function Stars({ rating, size = "sm" }: { rating: number; size?: "sm" | "md" }) {
  return (
    <div className="flex items-center gap-0.5" dir="ltr">
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} className={cn(
          size === "sm" ? "w-3 h-3" : "w-4 h-4",
          i < rating ? "text-amber-400 fill-amber-400" : "text-gray-200 fill-gray-200"
        )} />
      ))}
    </div>
  );
}

export default function Reviews() {
  const [page, setPage] = useState(1);
  const [visFilter, setVisFilter] = useState<"all" | "visible" | "hidden">("all");
  const { data, isLoading } = useListReviews({ page, limit: 15 });
  const queryClient = useQueryClient();
  const toggleVisibility = useToggleReviewVisibility();

  const handleToggle = (id: number) => {
    toggleVisibility.mutate({ id }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListReviewsQueryKey() }) });
  };

  const reviews = data?.reviews ?? [];
  const filtered = reviews.filter(r => visFilter === "all" || (visFilter === "visible" ? r.isVisible : !r.isVisible));
  const avgRating = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : "—";
  const visibleCount = reviews.filter(r => r.isVisible).length;

  return (
    <AdminLayout>
      <div className="space-y-6 pb-4">

        {/* ── Banner ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-slate-900 via-amber-950 to-slate-900 p-6 text-white shadow-2xl">
          <div className="pointer-events-none absolute -top-16 -right-10 w-56 h-56 rounded-full bg-amber-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-10 left-10 w-44 h-44 rounded-full bg-orange-500/15 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 opacity-[0.03]"
            style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)", backgroundSize: "28px 28px" }} />
          <div className="relative flex items-start gap-4">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 border border-amber-400/25">
                  <Star className="w-4 h-4 text-amber-300" />
                </div>
                <span className="text-amber-300 text-sm font-medium">لوحة الإدارة</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight">التقييمات والمراجعات</h1>
              <p className="text-white/45 text-sm mt-1">مراقبة تقييمات الطلاب للمدرسين والتحكم بظهورها</p>
            </div>
          </div>
          <div className="relative mt-5 grid grid-cols-3 gap-3">
            {[
              { label: "إجمالي التقييمات", val: data?.total, icon: MessageSquare, accent: "border-amber-500/40" },
              { label: "متوسط التقييم", val: isLoading ? null : avgRating, icon: TrendingUp, accent: "border-orange-500/40" },
              { label: "التقييمات الظاهرة", val: isLoading ? null : visibleCount, icon: ThumbsUp, accent: "border-emerald-500/40" },
            ].map(s => (
              <div key={s.label} className={cn("rounded-xl bg-white/5 border px-4 py-3 flex items-center gap-3", s.accent)}>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 shrink-0">
                  <s.icon className="w-4 h-4 text-white/70" />
                </div>
                <div>
                  {isLoading || s.val === null ? <div className="h-5 w-8 bg-white/15 rounded animate-pulse mb-0.5" /> : <p className="text-lg font-bold leading-none">{s.val}</p>}
                  <p className="text-white/45 text-[11px] mt-0.5">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Filter ── */}
        <div className="flex items-center gap-1 bg-muted/60 rounded-xl p-1 w-fit">
          {[{ k: "all", l: "الكل" }, { k: "visible", l: "ظاهر" }, { k: "hidden", l: "مخفي" }].map(t => (
            <button key={t.k} onClick={() => setVisFilter(t.k as any)}
              className={cn("px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-200",
                visFilter === t.k ? "bg-card shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}>
              {t.l}
            </button>
          ))}
        </div>

        {/* ── Cards Grid ── */}
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="rounded-2xl bg-card border p-5 space-y-3">
                <div className="flex items-center gap-3"><Skeleton className="h-10 w-10 rounded-xl" /><div className="space-y-2 flex-1"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-3 w-1/2" /></div></div>
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 rounded-2xl border border-dashed border-border/60 bg-muted/20">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4"><Star className="w-7 h-7 text-muted-foreground/40" /></div>
            <p className="font-semibold text-muted-foreground">لا توجد تقييمات</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map(review => (
              <div key={review.id} className={cn(
                "group rounded-2xl bg-card border border-border/60 shadow-sm hover:shadow-md hover:border-border transition-all duration-200 flex flex-col overflow-hidden",
                !review.isVisible && "opacity-60"
              )}>
                {/* Top */}
                <div className="p-4 flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white font-bold text-sm shrink-0">
                      {review.tutorName.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">{review.tutorName}</p>
                      <p className="text-xs text-muted-foreground truncate">بقلم: {review.studentName}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <Stars rating={review.rating} />
                    <span className="text-xs text-muted-foreground">{review.rating}/5</span>
                  </div>
                </div>

                {/* Comment */}
                <div className="px-4 pb-3 flex-1">
                  {review.comment ? (
                    <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">{review.comment}</p>
                  ) : (
                    <p className="text-xs text-muted-foreground italic">بدون تعليق</p>
                  )}
                </div>

                {/* Footer */}
                <div className="border-t border-border/40 px-4 py-3 flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{format(new Date(review.createdAt), "yyyy-MM-dd")}</span>
                  <div className="flex items-center gap-2">
                    <span className={cn("text-[11px] font-semibold rounded-full px-2.5 py-0.5",
                      review.isVisible ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-muted text-muted-foreground border border-border/40")}>
                      {review.isVisible ? "ظاهر" : "مخفي"}
                    </span>
                    <button
                      onClick={() => handleToggle(review.id)}
                      disabled={toggleVisibility.isPending}
                      title={review.isVisible ? "إخفاء" : "إظهار"}
                      className={cn("flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium border transition-all",
                        review.isVisible
                          ? "text-muted-foreground hover:text-red-600 hover:bg-red-50 hover:border-red-200 border-border/40"
                          : "text-emerald-700 hover:bg-emerald-50 border-emerald-200"
                      )}>
                      {review.isVisible ? <><EyeOff className="w-3 h-3" /> إخفاء</> : <><Eye className="w-3 h-3" /> إظهار</>}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {data && data.total > 15 && (
          <div className="flex items-center justify-center gap-2">
            <Button variant="outline" size="sm" className="rounded-xl" disabled={page === 1} onClick={() => setPage(p => p - 1)}>السابق</Button>
            <span className="text-sm text-muted-foreground px-3">صفحة {page}</span>
            <Button variant="outline" size="sm" className="rounded-xl" disabled={page * 15 >= data.total} onClick={() => setPage(p => p + 1)}>التالي</Button>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
