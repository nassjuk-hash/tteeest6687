import { Construction } from "lucide-react";

interface Props {
  title?: string;
  description?: string;
}

export function MaintenanceScreen({
  title = "هذا القسم تحت الصيانة",
  description = "هذا القسم غير متاح حالياً بسبب أعمال الصيانة المجدولة. نعمل على تحسينه وسيعود قريباً.",
}: Props) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] py-16 px-4 text-center" dir="rtl">
      <div className="flex items-center justify-center w-20 h-20 rounded-2xl bg-amber-50 border border-amber-200 mb-6">
        <Construction className="w-10 h-10 text-amber-500" />
      </div>
      <h2 className="text-2xl font-bold text-foreground mb-3">{title}</h2>
      <p className="text-muted-foreground text-base max-w-md">{description}</p>
    </div>
  );
}
