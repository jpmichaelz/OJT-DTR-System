import { useState } from "react";
import { ChevronDown, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { NavLink, matchPath, useLocation, useNavigate } from "react-router-dom";
import dswdHorizontalLogo from "@/assets/dswd-ojt-dtr-horizontal-logo.svg";
import dswdSquareLogo from "@/assets/dswd-ojt-dtr-logo.svg";
import {
  isNavGroup,
  type NavGroupItem,
  type NavItem,
} from "@/components/layout/navItems";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface SidebarProps {
  items: NavItem[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

/* Checks whether any child route inside a nav group matches the current path */
function isGroupActive(group: NavGroupItem, pathname: string): boolean {
  return group.children.some((child) =>
    Boolean(matchPath({ path: child.to, end: child.end ?? false }, pathname)),
  );
}

/* Renders an expandable nav group in expanded sidebar or a flyout popover when collapsed */
function SidebarNavGroup({
  item,
  collapsed,
  isOpen,
  hasActiveChild,
  pathname,
  onToggle,
  onNavigate,
}: {
  item: NavGroupItem;
  collapsed: boolean;
  isOpen: boolean;
  hasActiveChild: boolean;
  pathname: string;
  onToggle: () => void;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  const navigate = useNavigate();

  /* Collapsed desktop rail: open sub-items in a right-aligned flyout menu */
  if (collapsed) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          title={item.label}
          aria-label={item.label}
          className={cn(
            "group flex w-full cursor-pointer items-center justify-center rounded-lg border py-1.5 text-[12px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
            hasActiveChild
              ? "border-primary/20 bg-accent font-semibold text-primary"
              : "border-transparent font-medium text-sidebar-foreground hover:bg-slate-100/80 hover:text-foreground",
          )}
        >
          <Icon
            className={cn(
              "size-4 shrink-0 transition-colors duration-150",
              hasActiveChild
                ? "text-primary"
                : "text-slate-500 group-hover:text-foreground",
            )}
            strokeWidth={hasActiveChild ? 2.1 : 1.75}
            aria-hidden="true"
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent side="right" align="start" sideOffset={10}>
          <DropdownMenuGroup>
            <DropdownMenuLabel>{item.label}</DropdownMenuLabel>
            {item.children.map((child) => {
              const childActive = Boolean(
                matchPath({ path: child.to, end: child.end ?? false }, pathname),
              );
              return (
                <DropdownMenuItem
                  key={child.to}
                  onClick={() => {
                    navigate(child.to);
                    onNavigate?.();
                  }}
                  className={cn(
                    childActive && "bg-accent font-semibold text-primary",
                  )}
                >
                  {child.label}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  /* Expanded desktop or mobile drawer: accordion toggle with nested sub-links */
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className={cn(
          "group flex w-full cursor-pointer items-center gap-2.5 rounded-lg border px-2.5 py-1.5 text-[12px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
          hasActiveChild
            ? "border-primary/15 bg-accent/60 font-semibold text-primary"
            : "border-transparent font-medium text-sidebar-foreground hover:bg-slate-100/80 hover:text-foreground",
        )}
      >
        <Icon
          className={cn(
            "size-4 shrink-0 transition-colors duration-150",
            hasActiveChild
              ? "text-primary"
              : "text-slate-500 group-hover:text-foreground",
          )}
          strokeWidth={hasActiveChild ? 2.1 : 1.75}
          aria-hidden="true"
        />
        <span className="flex-1 truncate text-left tracking-[-0.01em]">
          {item.label}
        </span>
        <ChevronDown
          className={cn(
            "size-3.5 shrink-0 text-slate-400 transition-transform duration-150 group-hover:text-foreground",
            isOpen && "rotate-180",
            hasActiveChild && "text-primary/80",
          )}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div className="mt-1 ml-4 space-y-0.5 border-l border-sidebar-border/80 pl-2.5">
          {item.children.map((child) => (
            <NavLink
              key={child.to}
              to={child.to}
              end={child.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  "block cursor-pointer truncate rounded-md px-2 py-1 text-[12px] tracking-[-0.01em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                  isActive
                    ? "bg-accent font-semibold text-primary"
                    : "font-medium text-sidebar-foreground/85 hover:bg-slate-100/80 hover:text-foreground",
                )
              }
            >
              {child.label}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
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
  const { pathname } = useLocation();
  const [openOverrides, setOpenOverrides] = useState<Record<string, boolean>>(
    {},
  );

  /* Toggles a single nav group while preserving auto-open for active routes */
  const toggleGroup = (label: string, currentlyOpen: boolean) => {
    setOpenOverrides((prev) => ({ ...prev, [label]: !currentlyOpen }));
  };

  return (
    <div className="flex h-full flex-col bg-sidebar">
      <div
        className={cn(
          "flex min-h-14 items-center justify-center border-b border-sidebar-border/80 py-3.5",
          collapsed ? "px-2.5" : "px-5",
        )}
      >
        <img
          src={collapsed ? dswdSquareLogo : dswdHorizontalLogo}
          alt="DSWD"
          className={
            collapsed
              ? "size-9 object-contain"
              : "h-12 w-auto max-w-full object-contain"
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
              className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border/80 bg-card text-muted-foreground shadow-2xs transition-all duration-150 hover:scale-105 hover:border-primary/35 hover:bg-accent/65 hover:text-primary active:scale-95"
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
            if (isNavGroup(item)) {
              const hasActiveChild = isGroupActive(item, pathname);
              const isOpen = openOverrides[item.label] ?? hasActiveChild;

              return (
                <SidebarNavGroup
                  key={item.label}
                  item={item}
                  collapsed={collapsed}
                  isOpen={isOpen}
                  hasActiveChild={hasActiveChild}
                  pathname={pathname}
                  onToggle={() => toggleGroup(item.label, isOpen)}
                  onNavigate={onNavigate}
                />
              );
            }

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
                    "group flex cursor-pointer items-center rounded-lg border py-1.5 text-[12px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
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
              className="absolute top-3.5 right-3 cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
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
