import { Link } from "wouter";
import { Video, MapPin, CalendarCheck } from "lucide-react";
import { usePlatformSettings } from "@/contexts/SettingsContext";

interface TutorCardProps {
  id: number;
  name: string;
  subject: string;
  bio?: string | null;
  rating: number;
  totalBookings: number;
  hourlyRate: number;
  sessionPrice?: number | null;
  status: string;
  avatarUrl?: string | null;
  availableOnline?: boolean | null;
  availableInPerson?: boolean | null;
  experience?: number | null;
}

const SUBJECT_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  default: { bg: "bg-primary/10", text: "text-primary", border: "border-primary/20" },
  رياضيات: { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200" },
  فيزياء: { bg: "bg-indigo-50", text: "text-indigo-700", border: "border-indigo-200" },
  كيمياء: { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200" },
  "اللغة الإنجليزية": { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
  "اللغة العربية": { bg: "bg-rose-50", text: "text-rose-700", border: "border-rose-200" },
};

function getSubjectColor(subject: string) {
  return SUBJECT_COLORS[subject] ?? SUBJECT_COLORS.default;
}

const AVATAR_GRADIENTS = [
  "from-blue-500 to-indigo-600",
  "from-violet-500 to-purple-600",
  "from-emerald-500 to-teal-600",
  "from-rose-500 to-pink-600",
  "from-amber-500 to-orange-600",
  "from-cyan-500 to-blue-600",
];

function getGradient(id: number) {
  return AVATAR_GRADIENTS[id % AVATAR_GRADIENTS.length];
}

function StarRating({ rating }: { rating: number }) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  return (
    <div className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => (
        <svg key={i} className={`w-3.5 h-3.5 ${i <= full ? "text-amber-400" : i === full + 1 && half ? "text-amber-300" : "text-gray-200"}`} fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
        </svg>
      ))}
    </div>
  );
}

