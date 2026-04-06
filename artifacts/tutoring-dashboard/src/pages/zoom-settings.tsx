import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import {
  Wifi, CheckCircle2, AlertCircle, ExternalLink, Loader2,
  Calendar, Video, Lock, Info, RefreshCw, Trash2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const BASE = "/api";

interface ZoomMeeting {
  id: string;
  topic: string;
  joinUrl: string;
  password: string;
  scheduledAt: string;
  durationMinutes: number;
  status: string;
}

export default function ZoomSettingsPage() {
  const { toast } = useToast();
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [meetings, setMeetings] = useState<ZoomMeeting[]>([]);
  const [loadingMeetings, setLoadingMeetings] = useState(false);

  const checkStatus = async () => {
    try {
      const r = await fetch(`${BASE}/zoom/status`);
      const d = await r.json();
      setConfigured(d.configured);
      if (d.configured) fetchMeetings();
    } catch {
      setConfigured(false);
    }
  };

  const fetchMeetings = async () => {
    setLoadingMeetings(true);
    try {
      const r = await fetch(`${BASE}/zoom/meetings`);
      const d = await r.json();
      setMeetings(Array.isArray(d) ? d : []);
    } catch {
      setMeetings([]);
    } finally {
      setLoadingMeetings(false);
    }
  };

  const deleteMeeting = async (meetingId: string) => {
    try {
      await fetch(`${BASE}/zoom/meetings/${meetingId}`, { method: "DELETE" });
      setMeetings(meetings.filter(m => m.id !== meetingId));
      toast({ title: "تم", description: "تم حذف الاجتماع" });
    } catch {
      toast({ title: "خطأ", description: "فشل الحذف", variant: "destructive" });
    }
  };

  useEffect(() => { checkStatus(); }, []);

  return (
    <AdminLayout>
      <div className="p-6 max-w-4xl mx-auto space-y-6" dir="rtl">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-black text-[#0B2447] flex items-center gap-2">
            <Wifi className="w-6 h-6 text-[#2D8CFF]" />
            تكامل Zoom
          </h1>
          <p className="text-gray-500 text-sm mt-1">إدارة اجتماعات Zoom للدروس التفاعلية</p>
        </div>

        {/* Status Card */}
        <div className={`rounded-2xl border p-5 ${configured ? "border-green-200 bg-green-50" : "border-amber-200 bg-amber-50"}`}>
          <div className="flex items-start gap-3">
            {configured === null ? (
              <Loader2 className="w-5 h-5 animate-spin text-gray-400 mt-0.5" />
            ) : configured ? (
              <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-amber-500 mt-0.5" />
            )}
            <div className="flex-1">
              <p className={`font-black ${configured ? "text-green-700" : "text-amber-700"}`}>
                {configured === null ? "جاري التحقق..." : configured ? "✅ Zoom مفعّل ومتصل" : "⚠️ Zoom غير مكوّن"}
              </p>
              {!configured && configured !== null && (
                <p className="text-amber-600 text-sm mt-1">
                  لتفعيل Zoom، تحتاج إلى بيانات Server-to-Server OAuth من Zoom Marketplace.
                </p>
              )}
            </div>
            <button
              onClick={checkStatus}
              className="flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-gray-700 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" /> تحديث
            </button>
          </div>
        </div>

        {/* Setup Instructions */}
        {!configured && (
          <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
            <h2 className="font-black text-[#0B2447] flex items-center gap-2">
              <Info className="w-4 h-4 text-[#19A7CE]" /> خطوات الإعداد
            </h2>
            <ol className="space-y-3 text-sm text-gray-600">
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#0B2447] text-white text-xs flex items-center justify-center font-bold">1</span>
                <div>
                  <p className="font-semibold text-gray-800">انتقل إلى Zoom App Marketplace</p>
                  <a href="https://marketplace.zoom.us/develop/create" target="_blank" rel="noopener noreferrer"
                    className="text-[#2D8CFF] flex items-center gap-1 mt-0.5 hover:underline">
                    <ExternalLink className="w-3 h-3" /> marketplace.zoom.us
                  </a>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#0B2447] text-white text-xs flex items-center justify-center font-bold">2</span>
                <div>
                  <p className="font-semibold text-gray-800">أنشئ تطبيق "Server-to-Server OAuth"</p>
                  <p className="text-gray-500 text-xs mt-0.5">اختر هذا النوع تحديداً لأنه لا يتطلب تدخل المستخدم</p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#0B2447] text-white text-xs flex items-center justify-center font-bold">3</span>
                <div>
                  <p className="font-semibold text-gray-800">أضف الصلاحيات المطلوبة</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {["meeting:write", "meeting:read", "user:read"].map(s => (
                      <code key={s} className="text-xs bg-gray-100 px-1.5 py-0.5 rounded font-mono">{s}</code>
                    ))}
                  </div>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#0B2447] text-white text-xs flex items-center justify-center font-bold">4</span>
                <div>
                  <p className="font-semibold text-gray-800">انسخ البيانات وأضفها كـ Secrets في Replit</p>
                  <div className="mt-2 space-y-1.5">
                    {[
                      { key: "ZOOM_ACCOUNT_ID", label: "Account ID" },
                      { key: "ZOOM_CLIENT_ID", label: "Client ID" },
                      { key: "ZOOM_CLIENT_SECRET", label: "Client Secret" },
                    ].map(({ key, label }) => (
                      <div key={key} className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-1.5">
                        <code className="text-xs font-mono text-[#0B2447] font-bold flex-1">{key}</code>
                        <span className="text-xs text-gray-500">← {label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </li>
            </ol>
          </div>
        )}

        {/* Meetings List */}
        {configured && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between p-4 border-b border-gray-100">
              <h2 className="font-black text-[#0B2447] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#2D8CFF]" /> الاجتماعات المجدولة
              </h2>
              <button
                onClick={fetchMeetings}
                disabled={loadingMeetings}
                className="flex items-center gap-1.5 text-xs font-bold text-[#19A7CE] hover:text-[#0B2447] transition"
              >
                {loadingMeetings ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                تحديث
              </button>
            </div>

            {loadingMeetings ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-[#19A7CE]" />
              </div>
            ) : meetings.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <Video className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p>لا توجد اجتماعات مجدولة</p>
                <p className="text-xs mt-1">يتم إنشاء الاجتماعات تلقائياً عند إضافة دروس Zoom في الكورسات</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {meetings.map(meeting => (
                  <div key={meeting.id} className="p-4 flex items-center gap-4 hover:bg-gray-50/50 transition">
                    <div className="w-10 h-10 bg-[#2D8CFF]/10 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Video className="w-5 h-5 text-[#2D8CFF]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-gray-900 truncate">{meeting.topic}</p>
                      <div className="flex items-center gap-3 text-xs text-gray-500 mt-0.5">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(meeting.scheduledAt).toLocaleString("ar-SA")}
                        </span>
                        <span className="flex items-center gap-1">
                          <Wifi className="w-3 h-3" /> {meeting.durationMinutes} دقيقة
                        </span>
                        {meeting.password && (
                          <span className="flex items-center gap-1">
                            <Lock className="w-3 h-3" /> {meeting.password}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        meeting.status === "started" ? "bg-green-100 text-green-700" :
                        meeting.status === "waiting" ? "bg-blue-100 text-blue-700" :
                        "bg-gray-100 text-gray-600"
                      }`}>
                        {meeting.status === "started" ? "جارٍ الآن" :
                         meeting.status === "waiting" ? "قادم" : meeting.status}
                      </span>
                      {meeting.joinUrl && (
                        <a
                          href={meeting.joinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-xs text-[#2D8CFF] hover:underline font-bold"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> انضم
                        </a>
                      )}
                      <button
                        onClick={() => deleteMeeting(meeting.id)}
                        className="text-gray-300 hover:text-red-400 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
