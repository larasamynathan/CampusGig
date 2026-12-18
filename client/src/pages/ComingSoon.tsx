import { Construction } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { EmptyState } from "../components/ui/EmptyState";

export default function ComingSoon({ title = "Coming Soon" }: { title?: string }) {
  const navigate = useNavigate();
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <EmptyState
        icon={Construction}
        title={title}
        description="This page is scheduled for an upcoming phase. Check back soon!"
        action={() => navigate(-1)}
        actionLabel="← Go Back"
      />
    </div>
  );
}
