import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  User as UserIcon,
  Lock,
  Bell,
  Shield,
  Sun,
  Moon,
  Monitor,
  Trash2,
  LogOut,
  Eye,
  EyeOff,
  Upload,
  CheckCircle2,
  Save,
  ExternalLink,
} from "lucide-react";
import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { useTheme, type ThemePreference } from "../contexts/ThemeContext";
import { useToast } from "../contexts/ToastContext";
import { Card, CardBody, CardHeader } from "../components/ui/Card";
import { Avatar } from "../components/ui/Avatar";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Alert } from "../components/ui/Alert";
import { Modal } from "../components/ui/Modal";
import { Skeleton } from "../components/ui/Skeleton";
import { formatDate } from "../lib/utils";

type SettingsTab =
  | "account"
  | "security"
  | "notifications"
  | "privacy"
  | "appearance"
  | "management";

interface NotificationPrefs {
  messages: boolean;
  applications: boolean;
  contracts: boolean;
  payments: boolean;
  announcements: boolean;
  emailNotifications: boolean;
  inAppNotifications: boolean;
}

interface PrivacySettings {
  publicProfileVisible: boolean;
  portfolioVisible: boolean;
  showCollegeInfo: boolean;
  showSkills: boolean;
  showContactDetails: boolean;
}

function getPasswordStrength(pw: string): {
  label: string;
  score: number;
  color: string;
} {
  if (!pw) return { label: "Enter a password", score: 0, color: "bg-[#D8CBB8]" };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 1) return { label: "Weak", score: 1, color: "bg-[#E4572E]" };
  if (score === 2) return { label: "Fair", score: 2, color: "bg-[#F4B942]" };
  if (score === 3) return { label: "Good", score: 3, color: "bg-[#F4B942]" };
  return { label: "Strong", score: 4, color: "bg-[#20B89A]" };
}

