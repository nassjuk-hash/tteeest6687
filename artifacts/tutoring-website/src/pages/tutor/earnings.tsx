import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DollarSign, TrendingUp, Percent, Calendar, Wallet, ArrowDownToLine, Clock, CheckCircle, XCircle, ChevronDown, ChevronUp, CreditCard, Smartphone, Globe, Receipt, ExternalLink, X, Sparkles } from "lucide-react";
import { tutorFetch } from "@/lib/tutorApi";
import { useToast } from "@/hooks/use-toast";
import { usePlatformSettings } from "@/contexts/SettingsContext";

interface EarningsData {
  summary: { totalGross: number; totalCommission: number; totalNet: number; commissionRate: number };
  transactions: Array<{
    id: number; gross: number; commission: number; net: number;
    studentName: string | null; subject: string; date: string;
  }>;
}

interface Withdrawal {
  id: number;
  amount: number;
  status: string;
  transferMethod: string | null;
  transferDetails: Record<string, string> | null;
  requestedAt: string;
  processedAt: string | null;
  rejectionNote: string | null;
  receiptUrl: string | null;
}

const METHOD_CONFIG = {
  bank:    { label: "تحويل بنكي",  icon: CreditCard,  color: "text-blue-400",   bg: "bg-blue-500/10",   border: "border-blue-500/20" },
  stc_pay: { label: "STC Pay",      icon: Smartphone,  color: "text-purple-400", bg: "bg-purple-500/10", border: "border-purple-500/20" },
  paypal:  { label: "PayPal",       icon: Globe,       color: "text-sky-400",    bg: "bg-sky-500/10",    border: "border-sky-500/20" },
};

const STATUS_CONF: Record<string, { label: string; cls: string; icon: React.ElementType }> = {
  pending:  { label: "قيد المراجعة", cls: "text-amber-400 bg-amber-500/10 border-amber-500/20", icon: Clock },
  approved: { label: "موافق عليه",   cls: "text-green-400 bg-green-500/10 border-green-500/20",  icon: CheckCircle },
  rejected: { label: "مرفوض",        cls: "text-red-400 bg-red-500/10 border-red-500/20",        icon: XCircle },
};

