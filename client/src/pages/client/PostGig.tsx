import { useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Save, ArrowLeft } from "lucide-react";
import api from "../../services/api";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Alert } from "../../components/ui/Alert";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { GIG_CATEGORIES } from "../../lib/utils";

const schema = z
  .object({
    title: z.string().trim().min(5, "Title must be at least 5 characters").max(160),
    description: z.string().trim().min(20, "Description must be at least 20 characters").max(5000),
    category: z.enum(["Design", "Coding", "Writing", "Editing", "Data Entry", "Tutoring", "Marketing"]),
    skillTagsText: z.string().optional(),
    experienceLevel: z.enum(["beginner", "intermediate", "advanced"]),
    budgetMin: z.coerce.number().min(50, "Min budget is ₹50"),
    budgetMax: z.coerce.number().min(50, "Max budget is ₹50"),
    estimatedWorkload: z.string().trim().min(2, "Estimated workload required"),
    deadline: z.string().min(1, "Deadline is required"),
    studentsRequired: z.coerce.number().min(1).max(20),
    visibility: z.enum(["public", "campus_only", "private"]),
    status: z.enum(["open", "draft"]),
    attachmentUrl: z.string().trim().optional(),
  })
  .refine((d) => d.budgetMax >= d.budgetMin, {
    message: "Max budget must be >= Min budget",
    path: ["budgetMax"],
  });

type GigForm = z.input<typeof schema>;

