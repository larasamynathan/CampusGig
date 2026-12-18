import { useEffect, useState } from "react";
import { Calendar, Clock, Save, BookOpenCheck } from "lucide-react";
import api from "../../services/api";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Input } from "../../components/ui/Input";
import { Alert } from "../../components/ui/Alert";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export default function AvailabilitySettings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [availabilityStatus, setAvailabilityStatus] = useState<
    "available" | "busy" | "unavailable"
  >("available");
  const [hoursPerWeek, setHoursPerWeek] = useState(10);
  const [preferredDays, setPreferredDays] = useState<string[]>([
    "Saturday",
    "Sunday",
  ]);
  const [startHour, setStartHour] = useState("18:00");
  const [endHour, setEndHour] = useState("22:00");
  const [acceptingNewGigs, setAcceptingNewGigs] = useState(true);

  // Exam Mode state
  const [examEnabled, setExamEnabled] = useState(false);
  const [examTitle, setExamTitle] = useState("");
  const [examStartDate, setExamStartDate] = useState("");
  const [examEndDate, setExamEndDate] = useState("");
  const [pauseRecs, setPauseRecs] = useState(true);
  const [examAvailability, setExamAvailability] = useState<
    "exam_mode" | "unavailable" | "busy"
  >("exam_mode");
  const [activeContractsCount, setActiveContractsCount] = useState(0);
  const [savingExam, setSavingExam] = useState(false);

  useEffect(() => {
    api
      .get("/availability/me")
      .then((res) => {
        const d = res.data.data;
        if (d) {
          setAvailabilityStatus(
            d.availabilityStatus === "exam_mode" ? "busy" : d.availabilityStatus
          );
          setHoursPerWeek(d.hoursPerWeek ?? 10);
          setPreferredDays(d.preferredDays ?? ["Saturday", "Sunday"]);
          setStartHour(d.preferredWorkingHours?.start ?? "18:00");
          setEndHour(d.preferredWorkingHours?.end ?? "22:00");
          setAcceptingNewGigs(d.acceptingNewGigs ?? true);
          setActiveContractsCount(d.activeContractsCount ?? 0);
          if (d.examMode) {
            setExamEnabled(Boolean(d.examMode.enabled));
            setExamTitle(d.examMode.examTitle || "");
            setExamStartDate(
              d.examMode.startDate ? String(d.examMode.startDate).slice(0, 10) : ""
            );
            setExamEndDate(
              d.examMode.endDate ? String(d.examMode.endDate).slice(0, 10) : ""
            );
            setPauseRecs(d.examMode.pauseRecommendations !== false);
          }
        }
      })
      .catch((err) => {
        setErrorMsg(
          err.response?.data?.message ?? "Failed to load availability settings."
        );
      })
      .finally(() => setLoading(false));
  }, []);

  const toggleDay = (day: string) => {
    setPreferredDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setSaving(true);
    try {
      const res = await api.put("/availability/me", {
        availabilityStatus,
        hoursPerWeek: Number(hoursPerWeek),
        preferredDays,
        preferredWorkingHours: { start: startHour, end: endHour },
        acceptingNewGigs,
      });
      setSuccessMsg(res.data.message);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Could not update availability.";
      setErrorMsg(msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-black text-[#2A1B2D]">
          Availability Settings
        </h1>
        <p className="text-sm text-slate-500">
          Set your weekly freelance schedule around classes and study hours.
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

      <form onSubmit={handleSave}>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#E4572E]" />
              <h3 className="text-sm font-semibold text-[#2A1B2D]">
                Weekly Schedule & Workload
              </h3>
            </div>
          </CardHeader>
          <CardBody className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="form-group">
                <label className="label">Availability Status</label>
                <select
                  className="input"
                  value={availabilityStatus}
                  onChange={(e) =>
                    setAvailabilityStatus(
                      e.target.value as "available" | "busy" | "unavailable"
                    )
                  }
                >
                  <option value="available">Available</option>
                  <option value="busy">Busy (Limited Bandwidth)</option>
                  <option value="unavailable">Unavailable</option>
                </select>
              </div>

              <Input
                label="Weekly Workload Limit (Hours)"
                type="number"
                min={0}
                max={60}
                value={hoursPerWeek}
                onChange={(e) => setHoursPerWeek(Number(e.target.value))}
              />
            </div>

            <div>
              <p className="label">Preferred Available Days</p>
              <div className="flex flex-wrap gap-2">
                {DAYS.map((day) => {
                  const active = preferredDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`btn btn-sm ${
                        active
                          ? "btn-primary"
                          : "bg-white border border-slate-200 text-slate-600"
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Preferred Start Time"
                type="time"
                leftIcon={<Clock className="w-4 h-4" />}
                value={startHour}
                onChange={(e) => setStartHour(e.target.value)}
              />
              <Input
                label="Preferred End Time"
                type="time"
                leftIcon={<Clock className="w-4 h-4" />}
                value={endHour}
                onChange={(e) => setEndHour(e.target.value)}
              />
            </div>

            <label className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptingNewGigs}
                onChange={(e) => setAcceptingNewGigs(e.target.checked)}
                className="w-4 h-4 accent-[#E4572E]"
              />
              <div>
                <p className="text-sm font-semibold text-[#2A1B2D]">
                  Accepting New Gigs
                </p>
                <p className="text-xs text-slate-500">
                  Allow clients to discover your profile and invite you to new projects.
                </p>
              </div>
            </label>

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                isLoading={saving}
                leftIcon={<Save className="w-4 h-4" />}
              >
                Save Availability
              </Button>
            </div>
          </CardBody>
        </Card>
      </form>

      {/* Exam Mode Card */}
      <Card>
        <CardHeader className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpenCheck className="w-4 h-4 text-[#E4572E]" />
            <h3 className="text-sm font-semibold text-[#2A1B2D]">
              Exam Mode (Academic Schedule Protection)
            </h3>
          </div>
          <Badge variant={examEnabled ? "marigold" : "sand"}>
            {examEnabled ? "Exam Mode Active" : "Off"}
          </Badge>
        </CardHeader>
        <CardBody className="space-y-4">
          {activeContractsCount > 0 && (
            <Alert
              type="warning"
              message={`You currently have ${activeContractsCount} active contract(s). Enabling Exam Mode pauses new gig recommendations and hides new project availability, but does NOT cancel existing contracts or alter deadlines.`}
            />
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Exam Schedule Title"
              placeholder="e.g. End-Semester Exams"
              value={examTitle}
              onChange={(e) => setExamTitle(e.target.value)}
            />
            <div className="form-group">
              <label className="label">Availability During Exams</label>
              <select
                className="input"
                value={examAvailability}
                onChange={(e) =>
                  setExamAvailability(
                    e.target.value as "exam_mode" | "unavailable" | "busy"
                  )
                }
              >
                <option value="exam_mode">Exam Mode (Paused)</option>
                <option value="unavailable">Unavailable</option>
                <option value="busy">Limited Availability</option>
              </select>
            </div>
            <Input
              label="Exam Start Date"
              type="date"
              value={examStartDate}
              onChange={(e) => setExamStartDate(e.target.value)}
            />
            <Input
              label="Exam End Date (Auto-expires after)"
              type="date"
              value={examEndDate}
              onChange={(e) => setExamEndDate(e.target.value)}
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs font-semibold text-[#2A1B2D] cursor-pointer">
            <input
              type="checkbox"
              checked={pauseRecs}
              onChange={(e) => setPauseRecs(e.target.checked)}
              className="w-4 h-4 accent-[#E4572E]"
            />
            Pause AI gig recommendations & hide availability for new projects
          </label>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            {examEnabled && (
              <Button
                type="button"
                variant="outline"
                isLoading={savingExam}
                onClick={async () => {
                  setSavingExam(true);
                  setErrorMsg("");
                  setSuccessMsg("");
                  try {
                    const res = await api.put("/availability/exam-mode", {
                      enabled: false,
                    });
                    setExamEnabled(false);
                    setAcceptingNewGigs(true);
                    setSuccessMsg(res.data.message);
                  } catch {
                    setErrorMsg("Could not disable Exam Mode.");
                  } finally {
                    setSavingExam(false);
                  }
                }}
              >
                Disable Exam Mode
              </Button>
            )}
            <Button
              type="button"
              isLoading={savingExam}
              onClick={async () => {
                setSavingExam(true);
                setErrorMsg("");
                setSuccessMsg("");
                try {
                  const res = await api.put("/availability/exam-mode", {
                    enabled: true,
                    examTitle,
                    startDate: examStartDate,
                    endDate: examEndDate,
                    availabilityStatus: examAvailability,
                    pauseRecommendations: pauseRecs,
                  });
                  setExamEnabled(true);
                  setAcceptingNewGigs(res.data.data?.acceptingNewGigs ?? false);
                  setSuccessMsg(res.data.message);
                } catch (err: unknown) {
                  setErrorMsg(
                    (err as { response?: { data?: { message?: string } } })
                      ?.response?.data?.message || "Could not enable Exam Mode."
                  );
                } finally {
                  setSavingExam(false);
                }
              }}
            >
              {examEnabled ? "Update Exam Mode" : "Enable Exam Mode"}
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
