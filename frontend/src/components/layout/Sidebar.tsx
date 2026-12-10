import { useState } from "react";
import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { NavLink } from "react-router-dom";
import dswdLogo from "@/assets/images/DSWD-logo.png";
import type { NavItem } from "@/components/layout/navItems";
import { cn } from "@/lib/utils";

interface SidebarProps {
  items: NavItem[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function SidebarContent({
  items,
  onNavigate,
  collapsed = false,
  onToggleCollapse,
}: {
  items: NavItem[];
  onNavigate?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}) {
  return (
    <div className="flex h-full flex-col bg-sidebar">
      <div
        className={cn(
          "flex min-h-14 items-center justify-center border-b border-sidebar-border/80 py-3.5",
          collapsed ? "px-2.5" : "px-5",
        )}
      >
        <img
          src={collapsed ? "/favicon.png" : dswdLogo}
          alt="DSWD"
          className={
            collapsed ? "size-8 object-contain" : "h-10 w-auto object-contain"
          }
        />
      </div>

      <nav
        aria-label="Primary navigation"
        className="flex-1 px-2.5 pt-7 pb-2.5"
      >
        <div
          className={cn(
            "mb-4 flex items-center",
            collapsed ? "justify-center" : "justify-between px-1",
          )}
        >
          {!collapsed && (
            <div className="flex min-w-0 items-center gap-1.5">
              <p className="truncate text-[10px] font-semibold uppercase tracking-[0.08em] text-primary">
                Navigation Menu
              </p>
            </div>
          )}
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="inline-flex size-6 shrink-0 items-center justify-center rounded-md border border-border/80 bg-card text-muted-foreground shadow-2xs transition-all duration-150 hover:scale-105 hover:border-primary/35 hover:bg-accent/65 hover:text-primary active:scale-95"
            >
              {collapsed ? (
                <PanelLeftOpen className="size-3.5" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="size-3.5" aria-hidden="true" />
              )}
            </button>
          )}
        </div>

        <div className="space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                title={collapsed ? item.label : undefined}
                aria-label={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    "group flex items-center rounded-lg border py-1.5 text-[12px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                    collapsed ? "justify-center px-0" : "gap-2.5 px-2.5",
                    isActive
                      ? "border-primary/20 bg-accent font-semibold text-primary"
                      : "border-transparent font-medium text-sidebar-foreground hover:bg-slate-100/80 hover:text-foreground",
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={cn(
                        "size-4 shrink-0 transition-colors duration-150",
                        isActive
                          ? "text-primary"
                          : "text-slate-500 group-hover:text-foreground",
                      )}
                      strokeWidth={isActive ? 2.1 : 1.75}
                      aria-hidden="true"
                    />
                    {!collapsed && (
                      <span className="truncate tracking-[-0.01em]">
                        {item.label}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export function Sidebar({ items, mobileOpen, onCloseMobile }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <>
      <aside
        className={cn(
          "relative z-20 hidden shrink-0 border-r border-sidebar-border bg-sidebar transition-[width] duration-200 lg:block",
          collapsed ? "w-[58px]" : "w-52",
        )}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent
            items={items}
            collapsed={collapsed}
            onToggleCollapse={() => setCollapsed((prev) => !prev)}
          />
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/35 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-56 max-w-[80vw] flex-col border-r-2 border-sidebar-border bg-sidebar shadow-xl">
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="absolute top-3.5 right-3 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" />
            </button>
            <SidebarContent items={items} onNavigate={onCloseMobile} />
          </aside>
        </div>
      )}
    </>
  );
}
