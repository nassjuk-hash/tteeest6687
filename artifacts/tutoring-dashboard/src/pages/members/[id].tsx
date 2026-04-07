import { useState, useEffect } from "react";
import { useParams, Link } from "wouter";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowRight, User, Mail, Phone, Calendar, Package, Receipt,
  CheckCircle, Clock, XCircle, ExternalLink, Loader2,
  ArrowUpCircle, Eye,
} from "lucide-react";

const API = import.meta.env.VITE_API_URL ?? "";

interface Member {
  id: number;
  name: string;
  email: string;
  phone?: string;
  avatar_url?: string;
  status: string;
  created_at: string;
}

interface MemberMembership {
  id: number;
  packageId: number;
  packageName: string;
  purchasedAt: string;
  expiresAt: string | null;
  isActive: boolean;
  receiptUrl: string | null;
  receiptStatus: string;
  upgradeFromId: number | null;
  upgradePrice: string | null;
}

const RECEIPT_STATUS: Record<string, { label: string; color: string }> = {
  none:           { label: "لا إيصال",       color: "bg-slate-100 text-slate-500" },
  pending_review: { label: "قيد المراجعة",   color: "bg-amber-100 text-amber-700" },
  approved:       { label: "موافق عليه",     color: "bg-emerald-100 text-emerald-700" },
  rejected:       { label: "مرفوض",          color: "bg-red-100 text-red-700" },
};

function isExpired(expiresAt: string | null) {
  if (!expiresAt) return false;
  return new Date(expiresAt) < new Date();
}

function ReceiptModal({ url, onClose }: { url: string; onClose: () => void }) {
  const [imgError, setImgError] = useState(false);
  const isPdf = url.toLowerCase().includes(".pdf");
  const isImage = !isPdf && /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(url);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75" onClick={onClose}>
      <div className="max-w-2xl w-full bg-white rounded-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b bg-slate-50">
          <span className="font-bold text-[#0B2447] flex items-center gap-2 text-sm">
            <Receipt className="w-4 h-4 text-[#19A7CE]" /> معاينة الإيصال
          </span>
          <div className="flex items-center gap-2">
            <a href={url} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B2447] text-white text-xs font-semibold hover:bg-[#19A7CE] transition-colors">
              <Eye className="w-3.5 h-3.5" /> فتح في تبويب
            </a>
            <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
              <XCircle className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="p-4 flex items-center justify-center bg-slate-100 min-h-72">
          {isPdf ? (
            <iframe src={url} className="w-full rounded-lg border bg-white" style={{ height: "60vh" }} title="إيصال PDF" />
          ) : isImage && !imgError ? (
            <img src={url} alt="إيصال" className="max-w-full rounded-lg object-contain shadow-md" style={{ maxHeight: "60vh" }} onError={() => setImgError(true)} />
          ) : (
            <div className="text-center py-10">
              <Receipt className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500 text-sm mb-5">{imgError ? "تعذّر تحميل الصورة" : "ملف مرفق"}</p>
              <a href={url} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B2447] text-white text-sm font-bold hover:bg-[#19A7CE] transition-colors">
                <Eye className="w-4 h-4" /> فتح الملف
              </a>
            </div>
          )}
        </div>
        <div className="px-5 py-3 border-t bg-slate-50 flex items-center justify-between">
          <span className="text-xs text-slate-400 truncate max-w-xs">{url.split("/").pop()}</span>
          <button onClick={onClose} className="text-xs text-slate-500 hover:text-slate-700 font-medium">إغلاق</button>
        </div>
      </div>
    </div>
  );
}

