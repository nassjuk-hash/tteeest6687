import { Link, useLocation } from "wouter";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { 
  LayoutDashboard, 
  Users, 
  GraduationCap, 
  CalendarDays, 
  Package, 
  Wallet, 
  BarChart3, 
  Star, 
  MessageSquare, 
  Bell,
  ChevronDown,
  ArrowDownToLine,
  Settings,
  Calendar,
  List,
  ClipboardList,
  FlaskConical,
  BookOpen,
  UserCog,
  Shield,
  School,
  Construction,
  Users2,
  Ticket,
  LogOut,
  Video,
  Tag,
  UserCheck,
  Layers,
  Building2,
  Wifi,
  Scale,
  FileText,
  Receipt,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSettings } from "@/contexts/SettingsContext";
import { useBadges } from "@/hooks/useBadges";

function Badge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="mr-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white leading-none">
      {count > 99 ? "99+" : count}
    </span>
  );
}

const navigation = [
  { name: "الرئيسية",               href: "/",              icon: LayoutDashboard, badge: null as string | null },
  { name: "الخبراء الطبيون",         href: "/tutors",         icon: GraduationCap,   badge: null },
  { name: "طلبات الانضمام",          href: "/applications",   icon: ClipboardList,   badge: "applications" },
  { name: "الأعضاء",                 href: "/students",       icon: Users,           badge: null },
  { name: "الجلسات الاستشارية",      href: "/trial-bookings", icon: FlaskConical,    badge: null },
  { name: "البرامج الأكاديمية",      href: "/curricula",      icon: BookOpen,        badge: null },
  { name: "خطط العضوية",             href: "/packages",       icon: Package,         badge: null },
  { name: "التقارير",                href: "/reports",        icon: BarChart3,       badge: null },
  { name: "تحليلات المطالبات",       href: "/reports/claims", icon: Scale,           badge: null },
  { name: "التقرير السنوي",          href: "/reports/annual", icon: FileText,        badge: null },
  { name: "التقييمات",               href: "/reviews",        icon: Star,            badge: null },
  { name: "الرسائل",                 href: "/messages",       icon: MessageSquare,   badge: "messages" },
  { name: "الإشعارات",               href: "/notifications",  icon: Bell,            badge: "notifications" },
  { name: "تذاكر الدعم",            href: "/support",        icon: Ticket,          badge: "support" },
  { name: "شركات التأمين",           href: "/insurance",      icon: Building2,       badge: null },
  { name: "مكتبة الأبحاث",           href: "/library",        icon: BookOpen,        badge: null },
  { name: "إعدادات Zoom",            href: "/zoom-settings",  icon: Wifi,            badge: null },
];

const bookingsSubNav = [
  { name: "تقويم المواعيد",   href: "/bookings/calendar", icon: Calendar },
  { name: "قائمة المواعيد",   href: "/bookings",          icon: List },
];

const financeSubNav = [
  { name: "نظرة عامة",  href: "/finance",             icon: Wallet },
  { name: "طلبات السحب", href: "/finance/withdrawals", icon: ArrowDownToLine },
];

const membersSubNav = [
  { name: "الأعضاء",          href: "/members",              icon: Users },
  { name: "عضويات الأعضاء",   href: "/members/memberships",  icon: Package },
  { name: "مدفوعات العضويات", href: "/members/payments",     icon: Receipt },
  { name: "تخصيص الأدوار",    href: "/roles",                icon: Shield },
];

const educationalSubNav = [
  { name: "البرامج والمناهج",  href: "/educational-system", icon: Layers },
  { name: "تصنيفات الكورسات", href: "/courses/categories",  icon: Tag },
  { name: "الكورسات",          href: "/courses",             icon: Video },
  { name: "التسجيلات",         href: "/courses/enrollments", icon: UserCheck },
];

const crmSubNav = [
  { name: "إدارة علاقات العملاء", href: "/crm", icon: Construction },
];

function NavItem({ href, icon: Icon, name, isActive, onClick, badgeCount }: {
  href: string; icon: React.ElementType; name: string; isActive: boolean;
  onClick?: () => void; badgeCount?: number;
}) {
  return (
    <Link href={href} onClick={onClick}>
      <span
        className={cn(
          "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 cursor-pointer group relative",
          isActive
            ? "bg-white/15 text-white font-semibold shadow-sm"
            : "text-white/65 hover:bg-white/8 hover:text-white/90"
        )}
        data-testid={`nav-${href}`}
      >
        {isActive && (
          <span className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-white rounded-l-full" />
        )}
        <span className={cn(
          "flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-200 shrink-0 relative",
          isActive ? "bg-white/20" : "bg-transparent group-hover:bg-white/10"
        )}>
          <Icon className={cn("w-4 h-4", isActive ? "text-white" : "text-white/55 group-hover:text-white/85")} />
          {(badgeCount ?? 0) > 0 && (
            <span className="absolute -top-1 -left-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white leading-none px-0.5">
              {(badgeCount ?? 0) > 99 ? "99+" : badgeCount}
            </span>
          )}
        </span>
        <span className="text-sm flex-1">{name}</span>
        <Badge count={badgeCount ?? 0} />
      </span>
    </Link>
  );
}

