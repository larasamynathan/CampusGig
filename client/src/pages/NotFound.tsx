import { Link } from "react-router-dom";
import { Home, Search } from "lucide-react";
import { Button } from "../components/ui/Button";

export default function NotFound() {
  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center text-center px-4 bg-[#F4ECE1]">
      <div
        className="text-8xl sm:text-9xl font-extrabold text-[#E4572E] mb-4 select-none"
        style={{ fontFamily: "var(--font-display)" }}
      >
        404
      </div>
      <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2A1B2D] mb-2">
        This page wandered off campus
      </h1>
      <p className="text-[#4A354E] text-sm mb-8 max-w-md">
        The link might be outdated, or the gig has already been wrapped up. Let&apos;s get you back to open work.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link to="/">
          <Button leftIcon={<Home className="w-4 h-4" />}>Back to Home</Button>
        </Link>
        <Link to="/gigs">
          <Button variant="outline" leftIcon={<Search className="w-4 h-4" />}>
            Explore Gigs
          </Button>
        </Link>
      </div>
    </div>
  );
}
