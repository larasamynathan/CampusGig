import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, Trash2, ArrowRight } from "lucide-react";
import api from "../../services/api";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card, CardBody } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { EmptyState } from "../../components/ui/EmptyState";
import { Alert } from "../../components/ui/Alert";
import { formatCurrency, formatDate } from "../../lib/utils";

interface SavedItem {
  _id: string;
  gig: {
    _id: string;
    title: string;
    category: string;
    budget: { min: number; max: number };
    deadline: string;
    experienceLevel: string;
    client?: { name: string };
  };
}

export default function SavedGigs() {
  const [items, setItems] = useState<SavedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  useEffect(() => {
    api
      .get("/saved-gigs")
      .then((res) => setItems(res.data.data ?? []))
      .finally(() => setLoading(false));
  }, []);

  const handleRemove = async (gigId: string) => {
    await api.delete(`/saved-gigs/${gigId}`);
    setItems((prev) => prev.filter((i) => i.gig._id !== gigId));
    setToast("Removed from saved gigs.");
    setTimeout(() => setToast(""), 2500);
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-black text-[#2A1B2D]">Saved Gigs</h1>
        <p className="text-sm text-slate-500">
          Bookmarked gigs you plan to apply for.
        </p>
      </div>

      {toast && (
        <Alert type="success" message={toast} onClose={() => setToast("")} />
      )}

      {items.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              icon={Bookmark}
              title="No saved gigs"
              description="Bookmark gigs while browsing to find them quickly here."
            />
          </CardBody>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {items.map(({ _id, gig }) => (
            <Card key={_id} hover>
              <CardBody className="space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant="blue">{gig.category}</Badge>
                  <button
                    type="button"
                    onClick={() => handleRemove(gig._id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <Link
                  to={`/student/gigs/${gig._id}`}
                  className="block text-base font-bold text-[#2A1B2D] hover:text-[#E4572E]"
                >
                  {gig.title}
                </Link>
                <p className="text-xs text-slate-500">
                  {gig.client?.name} · Due {formatDate(gig.deadline)}
                </p>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-sm font-bold text-[#2A1B2D]">
                    {formatCurrency(gig.budget.min)} –{" "}
                    {formatCurrency(gig.budget.max)}
                  </span>
                  <Link to={`/student/gigs/${gig._id}`}>
                    <Button
                      size="sm"
                      rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                    >
                      Apply
                    </Button>
                  </Link>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
