import { AdminLayout } from "@/components/layout/AdminLayout";
import { Construction, Wrench, Clock, Bell, Users2, PhoneCall, TrendingUp } from "lucide-react";

export default function CrmPage() {
  return (
    <AdminLayout>
      <div className="flex flex-col items-center justify-center min-h-[70vh] text-center px-4">
        <div className="relative mb-8">
          <div className="w-32 h-32 rounded-3xl bg-gradient-to-br from-blue-100 to-cyan-100 flex items-center justify-center shadow-xl">
            <Users2 className="w-16 h-16 text-blue-500" />
          </div>
          <span className="absolute -top-2 -left-2 w-8 h-8 bg-amber-400 rounded-full flex items-center justify-center shadow-md animate-bounce">
            <Wrench className="w-4 h-4 text-white" />
          </span>
        </div>

        <h1 className="text-3xl font-bold text-slate-800 mb-3">
          إدارة علاقات العملاء
        </h1>
        <p className="text-slate-400 text-sm mb-4">CRM — Customer Relationship Management</p>

        <div className="inline-flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-700 rounded-full px-5 py-2 text-sm font-semibold mb-6">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          قيد الصيانة والتطوير
        </div>

        <p className="text-slate-500 text-base max-w-md leading-relaxed mb-8">
          نعمل حالياً على بناء نظام إدارة علاقات العملاء لتتبع الطلاب والمدرسين
          وإدارة التواصل بشكل احترافي. سيكون متاحاً قريباً بإذن الله.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-lg w-full mb-6">
          {[
            { icon: PhoneCall,   label: "متابعة العملاء",  desc: "تتبع كل تواصل" },
            { icon: TrendingUp,  label: "تحليلات متقدمة",  desc: "نمو وإحصاءات" },
            { icon: Bell,        label: "تنبيهات ذكية",    desc: "لا تفوت فرصة" },
          ].map(({ icon: Icon, label, desc }) => (
            <div key={label} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-col items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
                <Icon className="w-5 h-5 text-blue-500" />
              </div>
              <p className="font-semibold text-slate-700 text-sm">{label}</p>
              <p className="text-xs text-slate-400">{desc}</p>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-50 rounded-xl px-4 py-2.5 border border-slate-100">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          سيتم الإطلاق في الإصدار القادم من المنصة
        </div>
      </div>
    </AdminLayout>
  );
}
