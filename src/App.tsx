import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu } from "lucide-react";
import heroPhoto from "./assets/photo/hero.jpg";
import Sidebar from "./components/Sidebar";
import { useFeedTopUp } from "./hooks/useFeedTopUp";
import LoadingScreen from "./components/LoadingScreen";
import DashboardPage from "./pages/DashboardPage";
import ProductionPage from "./pages/ProductionPage";
import InventoryPage from "./pages/InventoryPage";
import InfrastructurePage from "./pages/InfrastructurePage";
import SalesPage from "./pages/SalesPage";
import AccountingPage from "./pages/AccountingPage";
import AvailabilityPage from "./pages/AvailabilityPage";
import NutritionPage from "./pages/NutritionPage";
import SuppliersPage from "./pages/SuppliersPage";
import LaborPage from "./pages/LaborPage";
import SettingsPage from "./pages/SettingsPage";
import WriteErrorBanner from "./components/WriteErrorBanner";
import ErrorBoundary from "./components/ErrorBoundary";

export type PageId =
  | "dashboard"
  | "production"
  | "inventory"
  | "infrastructure"
  | "availability"
  | "nutrition"
  | "sales"
  | "accounting"
  | "suppliers"
  | "labor"
  | "settings";

/**
 * Below Tailwind's `md`. Read synchronously on the first render: starting at
 * `false` and correcting in an effect meant a phone briefly laid itself out as
 * a desktop, and — worse — the sidebar's `useState(true)` default was read
 * during that frame, so the drawer opened over the content on every launch.
 */
const narrow = () => typeof window !== "undefined" && window.innerWidth < 768;

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(narrow);
  useEffect(() => {
    const check = () => setIsMobile(narrow());
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);
  return isMobile;
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState<PageId>("dashboard");
  // On a phone this is a drawer over the content, so it starts closed. On a
  // desktop it is furniture and starts open.
  const [sidebarOpen, setSidebarOpen] = useState(() => !narrow());
  // Three states, not two. With no stored preference the app follows the
  // operating system; once someone uses the toggle, that choice is theirs and
  // sticks — previously it was forgotten on reload and overwritten the next
  // time the OS switched at sunset.
  const [themeChoice, setThemeChoice] = useState<"system" | "light" | "dark">(() => {
    try {
      const stored = localStorage.getItem("dni_theme");
      if (stored === "light" || stored === "dark") return stored;
    } catch {
      // Private browsing and blocked site data both throw here.
    }
    return "system";
  });
  const [systemDark, setSystemDark] = useState(() =>
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
  const darkMode = themeChoice === "system" ? systemDark : themeChoice === "dark";

  const setDarkMode = (next: boolean) => {
    const choice = next ? "dark" : "light";
    setThemeChoice(choice);
    try {
      localStorage.setItem("dni_theme", choice);
    } catch {
      // Not being able to remember it is not a reason to refuse the change.
    }
  };
  const isMobile = useIsMobile();
  // Bring the stored sunlight up to date on launch, so the growth figures
  // stop falling back to clear-sky maths for the days nobody had the app open.
  useFeedTopUp();

  /**
   * Put the choice on the document, not only on a wrapper div.
   *
   * The class lived on one div inside the layout, which is enough for the
   * `dark:` variants underneath it and no use to anything that has to *ask* —
   * the 3D scene picks its own sky, ground and light colours in JavaScript,
   * and it was reading the root element, finding nothing, and drawing daylight
   * inside a dark app.
   */
  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  // Track the OS setting, but only act on it while nobody has chosen. This
  // listener used to call setDarkMode directly, which threw away an explicit
  // choice the moment the system theme changed.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const handleNavigate = (page: PageId) => {
    setCurrentPage(page);
    if (isMobile) setSidebarOpen(false);
  };

  const renderPage = () => {
    switch (currentPage) {
      case "dashboard":
        return <DashboardPage />;
      case "production":
        return <ProductionPage />;
      case "inventory":
        return <InventoryPage />;
      case "infrastructure":
        return <InfrastructurePage />;
      case "availability":
        return <AvailabilityPage />;
      case "nutrition":
        return <NutritionPage />;
      case "sales":
        return <SalesPage />;
      case "accounting":
        return <AccountingPage />;
      case "suppliers":
        return <SuppliersPage />;
      case "labor":
        return <LaborPage />;
      case "settings":
        return <SettingsPage />;
    }
  };

  return (
    <>
      <AnimatePresence>
        {loading && <LoadingScreen onComplete={() => setLoading(false)} />}
      </AnimatePresence>

      {!loading && (
        <div className={`flex h-screen overflow-hidden ${darkMode ? "dark" : ""}`}>
          {isMobile && (
            <>
              <AnimatePresence>
                {sidebarOpen && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setSidebarOpen(false)}
                    className="fixed inset-0 bg-navy-950/50 backdrop-blur-sm z-40"
                  />
                )}
              </AnimatePresence>
              <div className={`fixed inset-y-0 left-0 z-50 transition-transform duration-200 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
                <Sidebar
                  currentPage={currentPage}
                  onNavigate={handleNavigate}
                  open={true}
                  onToggle={() => setSidebarOpen(false)}
                  darkMode={darkMode}
                  onToggleDark={() => setDarkMode(!darkMode)}
                />
              </div>
            </>
          )}

          {!isMobile && (
            <Sidebar
              currentPage={currentPage}
              onNavigate={handleNavigate}
              open={sidebarOpen}
              onToggle={() => setSidebarOpen(!sidebarOpen)}
              darkMode={darkMode}
              onToggleDark={() => setDarkMode(!darkMode)}
            />
          )}

          <main
            className="app-backdrop flex-1 overflow-hidden relative"
            style={{ "--app-photo": `url(${heroPhoto})` } as React.CSSProperties}
          >
            {isMobile && (
              // Pages reserve this corner with `pl-12 md:pl-0` on their header
              // rule; without that the button landed on top of the page icon.
              <div className="absolute top-5 left-5 z-30">
                <button
                  onClick={() => setSidebarOpen(true)}
                  aria-label="Open menu"
                  className="p-2 rounded-lg bg-navy-800 text-lime-400 shadow-lg cursor-pointer
                             focus:outline-none focus-visible:ring-2 focus-visible:ring-lime-400/40"
                >
                  <Menu className="w-[18px] h-[18px]" />
                </button>
              </div>
            )}
            {/* Transparent, so the backdrop shows through and the cards on it
                are glass over something rather than white over white. */}
            <div className="h-full overflow-auto main-content bg-transparent">
              <ErrorBoundary key={currentPage}>
                <AnimatePresence mode="wait">{renderPage()}</AnimatePresence>
              </ErrorBoundary>
            </div>
          </main>
          {/* Says so when a record did not reach Dataverse. */}
          <WriteErrorBanner />
        </div>
      )}
    </>
  );
}
