import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SubjectsSection } from "@/components/SubjectsSection";

export default function SubjectsPage() {
  return (
    <div className="min-h-screen" dir="rtl">
      <Navbar />
      <SubjectsSection />
      <Footer />
    </div>
  );
}
