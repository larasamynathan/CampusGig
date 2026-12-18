import { useEffect, useState } from "react";
import {
  FolderKanban,
  Plus,
  Pencil,
  Trash2,
  Calendar,
  ImagePlus,
  Eye,
  X,
  Code2,
  ExternalLink,
} from "lucide-react";
import api from "../../services/api";
import { Card, CardBody } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { Alert } from "../../components/ui/Alert";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";
import { GIG_CATEGORIES, formatDate } from "../../lib/utils";
import type { PortfolioProject } from "../../types";

interface FormState {
  title: string;
  description: string;
  category: string;
  technologies: string;
  completionDate: string;
  sourceType: "platform_gig" | "college_project" | "personal_project";
  githubUrl: string;
  liveUrl: string;
  isPublic: boolean;
}

const INITIAL_FORM: FormState = {
  title: "",
  description: "",
  category: "Coding",
  technologies: "",
  completionDate: "",
  sourceType: "personal_project",
  githubUrl: "",
  liveUrl: "",
  isPublic: true,
};

export default function StudentPortfolio() {
  const [items, setItems] = useState<PortfolioProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PortfolioProject | null>(null);
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [screenshotFiles, setScreenshotFiles] = useState<File[]>([]);
  const [removedShotIds, setRemovedShotIds] = useState<string[]>([]);
  const [previewItem, setPreviewItem] = useState<PortfolioProject | null>(null);

  const loadPortfolio = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/portfolio/me");
      setItems(data.data ?? []);
    } catch {
      setErrorMsg("Failed to load portfolio projects.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPortfolio();
  }, []);

  const openCreateModal = () => {
    setEditingItem(null);
    setForm(INITIAL_FORM);
    setThumbnailFile(null);
    setScreenshotFiles([]);
    setRemovedShotIds([]);
    setFormOpen(true);
  };

  const openEditModal = (item: PortfolioProject) => {
    setEditingItem(item);
    setForm({
      title: item.title,
      description: item.description,
      category: item.category || "Coding",
      technologies: (item.technologies?.length ? item.technologies : item.skills || []).join(", "),
      completionDate: item.completionDate ? item.completionDate.slice(0, 10) : "",
      sourceType: item.sourceType || "personal_project",
      githubUrl: item.githubUrl || "",
      liveUrl: item.liveUrl || item.projectUrl || "",
      isPublic: item.isPublic !== false,
    });
    setThumbnailFile(null);
    setScreenshotFiles([]);
    setRemovedShotIds([]);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setSaving(true);

    try {
      const fd = new FormData();
      fd.append("title", form.title);
      fd.append("description", form.description);
      fd.append("category", form.category);
      fd.append("technologies", form.technologies);
      fd.append("completionDate", form.completionDate);
      fd.append("sourceType", form.sourceType);
      fd.append("githubUrl", form.githubUrl);
      fd.append("liveUrl", form.liveUrl);
      fd.append("isPublic", String(form.isPublic));

      if (thumbnailFile) {
        fd.append("thumbnail", thumbnailFile);
      }
      for (const file of screenshotFiles) {
        fd.append("screenshots", file);
      }
      if (removedShotIds.length > 0) {
        fd.append("removedScreenshotPublicIds", JSON.stringify(removedShotIds));
      }

      if (editingItem) {
        await api.put(`/portfolio/${editingItem._id}`, fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setSuccessMsg("Portfolio project updated successfully.");
      } else {
        await api.post("/portfolio", fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setSuccessMsg("Portfolio project added successfully.");
      }

      setFormOpen(false);
      await loadPortfolio();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to save portfolio project.";
      setErrorMsg(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this portfolio project permanently?")) return;
    setErrorMsg("");
    try {
      await api.delete(`/portfolio/${id}`);
      setItems((prev) => prev.filter((item) => item._id !== id));
      setSuccessMsg("Portfolio project deleted.");
    } catch {
      setErrorMsg("Failed to delete portfolio project.");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#2A1B2D]">My Portfolio</h1>
          <p className="text-sm text-[#6E5A72]">
            Showcase completed gigs, college projects, and builds with screenshots and live links.
          </p>
        </div>
        <Button
          onClick={openCreateModal}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Add Project
        </Button>
      </div>

      {errorMsg && (
        <Alert type="error" message={errorMsg} onClose={() => setErrorMsg("")} />
      )}
      {successMsg && (
        <Alert type="success" message={successMsg} onClose={() => setSuccessMsg("")} />
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardBody className="space-y-3">
                <Skeleton className="h-40 w-full rounded-xl" />
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-full" />
              </CardBody>
            </Card>
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              icon={FolderKanban}
              title="No portfolio projects yet"
              description="Add your college capstones, freelance builds, or hackathon projects to stand out to clients."
              action={openCreateModal}
              actionLabel="Add Your First Project"
            />
          </CardBody>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => {
            const tech = item.technologies?.length ? item.technologies : item.skills || [];
            const cover = item.thumbnail?.url || item.screenshots?.[0]?.url;
            return (
              <Card key={item._id} className="overflow-hidden flex flex-col">
                <div className="h-44 bg-[#EDE5FA] border-b-[1.5px] border-[#D8CBB8] relative overflow-hidden">
                  {cover ? (
                    <img
                      src={cover}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#6E5A72]">
                      <FolderKanban className="w-10 h-10 opacity-40" />
                    </div>
                  )}
                  <div className="absolute top-3 left-3 flex gap-1.5">
                    <Badge variant="plum">{item.category}</Badge>
                    {!item.isPublic && <Badge variant="sand">Private</Badge>}
                  </div>
                </div>

                <CardBody className="flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-[#2A1B2D] line-clamp-1">
                        {item.title}
                      </h3>
                    </div>
                    <p className="text-xs text-[#4A354E] line-clamp-3 leading-relaxed">
                      {item.description}
                    </p>
                    {tech.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {tech.slice(0, 4).map((t) => (
                          <Badge key={t} variant="lilac">
                            {t}
                          </Badge>
                        ))}
                        {tech.length > 4 && (
                          <Badge variant="sand">+{tech.length - 4}</Badge>
                        )}
                      </div>
                    )}
                    {item.completionDate && (
                      <p className="text-2xs text-[#6E5A72] flex items-center gap-1 pt-1">
                        <Calendar className="w-3 h-3" />
                        Completed {formatDate(item.completionDate)}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#D8CBB8] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {item.githubUrl && (
                        <a
                          href={item.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg border border-[#D8CBB8] hover:bg-[#EDE5FA] text-[#2A1B2D]"
                          title="GitHub Repository"
                        >
                          <Code2 className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {(item.liveUrl || item.projectUrl) && (
                        <a
                          href={item.liveUrl || item.projectUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg border border-[#D8CBB8] hover:bg-[#EDE5FA] text-[#2A1B2D]"
                          title="Live Demo"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setPreviewItem(item)}
                        className="p-1.5 rounded-lg border border-[#D8CBB8] hover:bg-[#EDE5FA] text-[#2A1B2D]"
                        title="Preview Details"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openEditModal(item)}
                        leftIcon={<Pencil className="w-3.5 h-3.5" />}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDelete(item._id)}
                        className="text-[#E4572E]"
                        leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingItem ? "Edit Portfolio Project" : "Add Portfolio Project"}
        size="lg"
      >
        <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <Input
            label="Project Title"
            placeholder="e.g. Campus Event Ticketing Web App"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            required
          />

          <div className="form-group">
            <label className="label">Description</label>
            <textarea
              rows={3}
              className="input"
              placeholder="Explain what you built, your role, and the outcome..."
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              required
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div className="form-group">
              <label className="label">Category</label>
              <select
                className="input"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              >
                {GIG_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.label}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="label">Project Type</label>
              <select
                className="input"
                value={form.sourceType}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    sourceType: e.target.value as FormState["sourceType"],
                  }))
                }
              >
                <option value="personal_project">Personal Project</option>
                <option value="college_project">College Project</option>
                <option value="platform_gig">CampusGig Project</option>
              </select>
            </div>
            <Input
              label="Completion Date"
              type="date"
              value={form.completionDate}
              onChange={(e) =>
                setForm((f) => ({ ...f, completionDate: e.target.value }))
              }
            />
          </div>

          <Input
            label="Technologies Used (comma-separated)"
            placeholder="React, TypeScript, Node.js, Tailwind CSS"
            value={form.technologies}
            onChange={(e) =>
              setForm((f) => ({ ...f, technologies: e.target.value }))
            }
          />

          <div className="grid sm:grid-cols-2 gap-3">
            <Input
              label="GitHub Repository URL"
              type="url"
              placeholder="https://github.com/username/repo"
              value={form.githubUrl}
              onChange={(e) => setForm((f) => ({ ...f, githubUrl: e.target.value }))}
            />
            <Input
              label="Live Project URL"
              type="url"
              placeholder="https://your-project-demo.vercel.app"
              value={form.liveUrl}
              onChange={(e) => setForm((f) => ({ ...f, liveUrl: e.target.value }))}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="form-group">
              <label className="label flex items-center gap-1.5">
                <ImagePlus className="w-3.5 h-3.5 text-[#E4572E]" />
                Thumbnail Image (Cloudinary)
              </label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
                className="input text-xs py-2"
              />
              {editingItem?.thumbnail?.url && !thumbnailFile && (
                <p className="text-2xs text-[#6E5A72] mt-1">
                  Existing thumbnail kept unless replaced.
                </p>
              )}
            </div>

            <div className="form-group">
              <label className="label flex items-center gap-1.5">
                <ImagePlus className="w-3.5 h-3.5 text-[#E4572E]" />
                Screenshots (up to 5)
              </label>
              <input
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) =>
                  setScreenshotFiles(Array.from(e.target.files || []).slice(0, 5))
                }
                className="input text-xs py-2"
              />
            </div>
          </div>

          {editingItem && editingItem.screenshots?.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#4A354E]">
                Existing Screenshots (click × to remove)
              </p>
              <div className="flex flex-wrap gap-2">
                {editingItem.screenshots
                  .filter((s) => !removedShotIds.includes(s.publicId || ""))
                  .map((s) => (
                    <div
                      key={s.url}
                      className="relative w-20 h-14 rounded-lg overflow-hidden border border-[#D8CBB8]"
                    >
                      <img src={s.url} alt="shot" className="w-full h-full object-cover" />
                      {s.publicId && (
                        <button
                          type="button"
                          onClick={() =>
                            setRemovedShotIds((prev) => [...prev, s.publicId!])
                          }
                          className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-[#2A1B2D] text-[#FBF6EE] flex items-center justify-center"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          )}

          <label className="flex items-center gap-2 text-xs font-medium text-[#2A1B2D] cursor-pointer">
            <input
              type="checkbox"
              checked={form.isPublic}
              onChange={(e) => setForm((f) => ({ ...f, isPublic: e.target.checked }))}
              className="accent-[#E4572E]"
            />
            Visible on my public student profile
          </label>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#D8CBB8]">
            <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={saving}>
              {editingItem ? "Save Changes" : "Create Project"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Preview Modal */}
      <Modal
        isOpen={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.title || "Project Preview"}
        size="lg"
      >
        {previewItem && (
          <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            {(previewItem.thumbnail?.url || previewItem.screenshots?.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {previewItem.thumbnail?.url && (
                  <img
                    src={previewItem.thumbnail.url}
                    alt={previewItem.title}
                    className="w-full h-48 object-cover rounded-xl border border-[#D8CBB8]"
                  />
                )}
                {previewItem.screenshots?.map((shot) => (
                  <img
                    key={shot.url}
                    src={shot.url}
                    alt="Screenshot"
                    className="w-full h-48 object-cover rounded-xl border border-[#D8CBB8]"
                  />
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Badge variant="plum">{previewItem.category}</Badge>
              {(previewItem.technologies || []).map((t) => (
                <Badge key={t} variant="lilac">
                  {t}
                </Badge>
              ))}
            </div>
            <p className="text-sm text-[#4A354E] leading-relaxed whitespace-pre-line">
              {previewItem.description}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              {previewItem.githubUrl && (
                <a
                  href={previewItem.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline btn-sm"
                >
                  <Code2 className="w-4 h-4" /> GitHub Repo
                </a>
              )}
              {(previewItem.liveUrl || previewItem.projectUrl) && (
                <a
                  href={previewItem.liveUrl || previewItem.projectUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary btn-sm"
                >
                  <ExternalLink className="w-4 h-4" /> Live Demo
                </a>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