export default function PostGig() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const location = useLocation();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<GigForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      category: "Design",
      experienceLevel: "beginner",
      budgetMin: 250,
      budgetMax: 500,
      estimatedWorkload: "3-5 hours",
      studentsRequired: 1,
      visibility: "public",
      status: "open",
    },
  });

  useEffect(() => {
    const aiDraft = (location.state as {
      aiDraft?: {
        title?: string;
        description?: string;
        category?: GigForm["category"];
        experienceLevel?: GigForm["experienceLevel"];
        skillTags?: string[];
        estimatedWorkload?: string;
        suggestedBudgetMin?: number;
        suggestedBudgetMax?: number;
      };
    } | null)?.aiDraft;
    if (aiDraft && !id) {
      reset({
        title: aiDraft.title || "",
        description: aiDraft.description || "",
        category: aiDraft.category || "Coding",
        skillTagsText: (aiDraft.skillTags || []).join(", "),
        experienceLevel: aiDraft.experienceLevel || "beginner",
        budgetMin: aiDraft.suggestedBudgetMin || 250,
        budgetMax: aiDraft.suggestedBudgetMax || 500,
        estimatedWorkload: aiDraft.estimatedWorkload || "3-5 hours",
        deadline: "",
        studentsRequired: 1,
        visibility: "public",
        status: "open",
      });
    }
  }, [location.state, id, reset]);

  useEffect(() => {
    if (!id) return;
    api
      .get(`/gigs/${id}`)
      .then((res) => {
        const g = res.data.data;
        reset({
          title: g.title,
          description: g.description,
          category: g.category,
          skillTagsText: (g.skillTags ?? []).join(", "),
          experienceLevel: g.experienceLevel,
          budgetMin: g.budget?.min ?? 250,
          budgetMax: g.budget?.max ?? 500,
          estimatedWorkload: g.estimatedWorkload ?? "3-5 hours",
          deadline: g.deadline ? new Date(g.deadline).toISOString().slice(0, 10) : "",
          studentsRequired: g.studentsRequired ?? 1,
          visibility: g.visibility ?? "public",
          status: g.status === "draft" ? "draft" : "open",
          attachmentUrl: g.attachments?.[0]?.url ?? "",
        });
      })
      .catch((err) =>
        setErrorMsg(err.response?.data?.message ?? "Failed to load gig.")
      )
      .finally(() => setLoading(false));
  }, [id, reset]);

  const onSubmit = async (values: GigForm) => {
    setErrorMsg("");
    setSuccessMsg("");
    setSaving(true);
    try {
      const payload = {
        title: values.title,
        description: values.description,
        category: values.category,
        skillTags: (values.skillTagsText ?? "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        experienceLevel: values.experienceLevel,
        budget: {
          min: Number(values.budgetMin),
          max: Number(values.budgetMax),
          currency: "INR",
        },
        estimatedWorkload: values.estimatedWorkload,
        deadline: new Date(values.deadline).toISOString(),
        studentsRequired: Number(values.studentsRequired),
        visibility: values.visibility,
        status: values.status,
        attachments: values.attachmentUrl
          ? [{ url: values.attachmentUrl, fileName: "Reference Link" }]
          : [],
      };

      if (isEdit) {
        await api.put(`/gigs/${id}`, payload);
        setSuccessMsg("Gig updated successfully!");
      } else {
        await api.post("/gigs", payload);
        setSuccessMsg("Gig published successfully!");
      }
      setTimeout(() => navigate("/client/gigs"), 800);
    } catch (err: unknown) {
      setErrorMsg(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Failed to save gig."
      );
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
            {isEdit ? "Edit Gig" : "Post a New Gig"}
          </h1>
          <p className="text-sm text-[#6E5A72]">
            Describe your task clearly with a student-friendly budget in ₹.
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/client/gigs")}
          leftIcon={<ArrowLeft className="w-4 h-4" />}
        >
          Back
        </Button>
      </div>

      {errorMsg && (
        <Alert type="error" message={errorMsg} onClose={() => setErrorMsg("")} />
      )}
      {successMsg && <Alert type="success" message={successMsg} />}

      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <h3 className="text-sm font-semibold text-[#2A1B2D]">Gig Details</h3>
          </CardHeader>
          <CardBody className="space-y-4">
            <Input
              label="Gig Title"
              placeholder="e.g. Design 5 Instagram Carousel Posts in Canva"
              error={errors.title?.message}
              {...register("title")}
            />

            <div className="form-group">
              <label className="label">Detailed Description</label>
              <textarea
                rows={4}
                className="input"
                placeholder="Explain deliverables, format, tone, and expectations..."
                {...register("description")}
              />
              {errors.description && (
                <p className="error-msg">{errors.description.message}</p>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="form-group">
                <label className="label">Category</label>
                <select className="input" {...register("category")}>
                  {GIG_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.label}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="label">Experience Level</label>
                <select className="input" {...register("experienceLevel")}>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <Input
                label="Minimum Budget (₹)"
                type="number"
                min={50}
                error={errors.budgetMin?.message}
                {...register("budgetMin")}
              />
              <Input
                label="Maximum Budget (₹)"
                type="number"
                min={50}
                error={errors.budgetMax?.message}
                {...register("budgetMax")}
              />
              <Input
                label="Estimated Workload"
                placeholder="e.g. 4-6 hours"
                error={errors.estimatedWorkload?.message}
                {...register("estimatedWorkload")}
              />
              <Input
                label="Deadline"
                type="date"
                error={errors.deadline?.message}
                {...register("deadline")}
              />
              <Input
                label="Students Required"
                type="number"
                min={1}
                max={20}
                error={errors.studentsRequired?.message}
                {...register("studentsRequired")}
              />
              <Input
                label="Required Skills (comma separated)"
                placeholder="Canva, Figma, Social Media"
                {...register("skillTagsText")}
              />
              <div className="form-group">
                <label className="label">Visibility</label>
                <select className="input" {...register("visibility")}>
                  <option value="public">Public (All Students)</option>
                  <option value="campus_only">Campus Verified Only</option>
                  <option value="private">Private</option>
                </select>
              </div>
              <div className="form-group">
                <label className="label">Initial Status</label>
                <select className="input" {...register("status")}>
                  <option value="open">Publish Now (Open)</option>
                  <option value="draft">Save as Draft</option>
                </select>
              </div>
            </div>

            <Input
              label="Reference File / Brief Link (Optional)"
              placeholder="https://drive.google.com/..."
              {...register("attachmentUrl")}
            />

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                isLoading={saving}
                leftIcon={<Save className="w-4 h-4" />}
              >
                {isEdit ? "Update Gig" : "Create Gig"}
              </Button>
            </div>
          </CardBody>
        </Card>
      </form>
    </div>
  );
}