function WithdrawalModal({ netBalance, onClose, onSuccess }: { netBalance: number; onClose: () => void; onSuccess: () => void }) {
  const { toast } = useToast();
  const { currencySymbol } = usePlatformSettings();
  const [step, setStep] = useState<1 | 2>(1);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<"bank" | "stc_pay" | "paypal" | null>(null);
  const [details, setDetails] = useState<Record<string, string>>({});

  const mutation = useMutation({
    mutationFn: () => tutorFetch("/tutor/portal/withdrawals", {
      method: "POST",
      body: JSON.stringify({ amount: parseFloat(amount), transferMethod: method, transferDetails: details }),
    }),
    onSuccess: () => {
      toast({ title: "تم تقديم طلب السحب ✓", description: `طلب سحب ${amount} ${currencySymbol} قيد المراجعة` });
      onSuccess();
      onClose();
    },
    onError: (e: any) => toast({ title: "خطأ", description: e.message, variant: "destructive" }),
  });

  const amountNum = parseFloat(amount) || 0;
  const canStep1 = amountNum >= 50 && amountNum <= netBalance;
  const canStep2 = method !== null && (
    method === "bank" ? (details.iban?.length >= 15 && details.bankName && details.holderName) :
    method === "stc_pay" ? details.phone?.length >= 10 :
    method === "paypal" ? details.email?.includes("@") : false
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-slate-700">
          <div>
            <h2 className="text-white font-bold text-lg">طلب سحب الأرباح</h2>
            <p className="text-slate-400 text-xs mt-0.5">الخطوة {step} من 2 — {step === 1 ? "تحديد المبلغ" : "طريقة التحويل"}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {step === 1 && (
          <div className="p-5 space-y-5">
            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 text-center">
              <div className="text-slate-400 text-sm mb-1">الرصيد المتاح للسحب</div>
              <div className="text-3xl font-black text-emerald-400">{netBalance.toFixed(2)} <span className="text-lg">{currencySymbol}</span></div>
              <div className="text-slate-500 text-xs mt-1">الحد الأدنى للسحب: 50 {currencySymbol}</div>
            </div>
            <div>
              <label className="text-slate-400 text-xs font-semibold mb-2 block">المبلغ المطلوب ({currencySymbol})</label>
              <input
                type="number"
                min={50}
                max={netBalance}
                step={0.01}
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="أدخل المبلغ..."
                className="w-full bg-slate-700 border border-slate-600 text-white placeholder-slate-500 rounded-xl px-4 py-3 text-lg font-bold focus:outline-none focus:border-primary/60"
                data-testid="withdrawal-amount-input"
              />
              {amountNum > 0 && amountNum < 50 && <p className="text-red-400 text-xs mt-1.5">الحد الأدنى 50 {currencySymbol}</p>}
              {amountNum > netBalance && <p className="text-red-400 text-xs mt-1.5">المبلغ يتجاوز رصيدك المتاح</p>}
            </div>
            <div className="flex gap-2">
              {[100, 250, 500].map(v => (
                <button key={v} onClick={() => setAmount(String(Math.min(v, netBalance)))}
                  className="flex-1 px-3 py-2 bg-slate-700 text-slate-300 rounded-xl text-sm hover:bg-slate-600 hover:text-white transition-all font-medium">
                  {v} {currencySymbol}
                </button>
              ))}
              <button onClick={() => setAmount(netBalance.toFixed(2))}
                className="flex-1 px-3 py-2 bg-slate-700 text-slate-300 rounded-xl text-sm hover:bg-slate-600 hover:text-white transition-all font-medium">
                الكل
              </button>
            </div>
            <button
              onClick={() => setStep(2)}
              disabled={!canStep1}
              className="w-full py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              data-testid="withdrawal-next-btn"
            >
              التالي — اختر طريقة التحويل
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="p-5 space-y-4">
            <div className="text-center text-slate-400 text-sm">
              مبلغ السحب: <span className="text-white font-bold">{amount} {currencySymbol}</span>
            </div>

            <div className="space-y-2">
              <label className="text-slate-400 text-xs font-semibold block">اختر طريقة التحويل</label>
              {(Object.keys(METHOD_CONFIG) as Array<keyof typeof METHOD_CONFIG>).map(key => {
                const cfg = METHOD_CONFIG[key];
                const Icon = cfg.icon;
                const isSelected = method === key;
                return (
                  <button key={key} onClick={() => { setMethod(key); setDetails({}); }}
                    className={`w-full flex items-center gap-3 p-3.5 rounded-xl border transition-all text-right ${isSelected ? `${cfg.bg} ${cfg.border} border` : "bg-slate-700/50 border-slate-600 hover:border-slate-500"}`}
                    data-testid={`method-${key}`}
                  >
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${isSelected ? cfg.bg : "bg-slate-700"}`}>
                      <Icon className={`w-5 h-5 ${isSelected ? cfg.color : "text-slate-400"}`} />
                    </div>
                    <span className={`font-semibold text-sm ${isSelected ? cfg.color : "text-slate-300"}`}>{cfg.label}</span>
                    {isSelected && <span className="mr-auto text-xs text-slate-400">✓ محدد</span>}
                  </button>
                );
              })}
            </div>

            {method === "bank" && (
              <div className="space-y-3 pt-2 border-t border-slate-700/50">
                <div>
                  <label className="text-slate-400 text-xs font-semibold mb-1.5 block">الآيبان (IBAN)</label>
                  <input value={details.iban ?? ""} onChange={e => setDetails(d => ({ ...d, iban: e.target.value }))}
                    placeholder="SA00 0000 0000 0000 0000 0000"
                    className="w-full bg-slate-700 border border-slate-600 text-white placeholder-slate-500 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/60"
                    data-testid="bank-iban-input" />
                </div>
                <div>
                  <label className="text-slate-400 text-xs font-semibold mb-1.5 block">اسم البنك</label>
                  <input value={details.bankName ?? ""} onChange={e => setDetails(d => ({ ...d, bankName: e.target.value }))}
                    placeholder="مثال: البنك الأهلي السعودي"
                    className="w-full bg-slate-700 border border-slate-600 text-white placeholder-slate-500 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/60"
                    data-testid="bank-name-input" />
                </div>
                <div>
                  <label className="text-slate-400 text-xs font-semibold mb-1.5 block">اسم صاحب الحساب</label>
                  <input value={details.holderName ?? ""} onChange={e => setDetails(d => ({ ...d, holderName: e.target.value }))}
                    placeholder="الاسم كما في البطاقة البنكية"
                    className="w-full bg-slate-700 border border-slate-600 text-white placeholder-slate-500 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/60"
                    data-testid="bank-holder-input" />
                </div>
              </div>
            )}

            {method === "stc_pay" && (
              <div className="pt-2 border-t border-slate-700/50">
                <label className="text-slate-400 text-xs font-semibold mb-1.5 block">رقم الجوال المرتبط بـ STC Pay</label>
                <input value={details.phone ?? ""} onChange={e => setDetails(d => ({ ...d, phone: e.target.value }))}
                  placeholder="05XXXXXXXX"
                  type="tel"
                  className="w-full bg-slate-700 border border-slate-600 text-white placeholder-slate-500 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/60"
                  data-testid="stc-phone-input" />
              </div>
            )}

            {method === "paypal" && (
              <div className="pt-2 border-t border-slate-700/50">
                <label className="text-slate-400 text-xs font-semibold mb-1.5 block">البريد الإلكتروني لـ PayPal</label>
                <input value={details.email ?? ""} onChange={e => setDetails(d => ({ ...d, email: e.target.value }))}
                  placeholder="example@email.com"
                  type="email"
                  className="w-full bg-slate-700 border border-slate-600 text-white placeholder-slate-500 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/60"
                  data-testid="paypal-email-input" />
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button onClick={() => setStep(1)} className="px-4 py-3 bg-slate-700 text-slate-300 rounded-xl text-sm hover:bg-slate-600 transition-all font-medium">
                رجوع
              </button>
              <button
                onClick={() => mutation.mutate()}
                disabled={!canStep2 || mutation.isPending}
                className="flex-1 flex items-center justify-center gap-2 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                data-testid="submit-withdrawal-btn"
              >
                {mutation.isPending ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <ArrowDownToLine className="w-4 h-4" />}
                تقديم طلب السحب
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function WithdrawalHistory() {
  const [open, setOpen] = useState(false);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const { currencySymbol } = usePlatformSettings();
  const { data: history = [] } = useQuery<Withdrawal[]>({
    queryKey: ["tutor-withdrawals"],
    queryFn: () => tutorFetch("/tutor/portal/withdrawals"),
  });
  if (!history.length) return null;

  return (
    <div className="mt-8 bg-slate-800/50 border border-slate-700/50 rounded-2xl">
      <button className="w-full flex items-center justify-between p-5" onClick={() => setOpen(!open)}>
        <div className="flex items-center gap-2">
          <Wallet className="w-4 h-4 text-primary" />
          <span className="text-white font-bold">سجل طلبات السحب</span>
          <span className="bg-primary/20 text-primary text-xs px-2 py-0.5 rounded-full">{history.length}</span>
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
      </button>
      {open && (
        <div className="border-t border-slate-700/50 divide-y divide-slate-700/30">
          {history.map(w => {
            const sc = STATUS_CONF[w.status] ?? STATUS_CONF.pending;
            const Icon = sc.icon;
            const mKey = w.transferMethod as keyof typeof METHOD_CONFIG;
            const mCfg = METHOD_CONFIG[mKey];
            const receiptFull = w.receiptUrl
              ? (w.receiptUrl.startsWith("http") ? w.receiptUrl : w.receiptUrl)
              : null;

            return (
              <div key={w.id} className="p-4 flex items-start gap-3" data-testid={`withdrawal-row-${w.id}`}>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${sc.cls.split(" ").slice(1).join(" ")}`}>
                  <Icon className={`w-4 h-4 ${sc.cls.split(" ")[0]}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-white font-bold text-sm">{w.amount.toFixed(2)} {currencySymbol}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full border ${sc.cls}`}>{sc.label}</span>
                    {mCfg && <span className="text-xs text-slate-400">{mCfg.label}</span>}
                  </div>
                  {w.transferDetails && (
                    <div className="mt-1 text-xs text-slate-500">
                      {w.transferMethod === "bank" && (
                        <span>IBAN: {w.transferDetails.iban} · {w.transferDetails.bankName}</span>
                      )}
                      {w.transferMethod === "stc_pay" && <span>📱 {w.transferDetails.phone}</span>}
                      {w.transferMethod === "paypal" && <span>📧 {w.transferDetails.email}</span>}
                    </div>
                  )}

                  {receiptFull && (
                    <button
                      onClick={() => setReceiptPreview(receiptFull)}
                      className="mt-2 flex items-center gap-1.5 text-xs text-emerald-400 hover:text-emerald-300 transition-colors"
                      data-testid={`view-receipt-${w.id}`}
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      عرض إيصال التحويل
                    </button>
                  )}
                  {w.status === "approved" && !receiptFull && (
                    <div className="mt-1 text-xs text-slate-600 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      في انتظار رفع إيصال التحويل من الإدارة
                    </div>
                  )}

                  {w.rejectionNote && <div className="mt-1 text-xs text-red-400">سبب الرفض: {w.rejectionNote}</div>}
                  <div className="text-slate-600 text-xs mt-0.5">{new Date(w.requestedAt).toLocaleDateString("ar-SA", { year: "numeric", month: "long", day: "numeric" })}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {receiptPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setReceiptPreview(null)} />
          <div className="relative w-full max-w-2xl bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b border-slate-700">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-emerald-400" />
                <span className="text-white font-bold">إيصال التحويل</span>
              </div>
              <div className="flex items-center gap-2">
                <a href={receiptPreview} target="_blank" rel="noreferrer"
                  className="text-xs text-primary hover:underline flex items-center gap-1">
                  <ExternalLink className="w-3.5 h-3.5" />
                  فتح في تبويب جديد
                </a>
                <button onClick={() => setReceiptPreview(null)} className="text-slate-400 hover:text-white transition-colors p-1">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="p-4 flex items-center justify-center min-h-64">
              {receiptPreview.endsWith(".pdf") ? (
                <iframe src={receiptPreview} className="w-full h-96 rounded-lg" title="إيصال التحويل" />
              ) : (
                <img
                  src={receiptPreview}
                  alt="إيصال التحويل"
                  className="max-h-96 max-w-full rounded-xl object-contain"
                  onError={(e) => { (e.target as HTMLImageElement).src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='100'%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' fill='%23666'%3Eلا يمكن تحميل الصورة%3C/text%3E%3C/svg%3E"; }}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TutorEarnings() {
  const { currencySymbol } = usePlatformSettings();
  const [showModal, setShowModal] = useState(false);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery<EarningsData>({
    queryKey: ["tutor-earnings"],
    queryFn: () => tutorFetch("/tutor/portal/earnings"),
  });

  const netBalance = data?.summary.totalNet ?? 0;

  return (
    <div className="space-y-5 pb-6">

      {/* ── Hero Banner ── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-slate-900 via-emerald-950 to-slate-900 p-6 text-white shadow-2xl">
        <div className="tutor-orb-float pointer-events-none absolute -top-12 -left-12 w-56 h-56 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="tutor-orb-float-slow pointer-events-none absolute -bottom-8 right-8 w-44 h-44 rounded-full bg-teal-500/15 blur-3xl" />
        <div className="tutor-grid-pulse pointer-events-none absolute inset-0"
          style={{
            backgroundImage: "linear-gradient(rgba(255,255,255,.4) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.4) 1px,transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />
        <div className="relative flex items-start justify-between gap-4">
          <div>
            <div className="tutor-fade-up flex items-center gap-2 mb-3">
              <div className="flex items-center gap-1.5 rounded-full border border-emerald-400/30 px-3 py-1 bg-emerald-500/10">
                <Sparkles className="w-3 h-3 text-emerald-300" />
                <span className="text-emerald-200 text-[11px] font-medium">أرباحي وإيراداتي</span>
              </div>
            </div>
            <h1 className="tutor-fade-up tutor-delay-100 text-2xl font-black mb-1">أرباحي</h1>
            <p className="tutor-fade-up tutor-delay-200 text-white/40 text-sm">تفاصيل إيراداتك من الجلسات المكتملة</p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            disabled={netBalance < 50}
            className="tutor-fade-in tutor-delay-300 shrink-0 flex items-center gap-2 px-4 py-2.5 bg-emerald-500 text-white font-bold rounded-xl hover:bg-emerald-400 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-emerald-500/30 text-sm"
            data-testid="open-withdrawal-modal-btn"
            title={netBalance < 50 ? `الحد الأدنى للسحب 50 ${currencySymbol}` : ""}
          >
            <ArrowDownToLine className="w-4 h-4" />
            طلب سحب
          </button>
        </div>

        {/* KPI Strip */}
        <div className="relative mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "صافي الأرباح", val: isLoading ? null : `${netBalance.toFixed(0)} ${currencySymbol}`, accent: "border-emerald-500/40", delay: "tutor-delay-300" },
            { label: "إجمالي الإيرادات", val: isLoading ? null : `${data?.summary.totalGross?.toFixed(0) ?? 0} ${currencySymbol}`, accent: "border-blue-500/40", delay: "tutor-delay-400" },
            { label: "العمولة المحسومة", val: isLoading ? null : `${data?.summary.totalCommission?.toFixed(0) ?? 0} ${currencySymbol}`, accent: "border-orange-500/40", delay: "tutor-delay-500" },
            { label: "نسبة العمولة", val: isLoading ? null : `${data?.summary.commissionRate ?? 20}%`, accent: "border-slate-500/40", delay: "tutor-delay-600" },
          ].map(s => (
            <div key={s.label} className={`tutor-fade-up rounded-xl bg-white/5 backdrop-blur-sm border px-4 py-3 ${s.accent} ${s.delay}`}>
              <p className="text-white/45 text-[11px] mb-1.5">{s.label}</p>
              {s.val === null
                ? <div className="h-6 w-12 bg-white/15 rounded animate-pulse" />
                : <p className="tutor-count-pop text-xl font-black text-white tabular-nums">{s.val}</p>
              }
            </div>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="h-28 bg-slate-800/50 rounded-2xl animate-pulse" />)}
        </div>
      ) : (
        <>

          <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl">
            <div className="p-5 border-b border-slate-700/50">
              <h2 className="text-white font-bold">سجل المعاملات</h2>
            </div>
            {!data?.transactions.length ? (
              <div className="text-center py-12 text-slate-500 text-sm">لا توجد جلسات مكتملة بعد</div>
            ) : (
              <div className="divide-y divide-slate-700/50">
                {data.transactions.map(t => (
                  <div key={t.id} className="p-4 flex items-center gap-4" data-testid={`earning-row-${t.id}`}>
                    <div className="w-9 h-9 bg-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-400 font-bold text-sm shrink-0">
                      {t.studentName?.charAt(0) ?? "؟"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-white text-sm font-medium">{t.studentName}</div>
                      <div className="text-slate-400 text-xs flex items-center gap-2">
                        <span>{t.subject}</span>
                        <span>·</span>
                        <Calendar className="w-3 h-3" />
                        <span>{t.date ? new Date(t.date).toLocaleDateString("ar-SA") : "—"}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-emerald-400 font-bold text-sm">+{t.net.toFixed(2)} {currencySymbol}</div>
                      <div className="text-slate-500 text-xs">من {t.gross.toFixed(2)} {currencySymbol}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <WithdrawalHistory />
        </>
      )}

      {showModal && (
        <WithdrawalModal
          netBalance={netBalance}
          onClose={() => setShowModal(false)}
          onSuccess={() => {
            qc.invalidateQueries({ queryKey: ["tutor-withdrawals"] });
            qc.invalidateQueries({ queryKey: ["tutor-earnings"] });
          }}
        />
      )}
    </div>
  );
}
