import { motion } from "framer-motion";
import markLight from "../assets/brand/mark-light.svg";
import {
  LayoutDashboard,
  Sprout,
  PackageSearch,
  Warehouse,
  ShoppingCart,
  Receipt,
  CalendarCheck,
  FlaskConical,
  Truck,
  HardHat,
  Settings,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  User,
} from "lucide-react";
import type { PageId } from "../App";
import WeatherWidget from "./WeatherWidget";
import { useCurrentUser, initialsOf } from "../hooks/useCurrentUser";

interface SidebarProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  open: boolean;
  onToggle: () => void;
  darkMode: boolean;
  onToggleDark: () => void;
}

interface NavSection {
  label: string;
  items: { id: PageId; label: string; icon: typeof LayoutDashboard }[];
}

const navSections: NavSection[] = [
  {
    label: "Overview",
    items: [
      { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    ],
  },
  {
    label: "Operations",
    items: [
      { id: "production", label: "Production", icon: Sprout },
      { id: "inventory", label: "Inventory", icon: PackageSearch },
      { id: "infrastructure", label: "Infrastructure", icon: Warehouse },
      { id: "availability", label: "Availability", icon: CalendarCheck },
      { id: "nutrition", label: "Nutrition", icon: FlaskConical },
    ],
  },
  {
    label: "Commercial",
    items: [
      { id: "sales", label: "Sales & Shipping", icon: ShoppingCart },
      { id: "accounting", label: "Accounting", icon: Receipt },
      { id: "suppliers", label: "Suppliers", icon: Truck },
    ],
  },
  {
    label: "People",
    items: [
      { id: "labor", label: "Labor", icon: HardHat },
    ],
  },
  {
    label: "System",
    items: [
      { id: "settings", label: "Settings", icon: Settings },
    ],
  },
];

export default function Sidebar({
  currentPage,
  onNavigate,
  open,
  onToggle,
  darkMode,
  onToggleDark,
}: SidebarProps) {
  const { user: currentUser } = useCurrentUser();
  return (
    <motion.aside
      animate={{ width: open ? 240 : 72 }}
      transition={{ duration: 0.2, ease: "easeInOut" }}
      className="relative flex flex-col bg-navy-900 h-screen shrink-0 border-r border-navy-800/50"
    >
      {/*
        The identity is a wordmark. No leaf, no tile, no symbol — the brand
        spec is explicit about it, and this used to be a lime gradient tile
        with a leaf in it. Collapsed, the mark reduces to "B V" rather than
        reintroducing a glyph. Lime never changes; on this dark ground
        "Broton" is white, which is the spec's dark variant.
      */}
      <div className={`flex items-center py-7 ${open ? "px-5" : "px-2 justify-center"}`}>
        {open ? (
          <motion.div
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            className="overflow-hidden"
          >
            <p className="brand-wordmark text-[26px] text-white leading-none">
              Broton <em>Verde</em>
            </p>
            <p className="label mt-1.5 text-[9px] tracking-[0.14em] text-navy-400">
              Nursery Intelligence
            </p>
          </motion.div>
        ) : (
          <p className="brand-wordmark text-[20px] text-white leading-none" aria-label="Broton Verde">
            B<em>V</em>
          </p>
        )}
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav flex-1 overflow-y-auto py-1 px-3 space-y-4">
        {navSections.map((section) => (
          <div key={section.label}>
            {open && (
              <p className="text-[10px] text-navy-300 uppercase font-mono tracking-[0.15em] font-semibold px-3 mb-1.5">
                {section.label}
              </p>
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const isActive = currentPage === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`
                      relative flex items-center gap-3 w-full px-3 py-2.5 rounded-xl
                      transition-all duration-200 cursor-pointer group
                      ${
                        isActive
                          ? "bg-gradient-to-r from-lime-400/15 to-lime-400/5 text-lime-400"
                          : "text-navy-100 hover:text-white hover:bg-navy-800/50"
                      }
                    `}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="nav-active"
                        className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-lime-400"
                        transition={{ duration: 0.2 }}
                      />
                    )}
                    <Icon
                      className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                        isActive ? "text-lime-400" : "text-navy-200 group-hover:text-white"
                      }`}
                    />
                    {open && (
                      <span className="text-[13px] font-semibold truncate">
                        {item.label}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom section */}
      <div className="px-3 pb-3 space-y-2">
        {open && <WeatherWidget compact className="w-full" />}

        <div className={`flex items-center gap-3 rounded-xl bg-navy-800/50 ${open ? "px-3 py-2.5" : "p-1.5 justify-center"}`}>
          {/* The photo when the user has one on their Dataverse record;
              their initials when they do not, which is the usual case since
              the photo most people know lives in Entra; and the generic icon
              only when we do not know who is signed in at all. */}
          {currentUser?.photo ? (
            <img
              src={currentUser.photo}
              alt=""
              className="w-8 h-8 rounded-lg object-cover shrink-0"
            />
          ) : (
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-lime-400/20 shrink-0">
              {currentUser?.name ? (
                <span className="text-[11px] font-bold text-lime-400 tracking-wide">
                  {initialsOf(currentUser.name)}
                </span>
              ) : (
                <User className="w-4 h-4 text-lime-400" />
              )}
            </div>
          )}
          {open && (
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-semibold text-white truncate">
                {currentUser?.name || "Signed in"}
              </p>
              <p className="text-[10px] text-navy-300 truncate">
                {currentUser?.title || currentUser?.email || ""}
              </p>
            </div>
          )}
          {open && (
            <button
              type="button"
              onClick={onToggleDark}
              title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              className="shrink-0 p-1.5 rounded-lg text-navy-300 hover:text-white
                         hover:bg-navy-700/50 focus:outline-none focus-visible:ring-2
                         focus-visible:ring-lime-400/40 transition-colors cursor-pointer"
            >
              {darkMode
                ? <Sun className="w-[16px] h-[16px] text-amber-400" />
                : <Moon className="w-[16px] h-[16px]" />}
            </button>
          )}
        </div>

        <div className="pt-2 border-t border-navy-800/50 space-y-2">
          {open && (
            <div className="px-2">
              <div className="flex items-center justify-between gap-2">
                {/* Official wordmark from the Inveenta brand set — light
                    variant, for dark backgrounds. Do not re-draw in markup. */}
                <img
                  src={markLight}
                  alt="Inveenta"
                  className="h-[14px] w-auto opacity-80"
                />
                <span className="text-[9px] text-navy-500 font-mono">v0.1.0</span>
              </div>
            </div>
          )}
          <button
            onClick={onToggle}
            className="flex items-center justify-center w-full py-2 rounded-lg text-navy-600 hover:text-navy-400 hover:bg-navy-800/50 transition-colors cursor-pointer"
          >
            {open ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </motion.aside>
  );
}
