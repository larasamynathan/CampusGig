import { useEffect, useState } from "react";
import { Save, Megaphone, History } from "lucide-react";
import api from "../../services/api";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Alert } from "../../components/ui/Alert";
import { formatDate } from "../../lib/utils";

interface AnnouncementRow {
  _id: string;
  title: string;
  message: string;
  category: string;
  targetAudience: string;
  isActive: boolean;
  createdAt: string;
}

export default function AdminSettings() {
  const [commissionPercent, setCommissionPercent] = useState("10");
  const [maxImageUploadMb, setMaxImageUploadMb] = useState("5");
  const [gigCategories, setGigCategories] = useState("");
  const [allowedFileTypes, setAllowedFileTypes] = useState("");
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceAnnouncement, setMaintenanceAnnouncement] = useState("");
  const [registrationEnabled, setRegistrationEnabled] = useState(true);
  const [history, setHistory] = useState<
    { changedAt: string; changedBy?: { name: string } }[]
  >([]);

  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);
  const [annTitle, setAnnTitle] = useState("");
  const [annMessage, setAnnMessage] = useState("");
  const [annCategory, setAnnCategory] = useState("feature");
  const [annAudience, setAnnAudience] = useState("all");

  const [savingSettings, setSavingSettings] = useState(false);
  const [savingAnn, setSavingAnn] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const loadAll = async () => {
    try {
      const [sRes, aRes] = await Promise.all([
        api.get("/admin/settings"),
        api.get("/admin/announcements"),
      ]);
      const s = sRes.data.data;
      if (s) {
        setCommissionPercent(String(s.commissionPercent ?? 10));
        setMaxImageUploadMb(String(s.maxImageUploadMb ?? 5));
        setGigCategories((s.gigCategories || []).join(", "));
        setAllowedFileTypes((s.allowedFileTypes || []).join(", "));
        setMaintenanceMode(Boolean(s.maintenanceMode));
        setMaintenanceAnnouncement(s.maintenanceAnnouncement || "");
        setRegistrationEnabled(s.registrationEnabled !== false);
        setHistory(s.history || []);
      }
      setAnnouncements(aRes.data.data ?? []);
    } catch {
      setErrorMsg("Failed to load platform settings.");
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setSavingSettings(true);
    try {
      await api.put("/admin/settings", {
        commissionPercent: Number(commissionPercent),
        maxImageUploadMb: Number(maxImageUploadMb),
        gigCategories: gigCategories
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        allowedFileTypes: allowedFileTypes
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        maintenanceMode,
        maintenanceAnnouncement,
        registrationEnabled,
      });
      setSuccessMsg("Platform settings saved and logged to audit trail.");
      await loadAll();
    } catch (err: unknown) {
      setErrorMsg(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to save settings."
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setSavingAnn(true);
    try {
      await api.post("/admin/announcements", {
        title: annTitle,
        message: annMessage,
        category: annCategory,
        targetAudience: annAudience,
        isActive: true,
        notifyUsers: true,
      });
      setAnnTitle("");
      setAnnMessage("");
      setSuccessMsg("Announcement published and notifications sent.");
      await loadAll();
    } catch (err: unknown) {
      setErrorMsg(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Could not publish announcement."
      );
    } finally {
      setSavingAnn(false);
    }
  };

  const toggleAnnouncement = async (a: AnnouncementRow) => {
    try {
      await api.patch(`/admin/announcements/${a._id}`, {
        isActive: !a.isActive,
      });
      await loadAll();
    } catch {
      setErrorMsg("Could not update announcement.");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-black text-[#2A1B2D]">
          Platform Settings & Announcements
        </h1>
        <p className="text-sm text-[#6E5A72]">
          Configure commission rates, upload limits, maintenance notices, and user announcements.
        </p>
      </div>

      {errorMsg && <Alert type="error" message={errorMsg} onClose={() => setErrorMsg("")} />}
      {successMsg && <Alert type="success" message={successMsg} onClose={() => setSuccessMsg("")} />}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Settings Form */}
        <Card>
          <CardHeader>
            <h2 className="text-sm font-bold text-[#2A1B2D]">
              Platform Configuration
            </h2>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <Input
                  label="Platform Commission (%)"
                  type="number"
                  min={0}
                  max={50}
                  value={commissionPercent}
                  onChange={(e) => setCommissionPercent(e.target.value)}
                />
                <Input
                  label="Max Image Upload (MB)"
                  type="number"
                  min={1}
                  max={25}
                  value={maxImageUploadMb}
                  onChange={(e) => setMaxImageUploadMb(e.target.value)}
                />
              </div>
              <Input
                label="Gig Categories (comma-separated)"
                value={gigCategories}
                onChange={(e) => setGigCategories(e.target.value)}
              />
              <Input
                label="Allowed File MIME Types"
                value={allowedFileTypes}
                onChange={(e) => setAllowedFileTypes(e.target.value)}
              />
              <Input
                label="Maintenance Notice"
                value={maintenanceAnnouncement}
                onChange={(e) => setMaintenanceAnnouncement(e.target.value)}
                placeholder="Optional maintenance banner text..."
              />
              <div className="flex flex-wrap gap-4 text-xs font-semibold text-[#2A1B2D]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={registrationEnabled}
                    onChange={(e) => setRegistrationEnabled(e.target.checked)}
                    className="accent-[#E4572E]"
                  />
                  User Registration Enabled
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={maintenanceMode}
                    onChange={(e) => setMaintenanceMode(e.target.checked)}
                    className="accent-[#E4572E]"
                  />
                  Maintenance Mode Active
                </label>
              </div>
              <Button
                type="submit"
                isLoading={savingSettings}
                leftIcon={<Save className="w-4 h-4" />}
              >
                Save Configuration
              </Button>
            </form>

            {history.length > 0 && (
              <div className="mt-5 pt-4 border-t border-[#D8CBB8] space-y-1.5">
                <p className="text-xs font-bold text-[#2A1B2D] flex items-center gap-1">
                  <History className="w-3.5 h-3.5" /> Recent Changes
                </p>
                {history.slice(-3).reverse().map((h, i) => (
                  <p key={i} className="text-2xs text-[#6E5A72]">
                    Updated by {h.changedBy?.name || "Admin"} on {formatDate(h.changedAt)}
                  </p>
                ))}
              </div>
            )}
          </CardBody>
        </Card>

        {/* Announcements */}
        <Card>
          <CardHeader>
            <h2 className="text-sm font-bold text-[#2A1B2D] flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#E4572E]" />
              Publish Platform Announcement
            </h2>
          </CardHeader>
          <CardBody className="space-y-5">
            <form onSubmit={handleCreateAnnouncement} className="space-y-3">
              <Input
                label="Announcement Title"
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="e.g. New Exam Mode & AI Studio Live"
                required
              />
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="form-group">
                  <label className="label">Category</label>
                  <select
                    className="input"
                    value={annCategory}
                    onChange={(e) => setAnnCategory(e.target.value)}
                  >
                    <option value="feature">Feature</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="security">Security</option>
                    <option value="opportunity">Opportunity</option>
                    <option value="policy">Policy</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="label">Target Audience</label>
                  <select
                    className="input"
                    value={annAudience}
                    onChange={(e) => setAnnAudience(e.target.value)}
                  >
                    <option value="all">All Users</option>
                    <option value="students">Students Only</option>
                    <option value="clients">Clients Only</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="label">Message</label>
                <textarea
                  rows={3}
                  className="input"
                  value={annMessage}
                  onChange={(e) => setAnnMessage(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" isLoading={savingAnn}>
                Publish & Notify Users
              </Button>
            </form>

            <div className="pt-3 border-t border-[#D8CBB8] space-y-2">
              <p className="text-xs font-bold text-[#2A1B2D]">
                Existing Announcements ({announcements.length})
              </p>
              {announcements.map((a) => (
                <div
                  key={a._id}
                  className="p-3 rounded-xl border border-[#D8CBB8] flex items-start justify-between gap-2"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-[#2A1B2D]">{a.title}</span>
                      <Badge variant="lilac">{a.targetAudience}</Badge>
                      <Badge variant={a.isActive ? "marigold" : "sand"}>
                        {a.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#6E5A72] mt-1">{a.message}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toggleAnnouncement(a)}
                  >
                    {a.isActive ? "Deactivate" : "Activate"}
                  </Button>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