export default function MemberDetail() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const { toast } = useToast();

  const [member, setMember] = useState<Member | null>(null);
  const [memberships, setMemberships] = useState<MemberMembership[]>([]);
  const [loading, setLoading] = useState(true);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [studentRes, memRes] = await Promise.all([
          fetch(`${API}/api/students/${id}`),
          fetch(`${API}/api/member-memberships?studentId=${id}`),
        ]);
        if (studentRes.ok) setMember(await studentRes.json());
        if (memRes.ok) setMemberships(await memRes.json());
      } catch {
        toast({ title: "خطأ", description: "تعذّر تحميل بيانات العضو", variant: "destructive" });
      }
      setLoading(false);
    };
    if (id) load();
  }, [id]);

  const activeMemberships = memberships.filter(m => m.isActive && !isExpired(m.expiresAt));
  const expiredMemberships = memberships.filter(m => !m.isActive || isExpired(m.expiresAt));

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-[#19A7CE]" />
        </div>
      </AdminLayout>
    );
  }

  if (!member) {
    return (
      <AdminLayout>
        <div className="flex flex-col items-center justify-center h-64 gap-4 text-slate-400">
          <User className="w-16 h-16 opacity-30" />
          <p className="text-lg">لم يُعثر على العضو</p>
          <Link href="/members" className="text-[#19A7CE] hover:underline text-sm">→ العودة للأعضاء</Link>
        </div>
      </AdminLayout>
    );
  }

  const initials = member.name.split(" ").slice(0, 2).map(n => n[0]).join("");

  return (
    <AdminLayout>
      <div className="p-6 max-w-4xl mx-auto space-y-6" dir="rtl">

        {/* breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <Link href="/members" className="hover:text-[#0B2447] transition-colors">الأعضاء</Link>
          <ArrowRight className="w-3.5 h-3.5 rotate-180" />
          <span className="text-slate-700 font-medium">{member.name}</span>
        </div>

        {/* header card */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 flex items-center gap-5">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#0B2447] to-[#19A7CE] flex items-center justify-center text-white text-2xl font-bold flex-shrink-0">
            {initials}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-bold text-[#0B2447]">{member.name}</h1>
              <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${member.status === "active" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-600"}`}>
                {member.status === "active" ? "نشط" : "موقوف"}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">
              <span className="flex items-center gap-1.5"><Mail className="w-4 h-4" />{member.email}</span>
              {member.phone && <span className="flex items-center gap-1.5"><Phone className="w-4 h-4" />{member.phone}</span>}
              <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4" />
                انضم {new Date(member.created_at).toLocaleDateString("ar-SA")}
              </span>
            </div>
          </div>
          <div className="flex gap-2">
            <Link href={`/students/${member.id}`}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-600 hover:bg-slate-50 transition-colors">
              <ExternalLink className="w-3.5 h-3.5" />
              الملف الكامل
            </Link>
          </div>
        </div>

        {/* stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 text-center">
            <div className="text-3xl font-bold text-[#0B2447]">{memberships.length}</div>
            <div className="text-sm text-slate-500 mt-1">إجمالي الاشتراكات</div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 text-center">
            <div className="text-3xl font-bold text-emerald-600">{activeMemberships.length}</div>
            <div className="text-sm text-slate-500 mt-1">اشتراكات نشطة</div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 text-center">
            <div className="text-3xl font-bold text-slate-400">{expiredMemberships.length}</div>
            <div className="text-sm text-slate-500 mt-1">اشتراكات منتهية</div>
          </div>
        </div>

        {/* memberships */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
          <div className="p-5 border-b border-slate-100 flex items-center gap-3">
            <Package className="w-5 h-5 text-[#19A7CE]" />
            <h2 className="text-base font-bold text-[#0B2447]">سجل العضويات</h2>
          </div>
          {memberships.length === 0 ? (
            <div className="p-12 text-center text-slate-400">
              <Package className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p>لا توجد عضويات مسجّلة</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="text-right px-5 py-3 font-semibold text-slate-600">الباقة</th>
                  <th className="text-right px-5 py-3 font-semibold text-slate-600">تاريخ الاشتراك</th>
                  <th className="text-right px-5 py-3 font-semibold text-slate-600">الانتهاء</th>
                  <th className="text-right px-5 py-3 font-semibold text-slate-600">حالة الإيصال</th>
                  <th className="text-right px-5 py-3 font-semibold text-slate-600">الحالة</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {memberships.map(m => {
                  const expired = isExpired(m.expiresAt);
                  const rs = RECEIPT_STATUS[m.receiptStatus] ?? RECEIPT_STATUS.none;
                  return (
                    <tr key={m.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-[#0B2447]">{m.packageName}</span>
                          {m.upgradeFromId && (
                            <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-bold">
                              <ArrowUpCircle className="w-2.5 h-2.5" /> ترقية
                            </span>
                          )}
                        </div>
                        {m.upgradePrice && (
                          <div className="text-[10px] text-slate-400 mt-0.5">فرق السعر: {m.upgradePrice} ر.س</div>
                        )}
                      </td>
                      <td className="px-5 py-3 text-slate-500 text-xs">
                        {new Date(m.purchasedAt).toLocaleDateString("ar-SA")}
                      </td>
                      <td className="px-5 py-3">
                        {m.expiresAt ? (
                          <span className={`text-xs ${expired ? "text-red-500" : "text-slate-500"}`}>
                            {new Date(m.expiresAt).toLocaleDateString("ar-SA")}
                            {expired && " (منتهية)"}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-300">غير محدد</span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${rs.color}`}>
                          {rs.label}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        {m.isActive && !expired ? (
                          <span className="flex items-center gap-1 text-xs text-emerald-600 font-medium">
                            <CheckCircle className="w-3.5 h-3.5" /> نشطة
                          </span>
                        ) : expired ? (
                          <span className="flex items-center gap-1 text-xs text-slate-400">
                            <Clock className="w-3.5 h-3.5" /> منتهية
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-xs text-red-400">
                            <XCircle className="w-3.5 h-3.5" /> غير نشطة
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        {m.receiptUrl && (
                          <button
                            onClick={() => setReceiptPreview(m.receiptUrl)}
                            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 border border-blue-200 transition-colors">
                            <Receipt className="w-3 h-3" /> إيصال
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {receiptPreview && (
        <ReceiptModal url={receiptPreview} onClose={() => setReceiptPreview(null)} />
      )}
    </AdminLayout>
  );
}
