import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Menu,
  X,
  Bell,
  ChevronDown,
  LogOut,
  User,
  Settings,
  LayoutDashboard,
  Briefcase,
  Wallet,
  Sun,
  Moon,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import { Avatar } from "../ui/Avatar";
import { Button } from "../ui/Button";
import { cn } from "../../lib/utils";

const navLinks = [
  { label: "Explore Gigs", to: "/gigs" },
  { label: "How It Works", to: "/how-it-works" },
  { label: "For Clients", to: "/register?role=client" },
];

export function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropOpen, setDropOpen] = useState(false);

  const dashboardPath =
    user?.role === "admin"
      ? "/admin"
      : user?.role === "student"
      ? "/student"
      : user?.role === "client"
      ? "/client"
      : "/";

  const handleLogout = async () => {
    await logout();
    setDropOpen(false);
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F4ECE1] border-b-[1.5px] border-[#D8CBB8]">
      <nav className="page-container">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo Wordmark */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <span className="w-8 h-8 rounded-xl bg-[#E4572E] border-[1.5px] border-[#2A1B2D] shadow-[2px_2px_0px_#2A1B2D] flex items-center justify-center text-[#FBF6EE] font-extrabold text-sm group-hover:-translate-y-0.5 transition-transform">
              CG
            </span>
            <span
              className="text-xl font-extrabold text-[#2A1B2D] tracking-tight"
              style={{ fontFamily: "var(--font-display)" }}
            >
              CampusGig
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center gap-2">
            {navLinks.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className="px-3.5 py-2 text-sm font-semibold text-[#4A354E] hover:text-[#2A1B2D] hover:bg-[#EDE5FA] rounded-xl transition-colors"
              >
                {l.label}
              </Link>
            ))}
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="p-2 rounded-xl border-[1.5px] border-transparent hover:border-[#2A1B2D] hover:bg-[#FBF6EE] text-[#2A1B2D] transition-all"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {user ? (
              <>
                <Link
                  to={`${dashboardPath}/notifications`}
                  aria-label="Notifications"
                  className="relative p-2 rounded-xl border-[1.5px] border-transparent hover:border-[#2A1B2D] hover:bg-[#FBF6EE] text-[#2A1B2D] transition-all"
                >
                  <Bell className="w-4 h-4" />
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#E4572E] rounded-full" />
                </Link>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setDropOpen((v) => !v)}
                    className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-xl border-[1.5px] border-[#2A1B2D] bg-[#FBF6EE] shadow-[2px_2px_0px_#2A1B2D] hover:bg-[#EDE5FA] transition-colors"
                  >
                    <Avatar name={user.name} src={user.avatar} size="sm" />
                    <span className="hidden sm:block text-sm font-semibold text-[#2A1B2D] max-w-[110px] truncate">
                      {user.name}
                    </span>
                    <ChevronDown
                      className={cn(
                        "w-4 h-4 text-[#4A354E] transition-transform",
                        dropOpen && "rotate-180"
                      )}
                    />
                  </button>

                  {dropOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setDropOpen(false)}
                      />
                      <div className="absolute right-0 mt-2 w-56 bg-[#FBF6EE] rounded-2xl border-[1.5px] border-[#2A1B2D] shadow-[4px_4px_0px_#2A1B2D] overflow-hidden z-20">
                        <div className="px-4 py-3 border-b-[1.5px] border-[#D8CBB8]">
                          <p className="text-sm font-bold text-[#2A1B2D] truncate">
                            {user.name}
                          </p>
                          <p className="text-xs text-[#6E5A72] truncate">
                            {user.email}
                          </p>
                        </div>
                        <div className="p-1.5 space-y-0.5">
                          <DropItem
                            icon={LayoutDashboard}
                            label="Dashboard"
                            to={dashboardPath}
                            onClick={() => setDropOpen(false)}
                          />
                          <DropItem
                            icon={Briefcase}
                            label={user.role === "client" ? "My Gigs" : "My Projects"}
                            to={user.role === "client" ? "/client/gigs" : "/student/projects"}
                            onClick={() => setDropOpen(false)}
                          />
                          <DropItem
                            icon={Wallet}
                            label={user.role === "student" ? "Earnings" : "Payments"}
                            to={user.role === "student" ? "/student/earnings" : `${dashboardPath}/payments`}
                            onClick={() => setDropOpen(false)}
                          />
                          <DropItem
                            icon={User}
                            label="Profile"
                            to={`${dashboardPath}/profile`}
                            onClick={() => setDropOpen(false)}
                          />
                          <DropItem
                            icon={Settings}
                            label="Settings"
                            to={`${dashboardPath}/settings`}
                            onClick={() => setDropOpen(false)}
                          />
                          <div className="my-1 border-t border-[#D8CBB8]" />
                          <button
                            type="button"
                            onClick={handleLogout}
                            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-semibold text-[#E4572E] hover:bg-[#FCE2D9] rounded-xl transition-colors"
                          >
                            <LogOut className="w-4 h-4" /> Sign out
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Login
                  </Button>
                </Link>
                <Link to="/register?role=client">
                  <Button size="sm">Post a Gig</Button>
                </Link>
              </>
            )}

            <button
              type="button"
              aria-label="Toggle menu"
              className="md:hidden p-2 rounded-xl border-[1.5px] border-[#2A1B2D] bg-[#FBF6EE] text-[#2A1B2D]"
              onClick={() => setMobileOpen((v) => !v)}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t-[1.5px] border-[#D8CBB8] py-3 space-y-1">
            {navLinks.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setMobileOpen(false)}
                className="block px-3.5 py-2.5 text-sm font-semibold text-[#2A1B2D] hover:bg-[#EDE5FA] rounded-xl"
              >
                {l.label}
              </Link>
            ))}
          </div>
        )}
      </nav>
    </header>
  );
}

function DropItem({
  icon: Icon,
  label,
  to,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  to: string;
  onClick: () => void;
}) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-[#2A1B2D] hover:bg-[#EDE5FA] rounded-xl transition-colors"
    >
      <Icon className="w-4 h-4 text-[#4A354E]" />
      {label}
    </Link>
  );
}
