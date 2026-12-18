import { useEffect, useState } from "react";
import { Megaphone, X } from "lucide-react";
import api from "../../services/api";
import { Badge } from "./Badge";

interface Announcement {
  _id: string;
  title: string;
  message: string;
  category: string;
}

export function AnnouncementBanner() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [dismissed, setDismissed] = useState<string[]>([]);

  useEffect(() => {
    api
      .get("/admin/announcements/active")
      .then((res) => setItems(res.data.data ?? []))
      .catch(() => {});
  }, []);

  const visible = items.filter((a) => !dismissed.includes(a._id));
  if (visible.length === 0) return null;

  const current = visible[0];

  return (
    <div className="p-4 rounded-2xl bg-[#FBE6B2] border-[1.5px] border-[#2A1B2D] shadow-[3px_3px_0px_#2A1B2D] flex items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-[#2A1B2D] text-[#FBF6EE] flex items-center justify-center shrink-0">
          <Megaphone className="w-4 h-4" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-[#2A1B2D]">
              {current.title}
            </span>
            <Badge variant="plum" className="capitalize">
              {current.category}
            </Badge>
          </div>
          <p className="text-xs text-[#2A1B2D] mt-0.5 leading-relaxed">
            {current.message}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setDismissed((prev) => [...prev, current._id])}
        aria-label="Dismiss announcement"
        className="p-1 rounded-lg text-[#2A1B2D] hover:bg-[#2A1B2D]/10"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
