import { useEffect, useState } from "react";
import { Search, Eye, Ban, CheckCircle2 } from "lucide-react";
import api from "../../services/api";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { Alert } from "../../components/ui/Alert";
import { Skeleton } from "../../components/ui/Skeleton";
import { formatDate } from "../../lib/utils";

interface AdminUserRow {
  _id: string;
  name: string;
  email: string;
  role: "student" | "client" | "admin";
  accountStatus: "active" | "suspended" | "pending";
  suspensionReason?: string;
  createdAt: string;
}

export default function AdminUsers() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [detail, setDetail] = useState<{
    user: AdminUserRow;
    studentProfile?: { collegeName?: string; department?: string; verificationStatus?: string } | null;
    clientProfile?: { companyName?: string; industry?: string } | null;
    contracts: { _id: string; status: string; gig?: { title: string } }[];
    reportsAgainst: { _id: string; reason: string; status: string }[];
  } | null>(null);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (roleFilter) params.set("role", roleFilter);
      if (statusFilter) params.set("accountStatus", statusFilter);
      const { data } = await api.get(`/admin/users?${params.toString()}`);
      setUsers(data.data?.users ?? []);
    } catch {
      setErrorMsg("Failed to load users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [roleFilter, statusFilter]);

  const openDetail = async (id: string) => {
    try {
      const { data } = await api.get(`/admin/users/${id}`);
      setDetail(data.data);
    } catch {
      setErrorMsg("Could not load user details.");
    }
  };

  const handleToggleStatus = async (u: AdminUserRow) => {
    const nextStatus = u.accountStatus === "suspended" ? "active" : "suspended";
    let reason = "";
    if (nextStatus === "suspended") {
      reason = window.prompt(`Reason for suspending ${u.name} (min 5 chars):`) || "";
      if (reason.trim().length < 5) return;
    } else if (!window.confirm(`Reactivate ${u.name}'s account?`)) {
      return;
    }

    setErrorMsg("");
    setSuccessMsg("");
    try {
      await api.patch(`/admin/users/${u._id}/status`, {
        accountStatus: nextStatus,
        reason,
      });
      setSuccessMsg(`User ${u.name} marked as ${nextStatus}.`);
      await loadUsers();
    } catch (err: unknown) {
      setErrorMsg(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Could not update user status."
      );
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-black text-[#2A1B2D]">User Management</h1>
        <p className="text-sm text-[#6E5A72]">
          Search students and clients, review verification & project history, and manage account status.
        </p>
      </div>

      {errorMsg && <Alert type="error" message={errorMsg} onClose={() => setErrorMsg("")} />}
      {successMsg && <Alert type="success" message={successMsg} onClose={() => setSuccessMsg("")} />}

      <Card>
        <CardBody className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#6E5A72] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Search by name or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button onClick={loadUsers}>Search</Button>
          </div>
          <select
            className="input md:w-40"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="">All Roles</option>
            <option value="student">Students</option>
            <option value="client">Clients</option>
            <option value="admin">Admins</option>
          </select>
          <select
            className="input md:w-44"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-sm font-bold text-[#2A1B2D]">Registered Users ({users.length})</h2>
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          {loading ? (
            <div className="p-6 space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F4ECE1] border-b border-[#D8CBB8] text-left text-xs uppercase text-[#6E5A72]">
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8CBB8]/60">
                {users.map((u) => (
                  <tr key={u._id}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#2A1B2D]">{u.name}</p>
                      <p className="text-xs text-[#6E5A72]">{u.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="lilac" className="capitalize">
                        {u.role}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={u.accountStatus === "suspended" ? "red" : "marigold"}
                        className="capitalize"
                      >
                        {u.accountStatus}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#6E5A72]">
                      {formatDate(u.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openDetail(u._id)}
                        leftIcon={<Eye className="w-3.5 h-3.5" />}
                      >
                        Details
                      </Button>
                      {u.role !== "admin" && (
                        <Button
                          size="sm"
                          variant={u.accountStatus === "suspended" ? "secondary" : "ghost"}
                          onClick={() => handleToggleStatus(u)}
                          leftIcon={
                            u.accountStatus === "suspended" ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <Ban className="w-3.5 h-3.5 text-[#E4572E]" />
                            )
                          }
                        >
                          {u.accountStatus === "suspended" ? "Reactivate" : "Suspend"}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>

      <Modal
        isOpen={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.user.name || "User Profile"}
        size="lg"
      >
        {detail && (
          <div className="p-6 space-y-4 text-sm">
            <div className="grid sm:grid-cols-2 gap-3 p-4 rounded-xl border border-[#D8CBB8]">
              <div>
                <p className="text-xs text-[#6E5A72]">Email</p>
                <p className="font-semibold text-[#2A1B2D]">{detail.user.email}</p>
              </div>
              <div>
                <p className="text-xs text-[#6E5A72]">Role / Status</p>
                <p className="font-semibold capitalize text-[#2A1B2D]">
                  {detail.user.role} · {detail.user.accountStatus}
                </p>
              </div>
              {detail.studentProfile && (
                <div>
                  <p className="text-xs text-[#6E5A72]">College & Verification</p>
                  <p className="font-semibold text-[#2A1B2D]">
                    {detail.studentProfile.collegeName} ({detail.studentProfile.verificationStatus})
                  </p>
                </div>
              )}
              {detail.clientProfile && (
                <div>
                  <p className="text-xs text-[#6E5A72]">Company</p>
                  <p className="font-semibold text-[#2A1B2D]">
                    {detail.clientProfile.companyName}
                  </p>
                </div>
              )}
            </div>
            <div>
              <p className="text-xs font-bold text-[#2A1B2D] mb-1">
                Recent Contracts ({detail.contracts.length})
              </p>
              {detail.contracts.length === 0 ? (
                <p className="text-xs text-[#6E5A72]">No contracts yet.</p>
              ) : (
                <ul className="space-y-1 text-xs">
                  {detail.contracts.map((c) => (
                    <li key={c._id} className="flex justify-between">
                      <span>{c.gig?.title || "Contract"}</span>
                      <Badge variant="sand">{c.status}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <p className="text-xs font-bold text-[#2A1B2D] mb-1">
                Reports Against User ({detail.reportsAgainst.length})
              </p>
              {detail.reportsAgainst.length === 0 ? (
                <p className="text-xs text-[#6E5A72]">No reports against this user.</p>
              ) : (
                <ul className="space-y-1 text-xs">
                  {detail.reportsAgainst.map((r) => (
                    <li key={r._id}>{r.reason} ({r.status})</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
