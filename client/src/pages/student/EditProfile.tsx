import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Upload, Plus, Trash2, Save, ArrowLeft } from "lucide-react";
import api from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { Avatar } from "../../components/ui/Avatar";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Alert } from "../../components/ui/Alert";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { GIG_CATEGORIES } from "../../lib/utils";

const schema = z.object({
  name: z.string().trim().min(2, "Full name is required"),
  collegeName: z.string().trim().min(2, "College name is required"),
  department: z.string().trim().min(2, "Department is required"),
  degree: z.string().trim().optional(),
  year: z.enum(["1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year", "Postgraduate"]),
  collegeEmail: z.string().trim().email("Enter a valid email").or(z.literal("")),
  bio: z.string().max(1000, "Max 1000 characters").optional(),
  experience: z.string().max(1500, "Max 1500 characters").optional(),
  weeklyAvailabilityHours: z.coerce.number().min(0).max(60),
  interestsText: z.string().optional(),
  preferredCategories: z.array(z.string()).default([]),
  skills: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Skill name required"),
        level: z.enum(["beginner", "intermediate", "advanced"]),
      })
    )
    .default([]),
  github: z.string().trim().optional(),
  linkedin: z.string().trim().optional(),
  website: z.string().trim().optional(),
});

type EditProfileForm = z.input<typeof schema>;

