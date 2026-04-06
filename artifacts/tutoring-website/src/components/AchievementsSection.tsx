import { useState } from "react";

const ACHIEVEMENTS = [
  {
    id: 1,
    img: "https://images.unsplash.com/photo-1556761175-4b46a572b786?w=700&q=80",
    title: "فريق WACML",
    desc: "فريق من الخبراء الطبيين والقانونيين والتقنيين يعملون على تطوير منظومة المسؤولية الطبية في غرب آسيا",
    featured: false,
  },
  {
    id: 2,
    img: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=700&q=80",
    title: "بيت بريطانيا",
    desc: "تم اختيارنا ضمن أفضل 16 شركة ناشئة في الإمارات بمجال تكنولوجيا التعليم وتم تكريمنا من معالي الدكتور أحمد الملاسي",
    featured: true,
  },
  {
    id: 3,
    img: "https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=700&q=80",
    title: "جائزة التميز التعليمي",
    desc: "حصلنا على جائزة التميز في مجال التعليم الرقمي والابتكار في الإمارات",
    featured: false,
  },
  {
    id: 4,
    img: "https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=700&q=80",
    title: "مشاركة GITEX 2023",
    desc: "مشاركتنا الفعّالة في معرض جيتكس للتكنولوجيا 2023 بدبي",
    featured: false,
  },
  {
    id: 5,
    img: "https://images.unsplash.com/photo-1551836022-deb4988cc6c0?w=700&q=80",
    title: "شراكات استراتيجية",
    desc: "إبرام شراكات استراتيجية مع أبرز المؤسسات التعليمية في دول الخليج",
    featured: false,
  },
  {
    id: 6,
    img: "https://images.unsplash.com/photo-1542744094-3a31f272c490?w=700&q=80",
    title: "+200 مدرس معتمد",
    desc: "توسعنا ليصل عدد مدرسينا المعتمدين إلى أكثر من 200 مدرس متخصص في جميع المراحل",
    featured: false,
  },
];

export function AchievementsSection() {
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <section id="achievements" className="py-0 bg-white overflow-hidden">
      {/* Title */}
      <div className="text-center pt-20 pb-10 px-4">
        <h2
          className="text-4xl sm:text-5xl font-black mb-3"
          style={{ color: "#1BB5C1" }}
        >
          إنجازاتنا
        </h2>
        <div className="flex justify-center mb-4">
          <svg width="220" height="10" viewBox="0 0 220 10" fill="none">
            <path d="M4 6 Q55 2 110 6 Q165 10 216 5" stroke="#F5A623" strokeWidth="3.5" strokeLinecap="round" fill="none"/>
          </svg>
        </div>
        <p className="text-slate-500 text-base max-w-lg mx-auto">
          مسيرة حافلة بالنجاحات والإنجازات التي نفخر بها
        </p>
      </div>

      {/* Masonry grid */}
      <div
        className="grid gap-1"
        style={{ gridTemplateColumns: "repeat(3, 1fr)", gridTemplateRows: "280px 260px" }}
      >
        {ACHIEVEMENTS.map((item) => {
          const isVisible = item.featured || hovered === item.id;
          return (
            <div
              key={item.id}
              className="relative overflow-hidden cursor-pointer"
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

              {/* Overlay */}
              <div
                className="absolute inset-0 flex flex-col justify-end p-6 transition-all duration-400"
                style={{
                  background: isVisible
                    ? "linear-gradient(to top, rgba(15,42,88,0.92) 0%, rgba(15,42,88,0.6) 50%, rgba(0,0,0,0.1) 100%)"
                    : "linear-gradient(to top, rgba(0,0,0,0.3) 0%, transparent 60%)",
                }}
              >
                <div
                  className="transition-all duration-400"
                  style={{
                    opacity: isVisible ? 1 : 0,
                    transform: isVisible ? "translateY(0)" : "translateY(16px)",
                  }}
                >
                  <h3 className="text-white font-black text-xl mb-2 leading-snug text-right">
                    {item.title}
                  </h3>
                  <p className="text-white/80 text-sm leading-relaxed text-right">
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
