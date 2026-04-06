import { useLocation } from "wouter";
import { Home, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen flex items-center justify-center bg-background" dir="rtl">
      <div className="text-center max-w-md px-4">
        <div className="text-8xl font-black text-primary/20 mb-4">404</div>
        <div className="bg-primary/10 rounded-full p-4 w-16 h-16 mx-auto mb-4 flex items-center justify-center">
          <GraduationCap className="w-8 h-8 text-primary" />
        </div>
        <h1 className="text-2xl font-bold text-foreground mb-2">الصفحة غير موجودة</h1>
        <p className="text-muted-foreground mb-6">عذراً، الصفحة التي تبحث عنها غير موجودة أو تم نقلها.</p>
        <div className="flex gap-3 justify-center">
          <Button onClick={() => setLocation("/")} className="bg-primary text-white gap-2" data-testid="goto-home">
            <Home className="w-4 h-4" />
            الرئيسية
          </Button>
          <Button variant="outline" onClick={() => setLocation("/tutors")} data-testid="goto-tutors">
            تصفح المدرسين
          </Button>
        </div>
      </div>
    </div>
  );
}
