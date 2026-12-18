import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Upload, Save, ArrowLeft } from "lucide-react";
import api from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { Avatar } from "../../components/ui/Avatar";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Alert } from "../../components/ui/Alert";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";

const schema = z.object({
  name: z.string().trim().min(2, "Contact name is required"),
  companyName: z.string().trim().min(2, "Company/Client name is required"),
  clientType: z.enum(["individual", "startup", "agency", "student_club", "business"]),
  industry: z.string().trim().optional(),
  description: z.string().max(1200, "Max 1200 characters").optional(),
  email: z.string().trim().email("Enter a valid email").or(z.literal("")),
  phone: z.string().trim().optional(),
  website: z.string().trim().optional(),
  city: z.string().trim().optional(),
});

type ClientForm = z.infer<typeof schema>;

export default function EditClientProfile() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(user?.avatar ?? null);
  const [apiErr, setApiErr] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ClientForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user?.name ?? "",
      clientType: "startup",
      email: user?.email ?? "",
    },
  });

  useEffect(() => {
    api
      .get("/profiles/me")
      .then((res) => {
        const { user: u, profile } = res.data.data;
        setLogoUrl(profile?.logo || u?.avatar || null);
        if (profile) {
          reset({
            name: u?.name ?? "",
            companyName: profile.companyName ?? "",
            clientType: profile.clientType ?? "startup",
            industry: profile.industry ?? "",
            description: profile.description ?? "",
            email: profile.contactDetails?.email ?? u?.email ?? "",
            phone: profile.contactDetails?.phone ?? "",
            website: profile.contactDetails?.website ?? "",
            city: profile.contactDetails?.city ?? "",
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [reset]);

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setApiErr("");
    setSuccessMsg("");
    setUploadingLogo(true);

    const formData = new FormData();
    formData.append("logo", file);

    try {
      const res = await api.post("/profiles/client/logo", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const newUrl = res.data.data.logo;
      setLogoUrl(newUrl);
      updateUser({ avatar: newUrl });
      setSuccessMsg("Company logo updated!");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Failed to upload logo.";
      setApiErr(msg);
    } finally {
      setUploadingLogo(false);
    }
  };

  const onSubmit = async (values: ClientForm) => {
    setApiErr("");
    setSuccessMsg("");
    setSaving(true);
    try {
      const res = await api.put("/profiles/client", {
        name: values.name,
        companyName: values.companyName,
        clientType: values.clientType,
        industry: values.industry,
        description: values.description,
        contactDetails: {
          email: values.email || undefined,
          phone: values.phone ?? "",
          website: values.website ?? "",
          city: values.city ?? "",
        },
      });
      updateUser({ name: res.data.data.user.name });
      setSuccessMsg("Client profile saved!");
      setTimeout(() => navigate("/client/profile"), 800);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Failed to save client profile.";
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
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#2A1B2D]">
            Edit Client Profile
          </h1>
          <p className="text-sm text-slate-500">
            Update your company details and contact preferences
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/client/profile")}
          leftIcon={<ArrowLeft className="w-4 h-4" />}
        >
          Back
        </Button>
      </div>

      {apiErr && (
        <Alert type="error" message={apiErr} onClose={() => setApiErr("")} />
      )}
      {successMsg && <Alert type="success" message={successMsg} />}

      <Card>
        <CardBody className="flex flex-col sm:flex-row sm:items-center gap-4">
          <Avatar name={user?.name} src={logoUrl} size="xl" />
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-[#2A1B2D]">
              Company Logo / Profile Image
            </h3>
            <p className="text-xs text-slate-500">
              JPG, PNG, or WebP up to 2 MB.
            </p>
            <label className="inline-flex">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleLogoChange}
                disabled={uploadingLogo}
              />
              <span className="btn btn-outline btn-sm cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploadingLogo ? "Uploading…" : "Upload Logo"}
              </span>
            </label>
          </div>
        </CardBody>
      </Card>

      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <h3 className="text-sm font-semibold text-[#2A1B2D]">
              Company Information
            </h3>
          </CardHeader>
          <CardBody className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Your Name"
                error={errors.name?.message}
                {...register("name")}
              />
              <Input
                label="Company / Display Name"
                placeholder="e.g. CraftBox Studio"
                error={errors.companyName?.message}
                {...register("companyName")}
              />
              <div className="form-group">
                <label className="label">Client Type</label>
                <select className="input" {...register("clientType")}>
                  <option value="startup">Startup</option>
                  <option value="agency">Agency</option>
                  <option value="business">Small Business</option>
                  <option value="student_club">College Club / Society</option>
                  <option value="individual">Individual</option>
                </select>
              </div>
              <Input
                label="Industry / Category"
                placeholder="e.g. EdTech, Design, D2C"
                {...register("industry")}
              />
              <Input
                label="Contact Email"
                type="email"
                error={errors.email?.message}
                {...register("email")}
              />
              <Input
                label="Contact Phone"
                placeholder="+91 98765 43210"
                {...register("phone")}
              />
              <Input
                label="Website URL"
                placeholder="https://yourcompany.in"
                {...register("website")}
              />
              <Input
                label="City / Location"
                placeholder="e.g. Bengaluru"
                {...register("city")}
              />
            </div>

            <div className="form-group">
              <label className="label">Company Description</label>
              <textarea
                rows={4}
                className="input"
                placeholder="Describe your organization and the type of projects you hire students for..."
                {...register("description")}
              />
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                isLoading={saving}
                leftIcon={<Save className="w-4 h-4" />}
              >
                Save Client Profile
              </Button>
            </div>
          </CardBody>
        </Card>
      </form>
    </div>
  );
}
