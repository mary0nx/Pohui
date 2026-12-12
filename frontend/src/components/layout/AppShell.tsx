import { useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Home, House, User, Wallet } from "lucide-react";
import { useCallback, useEffect } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router";

import { useAiEnabled } from "@/app/session";
import { useI18n } from "@/i18n";
import { PullToRefresh } from "@/components/PullToRefresh";
import { newVersionAvailable } from "@/lib/appVersion";
import { useAppBadge } from "@/lib/badge";
import { cn } from "@/lib/cn";
import { haptic, showBackButton } from "@/lib/telegram";

import { AiFab } from "./AiFab";
import { SeasonalLayer } from "./SeasonalLayer";

const TABS = [
  { to: "/", key: "nav.home", icon: Home, end: true },
  { to: "/finance", key: "nav.finance", icon: Wallet },
  { to: "/calendar", key: "nav.calendar", icon: CalendarDays },
  { to: "/home", key: "nav.household", icon: House },
  { to: "/profile", key: "nav.profile", icon: User },
] as const;

function parentOf(path: string): string | null {
  const parts = path.split("/").filter(Boolean);
  if (parts.length === 0) return null;
  if (parts.length === 1) return parts[0] === "assistant" ? "/" : null;
  return `/${parts.slice(0, -1).join("/")}`;
}

/** Shows the Telegram BackButton on nested screens. */
function useTelegramBack() {
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const parent = parentOf(location.pathname);
    if (!parent) return;
    return showBackButton(() => navigate(parent));
  }, [location.pathname, navigate]);
}

export function AppShell() {
  const { t } = useI18n();
  const location = useLocation();
  useTelegramBack();
  useAppBadge();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);
  const onAssistant = location.pathname.startsWith("/assistant");
  const showFab = useAiEnabled() && !onAssistant && !location.pathname.startsWith("/profile");
  // Pull down on any screen: a newer deployed version reloads the app, otherwise every query
  // on the screen is fetched again.
  const qc = useQueryClient();
  const refreshAll = useCallback(async () => {
    if (await newVersionAvailable()) {
      window.location.reload();
      return;
    }
    await qc.refetchQueries({ type: "active" });
  }, [qc]);
  const page = (
    <main
      className={cn("animate-page-in px-4", onAssistant ? "pb-0" : showFab ? "pb-nav-fab" : "pb-nav")} key={location.pathname.split("/")[1]}
      // --season-gap leaves room for a seasonal decoration above the title (0 when off).
      style={{ paddingTop: onAssistant ? "var(--safe-top)" : "calc(var(--safe-top) + var(--season-gap, 0px))" }}
    >
      <Outlet />
    </main>
  );
  return (
    <div className="mx-auto min-h-dvh w-full max-w-lg">
      {!onAssistant && <SeasonalLayer />}
      {/* The assistant chat scrolls on its own; every other screen refreshes with a pull. */}
      {onAssistant ? page : <PullToRefresh onRefresh={refreshAll}>{page}</PullToRefresh>}
      {showFab && <AiFab />}
      {!onAssistant && (
        <nav
          aria-label="Основная навигация"
          className="fixed inset-x-0 bottom-0 z-30 px-3"
          // The bar sits close to the bottom edge (just above the iPhone home indicator) and the
          // strip under it is filled with the page background, so no content shows through.
          style={{
            paddingBottom: "max(8px, calc(var(--safe-bottom) - 14px))",
            background: "linear-gradient(to bottom, transparent 0, transparent 26px, var(--bg) 26px)",
          }}
        >
          <ul className="mx-auto flex h-[var(--nav-height)] max-w-lg items-stretch justify-around rounded-[26px] bg-surface/95 px-1 shadow-sheet ring-1 ring-border/60 backdrop-blur-md">
            {TABS.map(({ to, key, icon: Icon, ...rest }) => (
              <li key={to} className="flex-1">
                <NavLink
                  to={to}
                  end={"end" in rest}
                  onClick={() => haptic("select")}
                  className={({ isActive }) =>
                    cn("press flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors duration-200", isActive ? "text-coral-ink" : "text-subtle hover:text-muted")
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={cn(
                          "flex h-8 w-12 items-center justify-center rounded-full transition-[background-color,transform] duration-300 ease-[var(--ease-spring)]",
                          isActive ? "scale-100 bg-peach" : "scale-90 bg-transparent",
                        )}
                      >
                        <Icon className={cn("size-[21px]", isActive && "nav-pop")} aria-hidden />
                      </span>
                      <span className="truncate">{t(key)}</span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
