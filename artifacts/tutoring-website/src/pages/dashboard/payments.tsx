import { useState, useEffect } from "react";
import { CreditCard, DollarSign, TrendingUp, Calendar, Loader2, AlertCircle, Download, Receipt, ChevronDown, ChevronUp } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface Payment {
  id: number;
  description: string;
  amount: number;
  date: string;
  status: string;
  type: string;
  tutorName: string;
  subject: string;
}

const MONTHS_AR = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];

function formatDate(iso: string) {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS_AR[d.getMonth()]} ${d.getFullYear()}`;
}

function groupByMonth(payments: Payment[]) {
  const groups: Record<string, Payment[]> = {};
  for (const p of payments) {
    const d = new Date(p.date);
    const key = `${MONTHS_AR[d.getMonth()]} ${d.getFullYear()}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(p);
  }
  return groups;
}

export default function PaymentsPage() {
  const { token } = useAuth();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedMonths, setExpandedMonths] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!token) return;
    fetch("/api/auth/student/my-payments", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(data => {
        const list = Array.isArray(data) ? data : [];
        setPayments(list);
        if (list.length > 0) {
          const d = new Date(list[0].date);
          setExpandedMonths(new Set([`${MONTHS_AR[d.getMonth()]} ${d.getFullYear()}`]));
        }
        setLoading(false);
      })
      .catch(() => { setError("فشل جلب سجل المدفوعات"); setLoading(false); });
  }, [token]);

  const total = payments.reduce((s, p) => s + p.amount, 0);
  const thisMonth = payments.filter(p => {
    const d = new Date(p.date);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).reduce((s, p) => s + p.amount, 0);

  const groups = groupByMonth(payments);

  const toggleMonth = (month: string) => {
    setExpandedMonths(prev => {
      const next = new Set(prev);
      if (next.has(month)) next.delete(month);
      else next.add(month);
      return next;
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-[#19A7CE]" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto" dir="rtl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0B2447] to-[#19A7CE] flex items-center justify-center shadow">
          <CreditCard className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-black text-[#0B2447]">سجل المدفوعات</h1>
          <p className="text-sm text-gray-500">جميع عمليات الدفع والفواتير</p>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* Summary cards */}
      {payments.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-gradient-to-br from-[#0B2447] to-[#19A7CE] text-white rounded-2xl p-4 shadow-lg">
            <DollarSign className="w-5 h-5 mb-2 opacity-70" />
            <div className="text-xl font-black">{total.toLocaleString()}</div>
            <div className="text-xs opacity-70">إجمالي المدفوعات</div>
            <div className="text-[10px] opacity-50">ر.س</div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
            <TrendingUp className="w-5 h-5 text-[#19A7CE] mb-2" />
            <div className="text-xl font-black text-[#0B2447]">{thisMonth.toLocaleString()}</div>
            <div className="text-xs text-gray-400">هذا الشهر</div>
            <div className="text-[10px] text-gray-300">ر.س</div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
            <Receipt className="w-5 h-5 text-[#19A7CE] mb-2" />
            <div className="text-xl font-black text-[#0B2447]">{payments.length}</div>
            <div className="text-xs text-gray-400">عدد العمليات</div>
            <div className="text-[10px] text-gray-300">جلسة</div>
          </div>
        </div>
      )}

      {/* Empty state */}
      {payments.length === 0 && (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <CreditCard className="w-8 h-8 text-gray-300" />
          </div>
          <h3 className="text-lg font-bold text-gray-700 mb-2">لا توجد مدفوعات بعد</h3>
          <p className="text-sm text-gray-400">ستظهر هنا جميع عمليات الدفع بعد إتمام جلساتك</p>
        </div>
      )}

      {/* Payment groups by month */}
      <div className="space-y-3">
        {Object.entries(groups).map(([month, items]) => {
          const monthTotal = items.reduce((s, p) => s + p.amount, 0);
          const isExpanded = expandedMonths.has(month);
          return (
            <div key={month} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              {/* Month header */}
              <button
                onClick={() => toggleMonth(month)}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-[#19A7CE]" />
                  <span className="font-bold text-[#0B2447] text-sm">{month}</span>
                  <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{items.length} عملية</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-black text-[#0B2447]">{monthTotal.toLocaleString()} ر.س</span>
                  {isExpanded
                    ? <ChevronUp className="w-4 h-4 text-gray-400" />
                    : <ChevronDown className="w-4 h-4 text-gray-400" />
                  }
                </div>
              </button>

              {/* Payment rows */}
              {isExpanded && (
                <div className="border-t border-gray-50">
                  {items.map((p, i) => (
                    <div
                      key={p.id}
                      className={`flex items-center gap-4 px-4 py-3 hover:bg-gray-50 transition-colors ${i < items.length - 1 ? "border-b border-gray-50" : ""}`}
                    >
                      {/* Icon */}
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#19A7CE]/10 to-[#0B2447]/10 flex items-center justify-center flex-shrink-0">
                        <Receipt className="w-4 h-4 text-[#0B2447]" />
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-gray-800 truncate">{p.description}</div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] text-gray-400">{formatDate(p.date)}</span>
                          <span className="w-1 h-1 bg-gray-300 rounded-full" />
                          <span className="text-[10px] text-green-600 bg-green-50 px-1.5 py-0.5 rounded-full font-medium">{p.status}</span>
                        </div>
                      </div>

                      {/* Amount */}
                      <div className="text-right flex-shrink-0">
                        <div className="text-sm font-black text-[#0B2447]">{p.amount.toLocaleString()}</div>
                        <div className="text-[10px] text-gray-400">ر.س</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Note */}
      {payments.length > 0 && (
        <div className="flex items-start gap-2 p-4 bg-blue-50 border border-blue-100 rounded-xl">
          <Download className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-blue-700">لطلب فاتورة رسمية أو لاستفسار عن أي عملية دفع، يرجى التواصل مع الدعم الفني.</p>
        </div>
      )}
    </div>
  );
}
