import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Briefcase,
  FileText,
  FolderOpen,
  Wallet,
  Bell,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Shield,
  Users,
  BarChart3,
  BookOpen,
  Star,
  Bot,
  Calendar,
  Bookmark,
  Search,
  AlertTriangle,
  Sun,
  Moon,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import { Avatar } from "../ui/Avatar";
import { cn } from "../../lib/utils";
import type { UserRole } from "../../types";

interface NavItem {
  icon: LucideIcon;
  label: string;
  to: string;
}

const studentNav: NavItem[] = [
  { icon: LayoutDashboard, label: "Dashboard", to: "/student" },
  { icon: Search, label: "Explore Gigs", to: "/student/explore" },
  { icon: Bookmark, label: "Saved Gigs", to: "/student/saved" },
  { icon: FileText, label: "Applications", to: "/student/applications" },
  { icon: FolderOpen, label: "Projects", to: "/student/projects" },
  { icon: BookOpen, label: "Portfolio", to: "/student/portfolio" },
  { icon: Wallet, label: "Earnings", to: "/student/earnings" },
  { icon: Bot, label: "AI Assistant", to: "/student/ai" },
  { icon: Calendar, label: "Availability", to: "/student/availability" },
  { icon: Shield, label: "Verification", to: "/student/verification" },
  { icon: Users, label: "My Profile", to: "/student/profile" },
  { icon: Bell, label: "Notifications", to: "/student/notifications" },
  { icon: Settings, label: "Settings", to: "/student/settings" },
];

const clientNav: NavItem[] = [
  { icon: LayoutDashboard, label: "Dashboard", to: "/client" },
  { icon: Briefcase, label: "Post a Gig", to: "/client/post-gig" },
  { icon: FileText, label: "My Gigs", to: "/client/gigs" },
  { icon: Users, label: "Applications", to: "/client/applications" },
  { icon: Search, label: "Find Students", to: "/client/discover" },
  { icon: FolderOpen, label: "Active Projects", to: "/client/projects" },
  { icon: Wallet, label: "Payments", to: "/client/payments" },
  { icon: Star, label: "Reviews", to: "/client/reviews" },
  { icon: Bot, label: "AI Assistant", to: "/client/ai" },
  { icon: BookOpen, label: "Company Profile", to: "/client/profile" },
  { icon: Settings, label: "Settings", to: "/client/settings" },
];

const adminNav: NavItem[] = [
  { icon: LayoutDashboard, label: "Dashboard", to: "/admin" },
  { icon: Shield, label: "Verifications", to: "/admin/verifications" },
  { icon: Users, label: "Users", to: "/admin/users" },
  { icon: Briefcase, label: "Gig Moderation", to: "/admin/gigs" },
  { icon: AlertTriangle, label: "Reports", to: "/admin/reports" },
  { icon: Wallet, label: "Payments", to: "/admin/payments" },
  { icon: Star, label: "Reviews", to: "/admin/reviews" },
  { icon: BarChart3, label: "Analytics", to: "/admin/analytics" },
  { icon: Settings, label: "Settings", to: "/admin/settings" },
];

const navByRole: Record<UserRole, NavItem[]> = {
  student: studentNav,
  client: clientNav,
  admin: adminNav,
};

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const nav = user?.role ? navByRole[user.role] : [];

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen flex bg-[#F4ECE1]">
      <aside
        className={cn(
          "fixed left-0 top-0 h-full bg-[#FBF6EE] border-r-[1.5px] border-[#D8CBB8] flex flex-col transition-all duration-300 z-30",
          collapsed ? "w-16" : "w-60"
        )}
      >
        <div
          className={cn(
            "flex items-center border-b-[1.5px] border-[#D8CBB8] h-16 shrink-0",
            collapsed ? "justify-center px-3" : "gap-2.5 px-4"
          )}
        >
          <Link to="/" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#E4572E] border-[1.5px] border-[#2A1B2D] shadow-[2px_2px_0px_#2A1B2D] flex items-center justify-center shrink-0 text-[#FBF6EE] font-extrabold text-xs">
              CG
            </span>
            {!collapsed && (
              <span
                className="text-lg font-extrabold text-[#2A1B2D] tracking-tight"
                style={{ fontFamily: "var(--font-display)" }}
              >
                CampusGig
              </span>
            )}
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
          {nav.map(({ icon: Icon, label, to }) => {
            const active =
              location.pathname === to ||
              (to !== "/student" &&
                to !== "/client" &&
                to !== "/admin" &&
                location.pathname.startsWith(to));
            return (
              <Link
                key={to}
                to={to}
                title={collapsed ? label : undefined}
                className={cn(
                  "sidebar-nav-item",
                  collapsed && "justify-center px-2",
                  active && "active"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="border-t-[1.5px] border-[#D8CBB8] p-3 space-y-1">
          <div
            className={cn(
              "flex items-center gap-2.5 px-2 py-2 rounded-xl",
              collapsed && "justify-center"
            )}
          >
            <Avatar name={user?.name} src={user?.avatar} size="sm" />
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#2A1B2D] truncate">
                  {user?.name}
                </p>
                <p className="text-2xs text-[#6E5A72] capitalize">
                  {user?.role}
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? "Sign out" : undefined}
            className={cn(
              "w-full flex items-center gap-2.5 px-2 py-2 rounded-xl text-xs font-semibold text-[#E4572E] hover:bg-[#FCE2D9] transition-colors",
              collapsed && "justify-center"
            )}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && "Sign out"}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-label="Toggle sidebar"
          className="absolute -right-3 top-20 w-6 h-6 bg-[#FBF6EE] border-[1.5px] border-[#2A1B2D] rounded-full flex items-center justify-center shadow-[2px_2px_0px_#2A1B2D] hover:bg-[#F4B942] transition-colors z-10"
        >
          {collapsed ? (
            <ChevronRight className="w-3 h-3 text-[#2A1B2D]" />
          ) : (
            <ChevronLeft className="w-3 h-3 text-[#2A1B2D]" />
          )}
        </button>
      </aside>

      <main
        className={cn(
          "flex-1 transition-all duration-300 min-h-screen",
          collapsed ? "ml-16" : "ml-60"
        )}
      >
        <header className="sticky top-0 z-20 bg-[#F4ECE1] border-b-[1.5px] border-[#D8CBB8] px-6 h-16 flex items-center justify-between">
          <div>
            <span className="text-xs text-[#6E5A72] font-bold uppercase tracking-wider">
              {user?.role} Portal
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="p-2 rounded-xl border-[1.5px] border-transparent hover:border-[#2A1B2D] hover:bg-[#FBF6EE] text-[#2A1B2D] transition-all"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              to={`/${user?.role}/notifications`}
              aria-label="Notifications"
              className="relative p-2 rounded-xl border-[1.5px] border-transparent hover:border-[#2A1B2D] hover:bg-[#FBF6EE] text-[#2A1B2D] transition-all"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#E4572E] rounded-full" />
            </Link>
            <Link
              to={`/${user?.role}/settings`}
              aria-label="Settings"
              className="p-2 rounded-xl border-[1.5px] border-transparent hover:border-[#2A1B2D] hover:bg-[#FBF6EE] text-[#2A1B2D] transition-all"
            >
              <Settings className="w-4 h-4" />
            </Link>
          </div>
        </header>

        <div className="p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
