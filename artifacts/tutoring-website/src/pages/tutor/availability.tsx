import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Clock, Plus, Trash2 } from "lucide-react";
import { tutorFetch } from "@/lib/tutorApi";
import { useToast } from "@/hooks/use-toast";

const DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

interface AvailabilitySlot {
  id: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export default function TutorAvailability() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [newSlot, setNewSlot] = useState({ dayOfWeek: 0, startTime: "08:00", endTime: "10:00" });
  const [adding, setAdding] = useState(false);

  const { data: slots = [], isLoading } = useQuery<AvailabilitySlot[]>({
    queryKey: ["tutor-availability"],
    queryFn: () => tutorFetch("/tutor/portal/availability"),
  });

  const addMut = useMutation({
    mutationFn: () => tutorFetch("/tutor/portal/availability", { method: "POST", body: JSON.stringify(newSlot) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["tutor-availability"] }); setAdding(false); toast({ title: "تم إضافة الوقت ✓" }); },
    onError: (e: any) => toast({ title: "خطأ", description: e.message, variant: "destructive" }),
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => tutorFetch(`/tutor/portal/availability/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["tutor-availability"] }); toast({ title: "تم حذف الوقت" }); },
    onError: (e: any) => toast({ title: "خطأ", description: e.message, variant: "destructive" }),
  });

  const grouped = DAYS.map((day, idx) => ({
    day,
    idx,
    slots: slots.filter(s => s.dayOfWeek === idx),
  }));

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-black text-white mb-1">جدولي الأسبوعي</h1>
          <p className="text-slate-400">حدد أوقات توفرك لاستقبال الحجوزات</p>
        </div>
        <button
          onClick={() => setAdding(!adding)}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 transition-all text-sm shadow-lg shadow-primary/30"
          data-testid="add-availability-btn"
        >
          <Plus className="w-4 h-4" />
          إضافة وقت
        </button>
      </div>

      {adding && (
        <div className="bg-slate-800/50 border border-primary/30 rounded-2xl p-5 mb-6">
          <h3 className="text-white font-bold mb-4">إضافة وقت متاح جديد</h3>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div>
              <label className="text-slate-400 text-xs font-semibold mb-1.5 block">اليوم</label>
              <select
                value={newSlot.dayOfWeek}
                onChange={e => setNewSlot(s => ({ ...s, dayOfWeek: Number(e.target.value) }))}
                className="w-full bg-slate-700 border border-slate-600 text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary/60"
              >
                {DAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="text-slate-400 text-xs font-semibold mb-1.5 block">من</label>
              <input
                type="time"
                value={newSlot.startTime}
                onChange={e => setNewSlot(s => ({ ...s, startTime: e.target.value }))}
                className="w-full bg-slate-700 border border-slate-600 text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary/60"
              />
            </div>
            <div>
              <label className="text-slate-400 text-xs font-semibold mb-1.5 block">إلى</label>
              <input
                type="time"
                value={newSlot.endTime}
                onChange={e => setNewSlot(s => ({ ...s, endTime: e.target.value }))}
                className="w-full bg-slate-700 border border-slate-600 text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-primary/60"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => addMut.mutate()}
              disabled={addMut.isPending}
              className="px-5 py-2.5 bg-primary text-white font-bold rounded-xl text-sm hover:bg-primary/90 transition-all disabled:opacity-60"
              data-testid="save-availability-btn"
            >
              {addMut.isPending ? "جاري الحفظ..." : "حفظ"}
            </button>
            <button onClick={() => setAdding(false)} className="px-5 py-2.5 bg-slate-700 text-slate-300 font-medium rounded-xl text-sm hover:bg-slate-600 transition-all">
              إلغاء
            </button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-20 bg-slate-800/50 rounded-2xl animate-pulse" />)}
        </div>
      ) : (
        <div className="space-y-3">
          {grouped.map(({ day, idx, slots: daySlots }) => (
            <div key={idx} className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-2 h-2 rounded-full ${daySlots.length > 0 ? "bg-emerald-400" : "bg-slate-600"}`} />
                <span className="text-white font-semibold text-sm">{day}</span>
                {daySlots.length === 0 && <span className="text-slate-500 text-xs">غير متاح</span>}
              </div>
              {daySlots.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {daySlots.map(slot => (
                    <div key={slot.id} className="flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-xl px-3 py-1.5" data-testid={`slot-${slot.id}`}>
                      <Clock className="w-3.5 h-3.5 text-primary" />
                      <span className="text-primary text-sm font-medium">{slot.startTime} — {slot.endTime}</span>
                      <button
                        onClick={() => deleteMut.mutate(slot.id)}
                        className="text-slate-400 hover:text-red-400 transition-colors"
                        data-testid={`delete-slot-${slot.id}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