function VerifiedBadge() {
  return (
    <svg width="17" height="17" viewBox="0 0 22 22" fill="none" className="flex-shrink-0 mt-0.5">
      <path d="M11 1L13.39 3.26L16.61 2.74L17.56 5.84L20.46 7.26L19.5 10.5L21.5 13.24L19.5 14.5L19.5 18L16.5 18.5L14.74 21.26L11 20L7.26 21.26L5.5 18.5L2.5 18L2.5 14.5L0.5 13.24L2.5 10.5L1.54 7.26L4.44 5.84L5.39 2.74L8.61 3.26L11 1Z" fill="#1D9BF0"/>
      <path d="M7.5 11.5L9.5 13.5L14.5 8.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

export function TutorCard({
  id, name, subject, bio, rating, totalBookings, hourlyRate,
  sessionPrice, status, avatarUrl, availableOnline, availableInPerson, experience
}: TutorCardProps) {
  const { currencySymbol } = usePlatformSettings();
  const isVerified = status === "active";
  const displayPrice = sessionPrice ?? hourlyRate;
  const initials = name.split(" ").slice(0, 2).map(n => n[0]).join("");
  const subjectColor = getSubjectColor(subject);
  const gradient = getGradient(id);

  return (
    <Link href={`/tutors/${id}`}>
      <div
        className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col cursor-pointer"
        data-testid={`tutor-card-${id}`}
      >
        {/* ── Top strip: avatar centred on gradient ── */}
        <div className="relative bg-gradient-to-br from-gray-50 to-gray-100 pt-8 pb-6 flex flex-col items-center px-5">

          {/* Online dot – top left */}
          {availableOnline !== false && (
            <span className="absolute top-3 right-3 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 bg-white border border-emerald-100 rounded-full px-2 py-0.5 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              أونلاين
            </span>
          )}
          {availableInPerson && !availableOnline && (
            <span className="absolute top-3 right-3 flex items-center gap-1.5 text-[11px] font-semibold text-violet-600 bg-white border border-violet-100 rounded-full px-2 py-0.5 shadow-sm">
              <MapPin className="w-3 h-3" />
              حضوري
            </span>
          )}

          {/* Avatar */}
          <div className="relative inline-block">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={name}
                className="w-20 h-20 rounded-full object-cover ring-4 ring-white shadow-md block"
              />
            ) : (
              <div className={`w-20 h-20 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center text-white text-2xl font-black ring-4 ring-white shadow-md`}>
                {initials}
              </div>
            )}
            {isVerified && (
              <span className="absolute bottom-0 right-0 translate-x-1 translate-y-1 bg-white rounded-full p-[3px] shadow-md ring-1 ring-white">
                <VerifiedBadge />
              </span>
            )}
          </div>

          {/* Name */}
          <h3 className="mt-3 text-[15px] font-black text-gray-900 text-center leading-snug" data-testid={`tutor-name-${id}`}>
            {name}
          </h3>

          {/* Subject pill */}
          <span className={`mt-1.5 inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full border ${subjectColor.bg} ${subjectColor.text} ${subjectColor.border}`}>
            {subject}
          </span>
        </div>

        {/* ── Stars + sessions ── */}
        <div className="flex items-center justify-center gap-2 py-3 border-b border-gray-50 bg-white px-5">
          <StarRating rating={rating} />
          <span className="text-sm font-bold text-gray-800">{rating.toFixed(1)}</span>
          <span className="w-1 h-1 rounded-full bg-gray-300" />
          <span className="text-xs text-gray-400">{totalBookings} جلسة</span>
          {experience ? (
            <>
              <span className="w-1 h-1 rounded-full bg-gray-300" />
              <span className="text-xs text-gray-400">{experience} سنة خبرة</span>
            </>
          ) : null}
        </div>

        {/* ── Bio ── */}
        {bio && (
          <p className="text-gray-500 text-xs leading-relaxed text-center line-clamp-2 px-5 py-3 flex-1">
            {bio}
          </p>
        )}

        {/* ── Session types (if both) ── */}
        {availableOnline !== false && availableInPerson && (
          <div className="flex justify-center gap-2 px-5 pb-2">
            <span className="flex items-center gap-1 text-[11px] text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full font-medium">
              <Video className="w-3 h-3" /> أونلاين
            </span>
            <span className="flex items-center gap-1 text-[11px] text-violet-600 bg-violet-50 border border-violet-100 px-2 py-0.5 rounded-full font-medium">
              <MapPin className="w-3 h-3" /> حضوري
            </span>
          </div>
        )}

        {/* ── Footer: price + CTA ── */}
        <div className="mt-auto px-5 pb-5 pt-3 border-t border-gray-50">
          <div className="flex items-center justify-between mb-3">
            <div>
              <span className="text-[11px] text-gray-400 block mb-0.5">السعر للجلسة</span>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-black text-primary leading-none">{displayPrice}</span>
                <span className="text-xs text-gray-400 font-medium">{currencySymbol}</span>
              </div>
            </div>
            {isVerified && (
              <span className="flex items-center gap-1 text-[11px] font-semibold text-blue-600 bg-blue-50 border border-blue-100 px-2 py-1 rounded-lg">
                <svg width="11" height="11" viewBox="0 0 22 22" fill="none"><path d="M11 1L13.39 3.26L16.61 2.74L17.56 5.84L20.46 7.26L19.5 10.5L21.5 13.24L19.5 14.5L19.5 18L16.5 18.5L14.74 21.26L11 20L7.26 21.26L5.5 18.5L2.5 18L2.5 14.5L0.5 13.24L2.5 10.5L1.54 7.26L4.44 5.84L5.39 2.74L8.61 3.26L11 1Z" fill="#1D9BF0"/><path d="M7.5 11.5L9.5 13.5L14.5 8.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                مدرس موثق
              </span>
            )}
          </div>

          <button
            className="w-full py-3 bg-primary group-hover:bg-primary/90 text-white font-bold text-sm rounded-xl transition-colors shadow-sm shadow-primary/25 flex items-center justify-center gap-2"
            data-testid={`book-tutor-${id}`}
          >
            <CalendarCheck className="w-4 h-4" />
            احجز الآن
          </button>
        </div>
      </div>
    </Link>
  );
}