function ToggleRow({
  title,
  description,
  badge,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  badge?: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <label className="flex items-start justify-between gap-4 p-4 rounded-xl border border-[#D8CBB8] cursor-pointer hover:border-[#2A1B2D] transition-colors">
      <div className="space-y-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-[#2A1B2D]">{title}</span>
          {badge && <Badge variant="sand">{badge}</Badge>}
        </div>
        <p className="text-xs text-[#6E5A72] leading-relaxed">{description}</p>
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 mt-1 accent-[#E4572E] shrink-0"
      />
    </label>
  );
}

export default function Settings() {
  const { user, updateUser, logout } = useAuth();
  const { preference, setThemePreference } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<SettingsTab>("account");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Account state
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState("");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar || "");
  const [createdAt, setCreatedAt] = useState("");
  const [isEmailVerified, setIsEmailVerified] = useState(false);

  // Role-specific account fields
  const [collegeName, setCollegeName] = useState("");
  const [department, setDepartment] = useState("");
  const [verificationStatus, setVerificationStatus] = useState("unverified");
  const [companyName, setCompanyName] = useState("");
  const [industry, setIndustry] = useState("");
  const [city, setCity] = useState("");
  const [website, setWebsite] = useState("");

  const [savingAccount, setSavingAccount] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Security state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Notifications
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>({
    messages: true,
    applications: true,
    contracts: true,
    payments: true,
    announcements: true,
    emailNotifications: true,
    inAppNotifications: true,
  });
  const [savingNotifs, setSavingNotifs] = useState(false);

  // Privacy
  const [privacy, setPrivacy] = useState<PrivacySettings>({
    publicProfileVisible: true,
    portfolioVisible: true,
    showCollegeInfo: true,
    showSkills: true,
    showContactDetails: true,
  });
  const [savingPrivacy, setSavingPrivacy] = useState(false);

  // Deletion request
  const [deletionRequest, setDeletionRequest] = useState<{
    requested: boolean;
    requestedAt?: string | null;
    reason?: string;
  }>({ requested: false });
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleteReason, setDeleteReason] = useState("");
  const [submittingDelete, setSubmittingDelete] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get("/settings")
      .then((res) => {
        if (!active) return;
        const d = res.data.data;
        const acc = d.account;
        setName(acc.name || "");
        setEmail(acc.email || "");
        setPhone(acc.phone || "");
        setAvatarUrl(acc.avatar || "");
        setCreatedAt(acc.createdAt || "");
        setIsEmailVerified(Boolean(acc.isEmailVerified));

        if (d.notificationPreferences) setNotifPrefs(d.notificationPreferences);
        if (d.privacySettings) setPrivacy(d.privacySettings);
        if (d.appearancePreference) {
          setThemePreference(d.appearancePreference as ThemePreference);
        }
        if (d.deletionRequest) setDeletionRequest(d.deletionRequest);

        if (d.roleDetails?.studentProfile) {
          setCollegeName(d.roleDetails.studentProfile.collegeName || "");
          setDepartment(d.roleDetails.studentProfile.department || "");
          setVerificationStatus(
            d.roleDetails.studentProfile.verificationStatus || "unverified"
          );
        }
        if (d.roleDetails?.clientProfile) {
          setCompanyName(d.roleDetails.clientProfile.companyName || "");
          setIndustry(d.roleDetails.clientProfile.industry || "");
          setCity(d.roleDetails.clientProfile.contactDetails?.city || "");
          setWebsite(d.roleDetails.clientProfile.contactDetails?.website || "");
        }
      })
      .catch(() => {
        if (active) setErrorMsg("Failed to load account settings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const extractErr = (err: unknown, fallback: string) =>
    (err as { response?: { data?: { message?: string } } })?.response?.data
      ?.message || fallback;

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setSavingAccount(true);
    try {
      const payload =
        user?.role === "student"
          ? { name, phone, collegeName, department }
          : { name, phone, companyName, industry, city, website };

      const { data } = await api.put("/settings/account", payload);
      const updated = data.data.account;
      updateUser({ name: updated.name, phone: updated.phone });
      setSuccessMsg("Account information updated.");
      showToast("Account settings saved!", "success");
    } catch (err) {
      setErrorMsg(extractErr(err, "Could not update account settings."));
    } finally {
      setSavingAccount(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg("");
    setSuccessMsg("");
    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append("avatar", file);
      const { data } = await api.post("/settings/avatar", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setAvatarUrl(data.data.avatar);
      updateUser({ avatar: data.data.avatar });
      setSuccessMsg("Profile picture updated.");
      showToast("Profile photo updated!", "success");
    } catch (err) {
      setErrorMsg(extractErr(err, "Could not upload profile photo."));
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    if (newPassword !== confirmPassword) {
      setErrorMsg("New password and confirmation do not match.");
      return;
    }
    setSavingPassword(true);
    try {
      const { data } = await api.put("/settings/password", {
        currentPassword,
        newPassword,
        confirmPassword,
      });
      if (data.data?.token) {
        localStorage.setItem("cg_token", data.data.token);
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSuccessMsg(data.message);
      showToast("Password updated successfully!", "success");
    } catch (err) {
      setErrorMsg(extractErr(err, "Could not update password."));
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSaveNotifications = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setSavingNotifs(true);
    try {
      const { data } = await api.put("/settings/notifications", notifPrefs);
      setNotifPrefs(data.data.notificationPreferences);
      setSuccessMsg("Notification preferences saved.");
      showToast("Notification preferences saved!", "success");
    } catch (err) {
      setErrorMsg(extractErr(err, "Failed to save notification preferences."));
    } finally {
      setSavingNotifs(false);
    }
  };

  const handleSavePrivacy = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setSavingPrivacy(true);
    try {
      const { data } = await api.put("/settings/privacy", privacy);
      setPrivacy(data.data.privacySettings);
      setSuccessMsg("Privacy settings updated and enforced.");
      showToast("Privacy settings saved!", "success");
    } catch (err) {
      setErrorMsg(extractErr(err, "Failed to save privacy settings."));
    } finally {
      setSavingPrivacy(false);
    }
  };

  const handleAppearanceSelect = async (pref: ThemePreference) => {
    setThemePreference(pref);
    setErrorMsg("");
    try {
      await api.put("/settings/appearance", { appearancePreference: pref });
      showToast(`Theme set to ${pref}`, "success");
    } catch (err) {
      setErrorMsg(extractErr(err, "Could not save theme preference."));
    }
  };

  const handleDeletionRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setSubmittingDelete(true);
    try {
      const { data } = await api.post("/settings/deletion-request", {
        confirmationText: deleteConfirmText,
        reason: deleteReason,
      });
      setDeletionRequest(data.data.deletionRequest);
      setDeleteModalOpen(false);
      setDeleteConfirmText("");
      setDeleteReason("");
      setSuccessMsg(data.message);
    } catch (err) {
      setErrorMsg(extractErr(err, "Could not submit deletion request."));
    } finally {
      setSubmittingDelete(false);
    }
  };

  const strength = getPasswordStrength(newPassword);
  const tabs: { key: SettingsTab; label: string; icon: typeof UserIcon }[] = [
    { key: "account", label: "Account", icon: UserIcon },
    { key: "security", label: "Security", icon: Lock },
    { key: "notifications", label: "Notifications", icon: Bell },
    { key: "privacy", label: "Privacy", icon: Shield },
    { key: "appearance", label: "Appearance", icon: Sun },
    { key: "management", label: "Account Management", icon: LogOut },
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-black text-[#2A1B2D]">Settings</h1>
        <p className="text-sm text-[#6E5A72]">
          Manage your account and application preferences.
        </p>
      </div>

      {errorMsg && (
        <Alert type="error" message={errorMsg} onClose={() => setErrorMsg("")} />
      )}
      {successMsg && (
        <Alert
          type="success"
          message={successMsg}
          onClose={() => setSuccessMsg("")}
        />
      )}

      <div className="flex flex-wrap gap-2">
        {tabs.map(({ key, label, icon: Icon }) => (
          <Button
            key={key}
            size="sm"
            variant={tab === key ? "primary" : "outline"}
            onClick={() => setTab(key)}
            leftIcon={<Icon className="w-3.5 h-3.5" />}
          >
            {label}
          </Button>
        ))}
      </div>

      {/* 1. Account Settings */}
      {tab === "account" && (
        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="h-fit">
            <CardHeader>
              <h2 className="text-sm font-bold text-[#2A1B2D]">
                Profile Overview
              </h2>
            </CardHeader>
            <CardBody className="flex flex-col items-center text-center space-y-4">
              <Avatar name={name} src={avatarUrl} size="xl" />
              <div className="space-y-1">
                <p className="text-base font-bold text-[#2A1B2D]">{name}</p>
                <p className="text-xs text-[#6E5A72]">{email}</p>
                <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                  <Badge variant="plum" className="capitalize">
                    {user?.role}
                  </Badge>
                  {isEmailVerified && (
                    <Badge variant="marigold">Email Verified</Badge>
                  )}
                </div>
              </div>
              <label className="btn btn-outline btn-sm cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploadingAvatar ? "Uploading..." : "Change Photo"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarUpload}
                  className="hidden"
                  disabled={uploadingAvatar}
                />
              </label>
              {createdAt && (
                <p className="text-2xs text-[#6E5A72]">
                  Member since {formatDate(createdAt)}
                </p>
              )}
            </CardBody>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <h2 className="text-sm font-bold text-[#2A1B2D]">
                {user?.role === "student"
                  ? "Student Account Details"
                  : "Client & Organization Details"}
              </h2>
            </CardHeader>
            <CardBody>
              <form onSubmit={handleSaveAccount} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <Input
                    label="Full Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    minLength={2}
                  />
                  <Input
                    label="Email Address"
                    value={email}
                    disabled
                    hint="Account email cannot be changed directly."
                  />
                  <Input
                    label="Phone Number"
                    placeholder="+91 9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                  <Input
                    label="Account Role"
                    value={user?.role === "student" ? "Student" : "Client"}
                    disabled
                  />
                </div>

                {user?.role === "student" ? (
                  <div className="pt-3 border-t border-[#D8CBB8] space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase text-[#6E5A72]">
                        Academic & Verification
                      </span>
                      <Badge
                        variant={
                          verificationStatus === "verified" ? "marigold" : "sand"
                        }
                        className="capitalize"
                      >
                        Status: {verificationStatus}
                      </Badge>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <Input
                        label="College Name"
                        value={collegeName}
                        onChange={(e) => setCollegeName(e.target.value)}
                        placeholder="e.g. IIT Madras"
                      />
                      <Input
                        label="Department"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        placeholder="e.g. Computer Science"
                      />
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs">
                      <Link
                        to="/student/verification"
                        className="text-[#E4572E] font-semibold inline-flex items-center gap-1 hover:underline"
                      >
                        Manage College Verification{" "}
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                      <Link
                        to="/student/availability"
                        className="text-[#E4572E] font-semibold inline-flex items-center gap-1 hover:underline"
                      >
                        Availability & Exam Mode{" "}
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="pt-3 border-t border-[#D8CBB8] space-y-4">
                    <span className="text-xs font-bold uppercase text-[#6E5A72] block">
                      Organization Information
                    </span>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <Input
                        label="Company / Client Name"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="e.g. Acme Studio"
                      />
                      <Input
                        label="Industry"
                        value={industry}
                        onChange={(e) => setIndustry(e.target.value)}
                        placeholder="e.g. EdTech / SaaS"
                      />
                      <Input
                        label="City"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g. Chennai"
                      />
                      <Input
                        label="Website URL"
                        value={website}
                        onChange={(e) => setWebsite(e.target.value)}
                        placeholder="https://example.com"
                      />
                    </div>
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    isLoading={savingAccount}
                    leftIcon={<Save className="w-4 h-4" />}
                  >
                    Save Account Changes
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>
        </div>
      )}

      {/* 2. Security & Password */}
      {tab === "security" && (
        <Card className="max-w-2xl">
          <CardHeader>
            <h2 className="text-sm font-bold text-[#2A1B2D]">
              Change Password & Session Security
            </h2>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="relative">
                <Input
                  label="Current Password"
                  type={showCurrentPw ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  rightIcon={
                    <button
                      type="button"
                      onClick={() => setShowCurrentPw((v) => !v)}
                      aria-label="Toggle current password visibility"
                    >
                      {showCurrentPw ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  }
                />
              </div>

              <div className="space-y-2">
                <Input
                  label="New Password"
                  type={showNewPw ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={8}
                  hint="Minimum 8 characters with uppercase, lowercase, number, and symbol."
                  rightIcon={
                    <button
                      type="button"
                      onClick={() => setShowNewPw((v) => !v)}
                      aria-label="Toggle new password visibility"
                    >
                      {showNewPw ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  }
                />
                {newPassword && (
                  <div className="space-y-1">
                    <div className="h-1.5 w-full rounded-full bg-[#D8CBB8] overflow-hidden">
                      <div
                        className={`h-full transition-all ${strength.color}`}
                        style={{ width: `${(strength.score / 4) * 100}%` }}
                      />
                    </div>
                    <p className="text-2xs font-semibold text-[#6E5A72]">
                      Strength: {strength.label}
                    </p>
                  </div>
                )}
              </div>

              <Input
                label="Confirm New Password"
                type={showNewPw ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={8}
              />

              <Alert
                type="info"
                message="Changing your password increments your security token version and invalidates older sessions on other devices."
              />

              <div className="flex justify-end">
                <Button
                  type="submit"
                  isLoading={savingPassword}
                  leftIcon={<Lock className="w-4 h-4" />}
                >
                  Update Password
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      {/* 3. Notification Preferences */}
      {tab === "notifications" && (
        <Card>
          <CardHeader>
            <h2 className="text-sm font-bold text-[#2A1B2D]">
              Notification Preferences
            </h2>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleSaveNotifications} className="space-y-3">
              <ToggleRow
                title="In-App Notifications"
                description="Show real-time updates inside your CampusGig notification center."
                checked={notifPrefs.inAppNotifications}
                onChange={(v) =>
                  setNotifPrefs((p) => ({ ...p, inAppNotifications: v }))
                }
              />
              <ToggleRow
                title="Email Notifications"
                description="Receive important account, OTP, and project milestone emails."
                checked={notifPrefs.emailNotifications}
                onChange={(v) =>
                  setNotifPrefs((p) => ({ ...p, emailNotifications: v }))
                }
              />
              <ToggleRow
                title="Gig & Application Updates"
                description="Alerts when applications are submitted, shortlisted, accepted, or rejected."
                checked={notifPrefs.applications}
                onChange={(v) =>
                  setNotifPrefs((p) => ({ ...p, applications: v }))
                }
              />
              <ToggleRow
                title="Contract & Deliverable Updates"
                description="Notifications for contract creation, deliverable submissions, revisions, and approvals."
                checked={notifPrefs.contracts}
                onChange={(v) => setNotifPrefs((p) => ({ ...p, contracts: v }))}
              />
              <ToggleRow
                title="Payment & Earnings Updates"
                description="Receipts, payout status updates, and commission summaries."
                checked={notifPrefs.payments}
                onChange={(v) => setNotifPrefs((p) => ({ ...p, payments: v }))}
              />
              <ToggleRow
                title="Platform Announcements"
                description="Feature updates, policy notices, and campus opportunities from admins."
                checked={notifPrefs.announcements}
                onChange={(v) =>
                  setNotifPrefs((p) => ({ ...p, announcements: v }))
                }
              />
              <ToggleRow
                title="Direct Messages"
                badge="Pending Chat Integration"
                description="Preference is saved now; real-time direct messaging is scheduled for a future update."
                checked={notifPrefs.messages}
                onChange={(v) => setNotifPrefs((p) => ({ ...p, messages: v }))}
              />
              <div className="flex justify-end pt-3">
                <Button
                  type="submit"
                  isLoading={savingNotifs}
                  leftIcon={<Save className="w-4 h-4" />}
                >
                  Save Notification Preferences
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      {/* 4. Privacy Settings */}
      {tab === "privacy" && (
        <Card>
          <CardHeader>
            <h2 className="text-sm font-bold text-[#2A1B2D]">
              Privacy & Profile Visibility
            </h2>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleSavePrivacy} className="space-y-3">
              <ToggleRow
                title="Public Profile Visibility"
                description={
                  user?.role === "student"
                    ? "Allow clients to discover and view your student profile in Find Students."
                    : "Allow students to view your public client profile."
                }
                checked={privacy.publicProfileVisible}
                onChange={(v) =>
                  setPrivacy((p) => ({ ...p, publicProfileVisible: v }))
                }
              />

              {user?.role === "student" ? (
                <>
                  <ToggleRow
                    title="Portfolio Visibility"
                    description="Display your published portfolio projects on your public student profile."
                    checked={privacy.portfolioVisible}
                    onChange={(v) =>
                      setPrivacy((p) => ({ ...p, portfolioVisible: v }))
                    }
                  />
                  <ToggleRow
                    title="Display College & Department"
                    description="Show your college name, department, and academic year on public profile cards."
                    checked={privacy.showCollegeInfo}
                    onChange={(v) =>
                      setPrivacy((p) => ({ ...p, showCollegeInfo: v }))
                    }
                  />
                  <ToggleRow
                    title="Display Skills on Public Profile"
                    description="Show your skill tags and proficiency levels to prospective clients."
                    checked={privacy.showSkills}
                    onChange={(v) =>
                      setPrivacy((p) => ({ ...p, showSkills: v }))
                    }
                  />
                </>
              ) : (
                <ToggleRow
                  title="Show Business Contact Details"
                  description="Display your business contact email and phone on your public client profile."
                  checked={privacy.showContactDetails}
                  onChange={(v) =>
                    setPrivacy((p) => ({ ...p, showContactDetails: v }))
                  }
                />
              )}

              <Alert
                type="info"
                message="Private credentials (passwords, OTPs, and unverified college emails) are always protected on the backend regardless of visibility toggles."
              />

              <div className="flex justify-end pt-3">
                <Button
                  type="submit"
                  isLoading={savingPrivacy}
                  leftIcon={<Save className="w-4 h-4" />}
                >
                  Save Privacy Settings
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      {/* 5. Appearance */}
      {tab === "appearance" && (
        <Card>
          <CardHeader>
            <h2 className="text-sm font-bold text-[#2A1B2D]">
              Appearance & Theme
            </h2>
          </CardHeader>
          <CardBody className="space-y-4">
            <p className="text-xs text-[#6E5A72]">
              Choose how CampusGig looks across all pages. Your preference is saved to your account and persisted locally.
            </p>
            <div className="grid sm:grid-cols-3 gap-4">
              {(
                [
                  {
                    key: "light",
                    label: "Light Mode",
                    desc: "Warm editorial cream & ivory",
                    icon: Sun,
                  },
                  {
                    key: "dark",
                    label: "Dark Mode",
                    desc: "Comfortable slate-navy palette",
                    icon: Moon,
                  },
                  {
                    key: "system",
                    label: "System Default",
                    desc: "Follows your OS preference",
                    icon: Monitor,
                  },
                ] as const
              ).map(({ key, label, desc, icon: Icon }) => {
                const active = preference === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleAppearanceSelect(key)}
                    className={`p-4 rounded-2xl border-[1.5px] text-left transition-all flex flex-col gap-2 ${
                      active
                        ? "border-[#E4572E] bg-[#FCE2D9]/40"
                        : "border-[#D8CBB8] hover:border-[#2A1B2D]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Icon className="w-5 h-5 text-[#E4572E]" />
                      {active && (
                        <CheckCircle2 className="w-4 h-4 text-[#E4572E]" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#2A1B2D]">{label}</p>
                      <p className="text-xs text-[#6E5A72]">{desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </CardBody>
        </Card>
      )}

      {/* 6. Account Management */}
      {tab === "management" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <h2 className="text-sm font-bold text-[#2A1B2D]">Session</h2>
            </CardHeader>
            <CardBody className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-[#2A1B2D]">
                  Signed in as {name} ({email})
                </p>
                <p className="text-xs text-[#6E5A72]">
                  End your current session on this browser.
                </p>
              </div>
              <Button
                variant="outline"
                onClick={async () => {
                  await logout();
                  navigate("/login");
                }}
                leftIcon={<LogOut className="w-4 h-4" />}
              >
                Sign Out
              </Button>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-sm font-bold text-[#E4572E]">
                Account Deletion Request
              </h2>
            </CardHeader>
            <CardBody className="space-y-4">
              <p className="text-xs text-[#4A354E] leading-relaxed">
                To protect contract integrity, completed payment invoices, and legal audit records, accounts are never erased immediately. Submitting a request flags your account for administrator review after active contracts are settled.
              </p>

              {deletionRequest.requested ? (
                <Alert
                  type="warning"
                  message={`Deletion Request Pending Review (submitted ${
                    deletionRequest.requestedAt
                      ? formatDate(deletionRequest.requestedAt)
                      : "recently"
                  }).${
                    deletionRequest.reason
                      ? ` Reason: ${deletionRequest.reason}`
                      : ""
                  }`}
                />
              ) : (
                <Button
                  variant="danger"
                  onClick={() => setDeleteModalOpen(true)}
                  leftIcon={<Trash2 className="w-4 h-4" />}
                >
                  Request Account Deletion
                </Button>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {/* Explicit Account Deletion Confirmation Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Confirm Account Deletion Request"
      >
        <form onSubmit={handleDeletionRequest} className="p-6 space-y-4">
          <Alert
            type="warning"
            message="This submits an account deletion request. Active contracts must be completed first, and financial/invoice records are retained per legal requirements."
          />
          <div className="form-group">
            <label className="label">Reason (optional)</label>
            <textarea
              rows={2}
              className="input"
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
              placeholder="Tell us why you are leaving..."
            />
          </div>
          <Input
            label='Type "DELETE" to confirm'
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            placeholder="DELETE"
            required
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setDeleteModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              isLoading={submittingDelete}
              disabled={deleteConfirmText !== "DELETE"}
            >
              Submit Deletion Request
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