function SubNavItem({ href, icon: Icon, name, isActive, onClick }: { href: string; icon: React.ElementType; name: string; isActive: boolean; onClick?: () => void }) {
  return (
    <Link href={href} onClick={onClick}>
      <span
        className={cn(
          "flex items-center gap-2.5 px-3 py-2 rounded-xl transition-all duration-200 cursor-pointer group text-sm",
          isActive
            ? "bg-white/15 text-white font-semibold"
            : "text-white/55 hover:bg-white/8 hover:text-white/85"
        )}
        data-testid={`nav-${href}`}
      >
        <Icon className={cn("w-3.5 h-3.5 shrink-0", isActive ? "text-white" : "text-white/45 group-hover:text-white/75")} />
        {name}
      </span>
    </Link>
  );
}

interface CollapseGroupProps {
  icon: React.ElementType;
  label: string;
  isActive: boolean;
  isOpen: boolean;
  onToggle: () => void;
  testId: string;
  children: React.ReactNode;
  badgeCount?: number;
}

function CollapseGroup({ icon: Icon, label, isActive, isOpen, onToggle, testId, children, badgeCount }: CollapseGroupProps) {
  return (
    <div>
      <button
        onClick={onToggle}
        className={cn(
          "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 cursor-pointer group relative",
          isActive
            ? "bg-white/15 text-white font-semibold shadow-sm"
            : "text-white/65 hover:bg-white/8 hover:text-white/90"
        )}
        data-testid={testId}
      >
        {isActive && (
          <span className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-white rounded-l-full" />
        )}
        <span className={cn(
          "flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-200 shrink-0 relative",
          isActive ? "bg-white/20" : "bg-transparent group-hover:bg-white/10"
        )}>
          <Icon className={cn("w-4 h-4", isActive ? "text-white" : "text-white/55 group-hover:text-white/85")} />
          {(badgeCount ?? 0) > 0 && (
            <span className="absolute -top-1 -left-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white leading-none px-0.5">
              {(badgeCount ?? 0) > 99 ? "99+" : badgeCount}
            </span>
          )}
        </span>
        <span className="flex-1 text-right text-sm">{label}</span>
        <Badge count={badgeCount ?? 0} />
        <ChevronDown
          className={cn(
            "w-3.5 h-3.5 transition-transform duration-300 shrink-0",
            isOpen ? "rotate-180" : "rotate-0",
            isActive ? "text-white/80" : "text-white/40"
          )}
        />
      </button>

      <div
        className={cn(
          "grid transition-all duration-300 ease-in-out",
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        )}
      >
        <div className="overflow-hidden">
          <div className="mt-1.5 mr-4 space-y-0.5 pr-1 border-r border-white/10">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Sidebar({ onClose }: { onClose?: () => void }) {
  const [location, navigate] = useLocation();
  const { settings } = useSettings();
  const { logout, admin } = useAuth();
  const badges = useBadges(30000);

  const isFinanceActive = location === "/finance" || location.startsWith("/finance/");
  const isSettingsActive = location === "/settings";
  const isBookingsActive = location === "/bookings" || location.startsWith("/bookings");
  const isMembersActive = location.startsWith("/members") || location === "/roles";
  const isEducationalActive = location.startsWith("/educational-system") || location.startsWith("/courses");
  const isCrmActive = location.startsWith("/crm");
  const [financeOpen, setFinanceOpen] = useState(isFinanceActive);
  const [bookingsOpen, setBookingsOpen] = useState(isBookingsActive);
  const [membersOpen, setMembersOpen] = useState(isMembersActive);
  const [educationalOpen, setEducationalOpen] = useState(isEducationalActive);
  const [crmOpen, setCrmOpen] = useState(isCrmActive);

  const handleNav = () => onClose?.();

  const getBadgeCount = (key: string | null): number => {
    if (!key) return 0;
    return (badges as any)[key] ?? 0;
  };

  return (
    <div className="w-64 bg-sidebar text-sidebar-foreground border-l border-white/8 flex flex-col h-full z-10 shrink-0">
      {/* Logo */}
      <div className="h-20 flex items-center justify-center border-b border-white/8 px-4">
        <Link href="/">
          <div className="flex items-center gap-2.5 cursor-pointer group px-3 py-2">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-white/20 group-hover:bg-white/25 transition-colors flex-shrink-0">
              <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-white font-black text-base tracking-tight">WACML</span>
              <span className="text-white/50 text-[9px] font-medium">لوحة الإدارة</span>
            </div>
          </div>
        </Link>
      </div>

      {/* Nav items */}
      <div className="flex-1 overflow-y-auto py-4 px-2.5 space-y-0.5">
        {navigation.map((item) => {
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          return (
            <NavItem
              key={item.name}
              href={item.href}
              icon={item.icon}
              name={item.name}
              isActive={isActive}
              onClick={handleNav}
              badgeCount={getBadgeCount(item.badge)}
            />
          );
        })}

        <CollapseGroup
          icon={CalendarDays}
          label="المواعيد الطبية"
          isActive={isBookingsActive}
          isOpen={bookingsOpen}
          onToggle={() => setBookingsOpen((p) => !p)}
          testId="nav-/bookings-toggle"
          badgeCount={badges.bookings}
        >
          {bookingsSubNav.map((item) => (
            <SubNavItem key={item.name} href={item.href} icon={item.icon} name={item.name} isActive={location === item.href} onClick={handleNav} />
          ))}
        </CollapseGroup>

        <CollapseGroup
          icon={Wallet}
          label="النظام المالي"
          isActive={isFinanceActive}
          isOpen={financeOpen}
          onToggle={() => setFinanceOpen((p) => !p)}
          testId="nav-/finance-toggle"
          badgeCount={badges.wamid}
        >
          {financeSubNav.map((item) => (
            <SubNavItem key={item.name} href={item.href} icon={item.icon} name={item.name} isActive={location === item.href} onClick={handleNav} />
          ))}
        </CollapseGroup>

        <CollapseGroup
          icon={UserCog}
          label="إدارة الأعضاء"
          isActive={isMembersActive}
          isOpen={membersOpen}
          onToggle={() => setMembersOpen((p) => !p)}
          testId="nav-/members-toggle"
        >
          {membersSubNav.map((item) => (
            <SubNavItem key={item.name} href={item.href} icon={item.icon} name={item.name} isActive={location === item.href} onClick={handleNav} />
          ))}
        </CollapseGroup>

        <CollapseGroup
          icon={School}
          label="الأكاديمية الطبية"
          isActive={isEducationalActive}
          isOpen={educationalOpen}
          onToggle={() => setEducationalOpen((p) => !p)}
          testId="nav-/educational-system-toggle"
        >
          {educationalSubNav.map((item) => (
            <SubNavItem key={item.name} href={item.href} icon={item.icon} name={item.name} isActive={location === item.href} onClick={handleNav} />
          ))}
        </CollapseGroup>

        <CollapseGroup
          icon={Users2}
          label="علاقات العملاء"
          isActive={isCrmActive}
          isOpen={crmOpen}
          onToggle={() => setCrmOpen((p) => !p)}
          testId="nav-/crm-toggle"
        >
          {crmSubNav.map((item) => (
            <SubNavItem key={item.name} href={item.href} icon={item.icon} name={item.name} isActive={location === item.href} onClick={handleNav} />
          ))}
        </CollapseGroup>
      </div>

      {/* Footer */}
      <div className="py-3 px-2.5 border-t border-white/8 space-y-1">
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/5 mb-1">
          {settings.adminAvatar ? (
            <img
              src={settings.adminAvatar}
              alt="الإدارة"
              className="w-8 h-8 rounded-xl object-cover shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Settings className="w-4 h-4 text-white/70" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-white/85 truncate">{settings.platformName}</p>
            <p className="text-[10px] text-white/45 mt-0.5">إدارة المنصة</p>
          </div>
        </div>
        <Link href="/settings">
          <span
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 cursor-pointer group",
              isSettingsActive
                ? "bg-white/15 text-white font-semibold"
                : "text-white/65 hover:bg-white/8 hover:text-white/90"
            )}
            data-testid="nav-/settings"
          >
            <span className={cn(
              "flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-200 shrink-0",
              isSettingsActive ? "bg-white/20" : "bg-transparent group-hover:bg-white/10"
            )}>
              <Settings className={cn("w-4 h-4", isSettingsActive ? "text-white" : "text-white/55 group-hover:text-white/85")} />
            </span>
            <span className="text-sm">الإعدادات</span>
          </span>
        </Link>

        <button
          onClick={() => { logout(); navigate("/login"); }}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-white/60 hover:bg-red-600/15 hover:text-red-400 transition-all duration-200 group"
          data-testid="logout-btn"
        >
          <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-transparent group-hover:bg-red-600/20 transition-all duration-200 shrink-0">
            <LogOut className="w-4 h-4" />
          </span>
          <span className="text-sm">تسجيل الخروج</span>
        </button>
      </div>
    </div>
  );
}
