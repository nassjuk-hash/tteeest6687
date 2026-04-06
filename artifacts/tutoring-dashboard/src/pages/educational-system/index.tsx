import { AdminLayout } from "@/components/layout/AdminLayout";
import { Construction, Wrench, Clock, Bell } from "lucide-react";

export default function EducationalSystem() {
  return (
    <AdminLayout>
      <div className="flex flex-col items-center justify-center min-h-[70vh] text-center px-4">
        <div className="relative mb-8">
          <div className="w-32 h-32 rounded-3xl bg-gradient-to-br from-violet-100 to-indigo-100 flex items-center justify-center shadow-xl">
            <Construction className="w-16 h-16 text-violet-500" />
          </div>
          <span className="absolute -top-2 -left-2 w-8 h-8 bg-amber-400 rounded-full flex items-center justify-center shadow-md animate-bounce">
            <Wrench className="w-4 h-4 text-white" />
          </span>
        </div>

        <h1 className="text-3xl font-bold text-slate-800 mb-3">
          النظام التعليمي
        </h1>

        <div className="inline-flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-700 rounded-full px-5 py-2 text-sm font-semibold mb-6">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          قيد الصيانة والتطوير
        </div>

        <p className="text-slate-500 text-base max-w-md leading-relaxed mb-8">
          نعمل حالياً على تطوير هذا القسم وإضافة ميزات متقدمة للنظام التعليمي.
          سيكون متاحاً قريباً بإذن الله.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-lg w-full">
          {[
            { icon: Clock,        label: "قريباً",           desc: "سيُطلق قريباً" },
            { icon: Wrench,       label: "تحت التطوير",       desc: "جارٍ البناء" },
            { icon: Bell,         label: "سنُعلمك",           desc: "عند الإطلاق" },
          ].map(({ icon: Icon, label, desc }) => (
            <div key={label} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-col items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center">
                <Icon className="w-5 h-5 text-violet-500" />
              </div>
              <p className="font-semibold text-slate-700 text-sm">{label}</p>
              <p className="text-xs text-slate-400">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}