export default function EditStudentProfile() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [apiErr, setApiErr] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatar ?? null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<EditProfileForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user?.name ?? "",
      year: "3rd Year",
      weeklyAvailabilityHours: 10,
      preferredCategories: [],
      skills: [{ name: "", level: "beginner" }],
      collegeEmail: "",
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "skills" });
  const selectedCats = watch("preferredCategories") ?? [];

  useEffect(() => {
    api
      .get("/profiles/me")
      .then((res) => {
        const { user: u, profile } = res.data.data;
        setAvatarUrl(u?.avatar ?? null);
        if (profile) {
          reset({
            name: u?.name ?? "",
            collegeName: profile.collegeName ?? "",
            department: profile.department ?? "",
            degree: profile.degree ?? "",
            year: profile.year ?? "3rd Year",
            collegeEmail: profile.collegeEmail ?? "",
            bio: profile.bio ?? "",
            experience: profile.experience ?? "",
            weeklyAvailabilityHours: profile.weeklyAvailabilityHours ?? 10,
            interestsText: (profile.interests ?? []).join(", "),
            preferredCategories: profile.preferredCategories ?? [],
            skills: profile.skills?.length
              ? profile.skills
              : [{ name: "", level: "beginner" }],
            github: profile.portfolioLinks?.github ?? "",
            linkedin: profile.portfolioLinks?.linkedin ?? "",
            website: profile.portfolioLinks?.website ?? "",
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [reset]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setApiErr("");
    setSuccessMsg("");
    setUploadingAvatar(true);

    const formData = new FormData();
    formData.append("avatar", file);

    try {
      const res = await api.post("/profiles/student/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const newUrl = res.data.data.avatar;
      setAvatarUrl(newUrl);
      updateUser({ avatar: newUrl });
      setSuccessMsg("Profile photo updated!");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Failed to upload avatar.";
      setApiErr(msg);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const toggleCategory = (cat: string) => {
    const next = selectedCats.includes(cat)
      ? selectedCats.filter((c) => c !== cat)
      : [...selectedCats, cat];
    setValue("preferredCategories", next);
  };

  const onSubmit = async (values: EditProfileForm) => {
    setApiErr("");
    setSuccessMsg("");
    setSaving(true);
    try {
      const interests = (values.interestsText ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        name: values.name,
        collegeName: values.collegeName,
        department: values.department,
        degree: values.degree,
        year: values.year,
        collegeEmail: values.collegeEmail || undefined,
        bio: values.bio,
        experience: values.experience,
        weeklyAvailabilityHours: Number(values.weeklyAvailabilityHours),
        interests,
        preferredCategories: values.preferredCategories,
        skills: (values.skills ?? []).filter((s) => s.name.trim().length > 0),
        portfolioLinks: {
          github: values.github ?? "",
          linkedin: values.linkedin ?? "",
          website: values.website ?? "",
        },
      };

      const res = await api.put("/profiles/student", payload);
      updateUser({ name: res.data.data.user.name });
      setSuccessMsg("Profile saved successfully!");
      setTimeout(() => navigate("/student/profile"), 800);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Failed to save profile.";
      setApiErr(msg);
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
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#2A1B2D]">
            Edit Student Profile
          </h1>
          <p className="text-sm text-slate-500">
            Keep your academic, skill, and portfolio info up to date
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/student/profile")}
          leftIcon={<ArrowLeft className="w-4 h-4" />}
        >
          Back
        </Button>
      </div>

      {apiErr && (
        <Alert type="error" message={apiErr} onClose={() => setApiErr("")} />
      )}
      {successMsg && <Alert type="success" message={successMsg} />}

      {/* Avatar Upload */}
      <Card>
        <CardBody className="flex flex-col sm:flex-row sm:items-center gap-4">
          <Avatar name={user?.name} src={avatarUrl} size="xl" />
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-[#2A1B2D]">
              Profile Photo
            </h3>
            <p className="text-xs text-slate-500">
              JPG, PNG, or WebP up to 2 MB.
            </p>
            <label className="inline-flex">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleAvatarChange}
                disabled={uploadingAvatar}
              />
              <span className="btn btn-outline btn-sm cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploadingAvatar ? "Uploading…" : "Upload Photo"}
              </span>
            </label>
          </div>
        </CardBody>
      </Card>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader>
            <h3 className="text-sm font-semibold text-[#2A1B2D]">
              Academic & Basic Info
            </h3>
          </CardHeader>
          <CardBody className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              error={errors.name?.message}
              {...register("name")}
            />
            <Input
              label="College Name"
              placeholder="e.g. NIT Trichy"
              error={errors.collegeName?.message}
              {...register("collegeName")}
            />
            <Input
              label="Department"
              placeholder="e.g. Computer Science"
              error={errors.department?.message}
              {...register("department")}
            />
            <Input
              label="Degree"
              placeholder="e.g. B.Tech / BCA / B.Com"
              error={errors.degree?.message}
              {...register("degree")}
            />
            <div className="form-group">
              <label className="label">Academic Year</label>
              <select className="input" {...register("year")}>
                {[
                  "1st Year",
                  "2nd Year",
                  "3rd Year",
                  "4th Year",
                  "5th Year",
                  "Postgraduate",
                ].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label="Official College Email"
              type="email"
              placeholder="you@college.edu.in"
              error={errors.collegeEmail?.message}
              {...register("collegeEmail")}
            />
            <Input
              label="Weekly Availability (Hours)"
              type="number"
              min={0}
              max={60}
              error={errors.weeklyAvailabilityHours?.message}
              {...register("weeklyAvailabilityHours")}
            />
            <Input
              label="Areas of Interest (comma separated)"
              placeholder="UI/UX, Web Apps, EdTech"
              {...register("interestsText")}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-sm font-semibold text-[#2A1B2D]">
              Bio, Experience & Preferred Categories
            </h3>
          </CardHeader>
          <CardBody className="space-y-4">
            <div className="form-group">
              <label className="label">Short Professional Bio</label>
              <textarea
                rows={3}
                className="input"
                placeholder="Tell clients about your strengths, coursework, and what services you offer..."
                {...register("bio")}
              />
            </div>
            <div className="form-group">
              <label className="label">Previous Experience</label>
              <textarea
                rows={3}
                className="input"
                placeholder="College clubs, internships, hackathons, or freelance projects..."
                {...register("experience")}
              />
            </div>
            <div>
              <p className="label">Preferred Gig Categories</p>
              <div className="flex flex-wrap gap-2">
                {GIG_CATEGORIES.map((c) => {
                  const active = selectedCats.includes(c.label);
                  return (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => toggleCategory(c.label)}
                      className={`btn btn-sm ${
                        active
                          ? "btn-primary"
                          : "bg-[#FBF6EE] border border-[#D8CBB8] text-[#4A354E]"
                      }`}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-sm font-semibold text-[#2A1B2D]">
              Skills & Proficiency
            </h3>
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => append({ name: "", level: "beginner" })}
            >
              Add Skill
            </Button>
          </CardHeader>
          <CardBody className="space-y-3">
            {fields.map((field, idx) => (
              <div key={field.id} className="flex items-center gap-2">
                <input
                  className="input flex-1"
                  placeholder="Skill name (e.g. React.js, Figma)"
                  {...register(`skills.${idx}.name`)}
                />
                <select
                  className="input w-40"
                  {...register(`skills.${idx}.level`)}
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
                {fields.length > 1 && (
                  <button
                    type="button"
                    onClick={() => remove(idx)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-sm font-semibold text-[#2A1B2D]">
              Portfolio Links
            </h3>
          </CardHeader>
          <CardBody className="grid sm:grid-cols-3 gap-4">
            <Input
              label="GitHub URL"
              placeholder="https://github.com/username"
              {...register("github")}
            />
            <Input
              label="LinkedIn URL"
              placeholder="https://linkedin.com/in/username"
              {...register("linkedin")}
            />
            <Input
              label="Personal Website"
              placeholder="https://yoursite.com"
              {...register("website")}
            />
          </CardBody>
        </Card>

        <div className="flex justify-end">
          <Button
            type="submit"
            isLoading={saving}
            leftIcon={<Save className="w-4 h-4" />}
          >
            Save Student Profile
          </Button>
        </div>
      </form>
    </div>
  );
}
