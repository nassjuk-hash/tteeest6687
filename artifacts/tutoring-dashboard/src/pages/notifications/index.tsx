import { AdminLayout } from "@/components/layout/AdminLayout";
import { useListNotifications, useMarkNotificationRead, useMarkAllNotificationsRead, getListNotificationsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Calendar, UserPlus, CreditCard, XCircle, Star, ArrowUpRight,
  CheckCircle2, Bell, Eye, ExternalLink
} from "lucide-react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";

function getIcon(type: string) {
  const cls = "w-5 h-5";
  switch (type) {
    case "new_booking":       return <Calendar   className={cn(cls, "text-blue-500")}   />;
    case "new_tutor":         return <UserPlus   className={cn(cls, "text-green-500")}  />;
    case "tutor_application": return <UserPlus   className={cn(cls, "text-indigo-500")} />;
    case "payment":           return <CreditCard className={cn(cls, "text-emerald-500")}/>;
    case "wamid":             return <CreditCard className={cn(cls, "text-amber-500")}  />;
    case "cancellation":      return <XCircle    className={cn(cls, "text-red-500")}    />;
    case "review":            return <Star       className={cn(cls, "text-yellow-500")} />;
    case "withdrawal":        return <ArrowUpRight className={cn(cls, "text-purple-500")}/>;
    default:                  return <Bell       className={cn(cls, "text-primary")}     />;
  }
}

function getTypeLabel(type: string): { label: string; cls: string } {
  switch (type) {
    case "new_booking":       return { label: "حجز جديد",       cls: "bg-blue-50 text-blue-700 border-blue-200" };
    case "new_tutor":         return { label: "مدرس جديد",       cls: "bg-green-50 text-green-700 border-green-200" };
    case "tutor_application": return { label: "طلب تقديم",       cls: "bg-indigo-50 text-indigo-700 border-indigo-200" };
    case "payment":           return { label: "دفعة",            cls: "bg-emerald-50 text-emerald-700 border-emerald-200" };
    case "wamid":             return { label: "تحويل ومض",       cls: "bg-amber-50 text-amber-700 border-amber-200" };
    case "cancellation":      return { label: "إلغاء",           cls: "bg-red-50 text-red-700 border-red-200" };
    case "review":            return { label: "تقييم",           cls: "bg-yellow-50 text-yellow-700 border-yellow-200" };
    case "withdrawal":        return { label: "طلب سحب",         cls: "bg-purple-50 text-purple-700 border-purple-200" };
    default:                  return { label: "إشعار",           cls: "bg-gray-50 text-gray-700 border-gray-200" };
  }
}

function getActionPath(type: string): string {
  switch (type) {
    case "new_booking":
    case "cancellation":      return "/bookings";
    case "new_tutor":
    case "tutor_application": return "/applications";
    case "payment":
    case "withdrawal":
    case "wamid":             return "/finance";
    case "review":            return "/bookings";
    default:                  return "/notifications";
  }
}

function getActionLabel(type: string): string {
  switch (type) {
    case "new_booking":
    case "cancellation":      return "عرض الحجوزات";
    case "new_tutor":
    case "tutor_application": return "عرض طلبات التقديم";
    case "payment":
    case "withdrawal":
    case "wamid":             return "عرض النظام المالي";
    case "review":            return "عرض الحجوزات";
    default:                  return "عرض التفاصيل";
  }
}

export default function Notifications() {
  const { data: notificationsData, isLoading } = useListNotifications();
  const queryClient = useQueryClient();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const [, setLocation] = useLocation();

  const unreadCount = (notificationsData ?? []).filter((n) => !n.isRead).length;

  const handleMarkRead = (id: number) => {
    markRead.mutate({ id }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() }),
    });
  };

  const handleMarkAllRead = () => {
    markAllRead.mutate(undefined, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() }),
    });
  };

  const handleViewAction = (id: number, type: string) => {
    if (!notificationsData?.find((n) => n.id === id)?.isRead) {
      markRead.mutate({ id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() }),
      });
    }
    setLocation(getActionPath(type));
  };

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-4xl mx-auto">
        {/* Page header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">الإشعارات</h2>
            <p className="text-muted-foreground">
              أحدث النشاطات في المنصة
              {unreadCount > 0 && (
                <span className="mr-2 inline-flex items-center gap-1 text-primary font-medium">
                  — {unreadCount} غير مقروءة
                </span>
              )}
            </p>
          </div>
          <Button variant="outline" onClick={handleMarkAllRead} disabled={markAllRead.isPending || unreadCount === 0}>
            <CheckCircle2 className="w-4 h-4 ml-2" />
            تحديد الكل كمقروء
          </Button>
        </div>

        {/* List */}
        <div className="space-y-3">
          {isLoading ? (
            [...Array(6)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-4 flex items-start gap-4">
                  <Skeleton className="w-10 h-10 rounded-full shrink-0" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-5 w-1/3" />
                    <Skeleton className="h-4 w-2/3" />
                  </div>
                  <Skeleton className="h-8 w-24 shrink-0" />
                </CardContent>
              </Card>
            ))
          ) : !notificationsData || notificationsData.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground bg-card border rounded-xl">
              <Bell className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p className="font-medium">لا توجد إشعارات</p>
              <p className="text-sm mt-1">ستظهر هنا الإشعارات عند وجود نشاطات جديدة</p>
            </div>
          ) : (
            notificationsData.map((notif) => {
              const typeInfo = getTypeLabel(notif.type);
              return (
                <Card
                  key={notif.id}
                  className={cn(
                    "transition-all duration-200",
                    !notif.isRead
                      ? "bg-primary/5 border-primary/25 shadow-sm"
                      : "hover:border-border/80"
                  )}
                >
                  <CardContent className="p-4 flex items-start gap-4">
                    {/* Icon */}
                    <div className={cn(
                      "p-2.5 rounded-full shrink-0 mt-0.5",
                      !notif.isRead ? "bg-background shadow-sm" : "bg-muted"
                    )}>
                      {getIcon(notif.type)}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h4 className={cn("text-sm", !notif.isRead ? "font-bold" : "font-medium")}>
                          {notif.title}
                        </h4>
                        <Badge variant="outline" className={cn("text-[11px] h-5", typeInfo.cls)}>
                          {typeInfo.label}
                        </Badge>
                        {!notif.isRead && (
                          <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">{notif.message}</p>
                      <p className="text-xs text-muted-foreground/70 mt-1.5">
                        {format(new Date(notif.createdAt), "yyyy-MM-dd HH:mm")}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <Button
                        size="sm"
                        className="h-8 text-xs gap-1.5 bg-primary/10 text-primary hover:bg-primary/20 border-0"
                        variant="outline"
                        onClick={() => handleViewAction(notif.id, notif.type)}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        {getActionLabel(notif.type)}
                      </Button>
                      {!notif.isRead && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs text-muted-foreground hover:text-foreground"
                          onClick={() => handleMarkRead(notif.id)}
                          disabled={markRead.isPending}
                        >
                          <Eye className="w-3 h-3 ml-1" />
                          تحديد كمقروء
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
