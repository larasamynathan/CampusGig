import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, CheckCheck, ExternalLink } from "lucide-react";
import api from "../services/api";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card, CardBody } from "../components/ui/Card";
import { Spinner } from "../components/ui/Spinner";
import { EmptyState } from "../components/ui/EmptyState";
import { formatRelativeTime } from "../lib/utils";

interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  actionUrl?: string;
  createdAt: string;
}

export default function Notifications() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = () => {
    setLoading(true);
    api
      .get("/notifications")
      .then((res) => {
        setItems(res.data.data.notifications ?? []);
        setUnreadCount(res.data.data.unreadCount ?? 0);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkRead = async (id: string) => {
    await api.patch(`/notifications/${id}/read`);
    setItems((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const handleMarkAllRead = async () => {
    await api.patch("/notifications/read-all");
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#2A1B2D]">Notifications</h1>
          <p className="text-sm text-slate-500">
            {unreadCount} unread notification{unreadCount === 1 ? "" : "s"}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleMarkAllRead}
            leftIcon={<CheckCheck className="w-4 h-4" />}
          >
            Mark All Read
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              icon={Bell}
              title="All caught up!"
              description="You have no notifications yet."
            />
          </CardBody>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <Card
              key={n._id}
              className={!n.isRead ? "border-[#E4572E] bg-[#FCE2D9]/40" : ""}
            >
              <CardBody className="flex items-start justify-between gap-4 p-4">
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2">
                    {!n.isRead && (
                      <span className="w-2 h-2 rounded-full bg-[#E4572E] shrink-0" />
                    )}
                    <h4 className="text-sm font-bold text-[#2A1B2D]">{n.title}</h4>
                    <Badge variant="slate" className="capitalize">
                      {n.type}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {n.message}
                  </p>
                  <p className="text-2xs text-slate-400">
                    {formatRelativeTime(n.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {n.actionUrl && (
                    <Link
                      to={n.actionUrl}
                      onClick={() => !n.isRead && handleMarkRead(n._id)}
                      className="btn btn-outline btn-sm"
                    >
                      Open <ExternalLink className="w-3 h-3" />
                    </Link>
                  )}
                  {!n.isRead && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleMarkRead(n._id)}
                    >
                      Mark read
                    </Button>
                  )}
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
