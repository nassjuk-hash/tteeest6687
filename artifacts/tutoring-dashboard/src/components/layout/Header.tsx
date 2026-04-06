import { Bell, Search, ExternalLink, Menu, Calendar, UserPlus, CreditCard, XCircle, Star, ArrowUpRight, CheckCircle2, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useListNotifications, useMarkNotificationRead, useMarkAllNotificationsRead, getListNotificationsQueryKey } from "@workspace/api-client-react";
import { useSettings } from "@/contexts/SettingsContext";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface HeaderProps {
  onToggleSidebar?: () => void;
}

function getNotifIcon(type: string) {
  const cls = "w-4 h-4";
  switch (type) {
    case "new_booking":   return <Calendar   className={cn(cls, "text-blue-500")}   />;
    case "new_tutor":     return <UserPlus   className={cn(cls, "text-green-500")}  />;
    case "payment":       return <CreditCard className={cn(cls, "text-emerald-500")}/>;
    case "cancellation":  return <XCircle    className={cn(cls, "text-red-500")}    />;
    case "review":        return <Star       className={cn(cls, "text-yellow-500")} />;
    case "withdrawal":    return <ArrowUpRight className={cn(cls, "text-purple-500")}/>;
    case "wamid":         return <CreditCard className={cn(cls, "text-amber-500")}  />;
    case "tutor_application": return <UserPlus className={cn(cls, "text-indigo-500")} />;
    default:              return <Bell       className={cn(cls, "text-primary")}     />;
  }
}

function getActionPath(type: string, entityId?: number | null): string {
  switch (type) {
    case "new_booking":
    case "cancellation":   return "/bookings";
    case "new_tutor":
    case "tutor_application": return "/applications";
    case "payment":
    case "withdrawal":
    case "wamid":          return "/finance";
    case "review":         return entityId ? `/tutors` : "/bookings";
    default:               return "/notifications";
  }
}

export function Header({ onToggleSidebar }: HeaderProps) {
  const { data: notificationsData } = useListNotifications({ unreadOnly: true });
  const { data: allNotifications } = useListNotifications();
  const unreadCount = (notificationsData ?? []).length;
  const { settings } = useSettings();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const recentNotifs = (allNotifications ?? []).slice(0, 8);

  const handleNotifClick = (id: number, type: string, entityId?: number | null) => {
    markRead.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() });
      }
    });
    setLocation(getActionPath(type, entityId));
  };

  const handleMarkAllRead = () => {
    markAllRead.mutate(undefined, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() }),
    });
  };

  return (
    <header className="h-16 bg-card border-b border-border flex items-center justify-between px-4 lg:px-6 shrink-0 z-10 gap-3">
      <button
        onClick={onToggleSidebar}
        className="lg:hidden p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0"
        aria-label="فتح القائمة"
      >
        <Menu className="w-5 h-5" />
      </button>

      <div className="flex items-center flex-1 max-w-md">
        <div className="relative w-full">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="بحث في لوحة التحكم..."
            className="w-full pl-3 pr-10 bg-muted/50 border-none focus-visible:ring-1"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <a href="/site/" target="_blank" rel="noopener noreferrer">
          <Button variant="outline" size="sm" className="gap-2 text-xs font-medium hidden sm:flex">
            <ExternalLink className="w-3.5 h-3.5" />
            مشاهدة الموقع
          </Button>
        </a>

        {/* Notification Bell Popover */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative rounded-full">
              <Bell className="w-5 h-5 text-muted-foreground" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-2 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white border-2 border-card">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-[360px] p-0 shadow-xl" sideOffset={8}>
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b bg-muted/30">
              <div>
                <h3 className="font-semibold text-sm">الإشعارات</h3>
                {unreadCount > 0 && (
                  <p className="text-xs text-muted-foreground">{unreadCount} غير مقروءة</p>
                )}
              </div>
              {unreadCount > 0 && (
                <Button variant="ghost" size="sm" className="h-7 text-xs text-primary gap-1"
                  onClick={handleMarkAllRead} disabled={markAllRead.isPending}>
                  <CheckCircle2 className="w-3 h-3" />
                  تحديد الكل
                </Button>
              )}
            </div>

            {/* Notifications list */}
            <div className="max-h-[380px] overflow-y-auto divide-y">
              {recentNotifs.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  <Bell className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  لا توجد إشعارات
                </div>
              ) : (
                recentNotifs.map((notif) => (
                  <button
                    key={notif.id}
                    onClick={() => handleNotifClick(notif.id, notif.type, notif.relatedEntityId)}
                    className={cn(
                      "w-full flex items-start gap-3 px-4 py-3 text-right hover:bg-muted/50 transition-colors",
                      !notif.isRead && "bg-primary/5"
                    )}
                  >
                    <div className={cn(
                      "mt-0.5 p-1.5 rounded-full shrink-0",
                      !notif.isRead ? "bg-white shadow-sm" : "bg-muted"
                    )}>
                      {getNotifIcon(notif.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={cn("text-sm leading-snug", !notif.isRead ? "font-semibold" : "font-medium")}>
                        {notif.title}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{notif.message}</p>
                      <p className="text-[11px] text-muted-foreground/70 mt-1">
                        {format(new Date(notif.createdAt), "yyyy-MM-dd HH:mm")}
                      </p>
                    </div>
                    {!notif.isRead && (
                      <span className="mt-1.5 w-2 h-2 rounded-full bg-primary shrink-0" />
                    )}
                  </button>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="border-t px-4 py-2.5 bg-muted/20">
              <Button variant="ghost" size="sm" className="w-full text-xs text-primary gap-1"
                onClick={() => setLocation("/notifications")}>
                <Eye className="w-3 h-3" />
                عرض كل الإشعارات
              </Button>
            </div>
          </PopoverContent>
        </Popover>

        <div className="flex items-center gap-3 border-r border-border pr-3 mr-1">
          <div className="text-left hidden md:block">
            <p className="text-sm font-medium leading-none">مدير النظام</p>
            <p className="text-xs text-muted-foreground mt-1">{settings.platformName}</p>
          </div>
          <Avatar className="w-9 h-9 border border-border">
            <AvatarImage src={settings.adminAvatar || undefined} alt="الإدارة" />
            <AvatarFallback className="bg-primary/10 text-primary font-bold">م</AvatarFallback>
          </Avatar>
        </div>
      </div>
    </header>
  );
}
