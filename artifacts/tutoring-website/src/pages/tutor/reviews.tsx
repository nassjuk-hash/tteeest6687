import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { tutorFetch } from "@/lib/tutorApi";

interface ReviewsData {
  averageRating: number;
  totalReviews: number;
  reviews: Array<{
    id: number; rating: number; comment: string | null;
    studentName: string | null; createdAt: string;
  }>;
}

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`w-4 h-4 ${i <= rating ? "text-amber-400 fill-amber-400" : "text-slate-600"}`} />
      ))}
    </div>
  );
}

export default function TutorReviews() {
  const { data, isLoading } = useQuery<ReviewsData>({
    queryKey: ["tutor-reviews"],
    queryFn: () => tutorFetch("/tutor/portal/reviews"),
  });

  const dist = [5,4,3,2,1].map(r => ({
    r,
    count: data?.reviews.filter(v => Math.round(v.rating) === r).length ?? 0,
    pct: data?.totalReviews ? ((data.reviews.filter(v => Math.round(v.rating) === r).length / data.totalReviews) * 100) : 0,
  }));

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-black text-white mb-1">تقييماتي</h1>
        <p className="text-slate-400">ما يقوله طلابك عنك</p>
      </div>

      {isLoading ? (
        <div className="h-40 bg-slate-800/50 rounded-2xl animate-pulse mb-6" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-6 flex flex-col items-center justify-center text-center">
            <div className="text-6xl font-black text-white mb-2">{data?.averageRating.toFixed(1)}</div>
            <Stars rating={Math.round(data?.averageRating ?? 0)} />
            <div className="text-slate-400 text-sm mt-2">{data?.totalReviews} تقييم</div>
          </div>
          <div className="lg:col-span-2 bg-slate-800/50 border border-slate-700/50 rounded-2xl p-6">
            <h3 className="text-white font-bold mb-4">توزيع التقييمات</h3>
            <div className="space-y-2.5">
              {dist.map(({ r, count, pct }) => (
                <div key={r} className="flex items-center gap-3">
                  <span className="text-slate-400 text-sm w-4">{r}</span>
                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                  <div className="flex-1 bg-slate-700 rounded-full h-2">
                    <div className="bg-amber-400 h-2 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-slate-400 text-xs w-6 text-left">{count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-28 bg-slate-800/50 rounded-2xl animate-pulse" />)}
        </div>
      ) : null}

      <div className="space-y-3">
        {!isLoading && !data?.reviews.length ? (
          <div className="text-center py-12 bg-slate-800/30 rounded-2xl border border-slate-700/50">
            <Star className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400">لا توجد تقييمات بعد</p>
          </div>
        ) : (
          (data?.reviews ?? []).map(r => (
            <div key={r.id} className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-5" data-testid={`review-${r.id}`}>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 bg-amber-500/20 rounded-xl flex items-center justify-center text-amber-400 font-bold text-sm">
                  {r.studentName?.charAt(0) ?? "؟"}
                </div>
                <div>
                  <div className="text-white font-semibold text-sm">{r.studentName ?? "طالب"}</div>
                  <div className="text-slate-500 text-xs">{new Date(r.createdAt).toLocaleDateString("ar-SA")}</div>
                </div>
                <div className="mr-auto">
                  <Stars rating={r.rating} />
                </div>
              </div>
              {r.comment && <p className="text-slate-300 text-sm leading-relaxed bg-slate-700/30 px-4 py-3 rounded-xl">{r.comment}</p>}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
