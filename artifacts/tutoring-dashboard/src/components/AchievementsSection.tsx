import { useState } from "react";
import { Trophy, Award, Star, TrendingUp, Users, Globe } from "lucide-react";

const ACHIEVEMENTS = [
  {
    id: 1,
    img: "https://images.unsplash.com/photo-1556761175-4b46a572b786?w=700&q=80",
    title: "فريق ثقة للتعليم",
    desc: "فريق من المتخصصين التربويين والتقنيين يعملون لخدمة الطلاب وتمكين المعلمين",
    icon: Users,
    featured: false,
    color: "#6366f1",
  },
  {
    id: 2,
    img: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=700&q=80",
    title: "بيت بريطانيا",
    desc: "تم اختيارنا ضمن أفضل 16 شركة ناشئة في الإمارات بمجال تكنولوجيا التعليم وتم تكريمنا من معالي الدكتور أحمد الملاسي",
    icon: Trophy,
    featured: true,
    color: "#F5A623",
  },
  {
    id: 3,
    img: "https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=700&q=80",
    title: "جائزة التميز التعليمي",
    desc: "حصلنا على جائزة التميز في مجال التعليم الرقمي والابتكار في الإمارات",
    icon: Award,
    featured: false,
    color: "#10b981",
  },
  {
    id: 4,
    img: "https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=700&q=80",
    title: "مشاركة GITEX 2023",
    desc: "مشاركتنا الفعّالة في معرض جيتكس للتكنولوجيا 2023 بدبي أمام آلاف الزوار",
    icon: Globe,
    featured: false,
    color: "#3b82f6",
  },
  {
    id: 5,
    img: "https://images.unsplash.com/photo-1551836022-deb4988cc6c0?w=700&q=80",
    title: "شراكات استراتيجية",
    desc: "إبرام شراكات استراتيجية مع أبرز المؤسسات التعليمية في دول الخليج",
    icon: TrendingUp,
    featured: false,
    color: "#8b5cf6",
  },
  {
    id: 6,
    img: "https://images.unsplash.com/photo-1542744094-3a31f272c490?w=700&q=80",
    title: "+200 مدرس معتمد",
    desc: "توسعنا ليصل عدد مدرسينا المعتمدين إلى أكثر من 200 مدرس متخصص في جميع المراحل",
    icon: Star,
    featured: false,
    color: "#ec4899",
  },
];

export function AchievementsSection() {
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <section className="mt-6 rounded-2xl overflow-hidden border border-border/60 shadow-sm">
      {/* Header banner */}
      <div
        className="relative px-6 py-8 overflow-hidden"
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)",
        }}
      >
        {/* Decorative orbs */}
        <div className="absolute top-0 left-1/3 w-48 h-48 rounded-full blur-[80px] opacity-20"
          style={{ background: "#6366f1" }} />
        <div className="absolute bottom-0 right-1/4 w-36 h-36 rounded-full blur-[60px] opacity-15"
          style={{ background: "#F5A623" }} />
        {/* Grid overlay */}
        <div className="absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: "linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)", backgroundSize: "32px 32px" }} />

        <div className="relative text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-4"
            style={{ background: "rgba(245,166,35,0.15)", border: "1px solid rgba(245,166,35,0.3)", color: "#F5A623" }}>
            <Trophy className="w-3.5 h-3.5" />
            مسيرة نجاح
          </div>
          <h2 className="text-3xl font-black text-white mb-2">إنجازاتنا</h2>
          <div className="flex justify-center mb-3">
            <svg width="180" height="8" viewBox="0 0 180 8" fill="none">
              <path d="M4 5 Q45 1 90 5 Q135 9 176 4" stroke="#F5A623" strokeWidth="3" strokeLinecap="round" fill="none"/>
            </svg>
          </div>
          <p className="text-white/50 text-sm">مسيرة حافلة بالنجاحات والإنجازات التي نفخر بها</p>
        </div>
      </div>

      {/* Photo grid */}
      <div
        className="grid gap-0.5 bg-border/30"
        style={{ gridTemplateColumns: "repeat(3, 1fr)", gridTemplateRows: "240px 220px" }}
      >
        {ACHIEVEMENTS.map((item) => {
          const isVisible = item.featured || hovered === item.id;
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className="relative overflow-hidden cursor-pointer group"
              onMouseEnter={() => setHovered(item.id)}
              onMouseLeave={() => setHovered(null)}
            >
              {/* Photo */}
              <img
                src={item.img}
                alt={item.title}
                className="w-full h-full object-cover transition-transform duration-700"
                style={{ transform: hovered === item.id ? "scale(1.08)" : "scale(1)" }}
              />

              {/* Dark gradient always */}
              <div className="absolute inset-0"
                style={{ background: "linear-gradient(to top, rgba(10,20,50,0.85) 0%, rgba(0,0,0,0.15) 60%, transparent 100%)" }} />

              {/* Overlay content */}
              <div
                className="absolute inset-0 flex flex-col justify-end p-5 transition-all duration-400"
                style={{
                  background: isVisible
                    ? `linear-gradient(to top, rgba(10,20,50,0.96) 0%, rgba(10,20,50,0.65) 55%, rgba(0,0,0,0.05) 100%)`
                    : "transparent",
                }}
              >
                {/* Icon badge */}
                <div
                  className="absolute top-4 right-4 w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-400"
                  style={{
                    background: isVisible ? item.color + "dd" : "rgba(255,255,255,0.15)",
                    opacity: isVisible ? 1 : 0.6,
                    boxShadow: isVisible ? `0 4px 14px ${item.color}66` : "none",
                  }}
                >
                  <Icon className="w-4 h-4 text-white" />
                </div>

                <div
                  className="transition-all duration-400"
                  style={{
                    opacity: isVisible ? 1 : 0,
                    transform: isVisible ? "translateY(0)" : "translateY(14px)",
                  }}
                >
                  {/* Title with colored accent */}
                  <div className="flex items-start gap-2 mb-2">
                    <div className="w-1 h-5 rounded-full mt-0.5 shrink-0" style={{ background: item.color }} />
                    <h3 className="text-white font-black text-base leading-snug text-right flex-1">
                      {item.title}
                    </h3>
                  </div>
                  <p className="text-white/70 text-xs leading-relaxed text-right pr-3">
                    {item.desc}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
