"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Avatar as LegacyAvatar, AvatarFallback as LegacyAvatarFallback } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetHeader } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button as UiButton } from "@ui-sdk/react/button";
import { Avatar, AvatarFallback } from "@ui-sdk/react/avatar";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@ui-sdk/react/menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip";
import {
  Drawer,
  DrawerBackdrop,
  DrawerContent,
  DrawerTitle,
} from "@ui-sdk/react/drawer";
import { cn, initials } from "@/lib/utils";
import { useNotifications } from "@/lib/notifications";
import {
  Leaf,
  Menu as MenuIcon,
  LogOut,
  Bell,
  ExternalLink,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Cloud,
  Brain,
  House,
  ArrowUpRight,
} from "lucide-react";
import { GlobalSearch } from "./GlobalSearch";

export interface NavItem {
  label: string;
  path: string;
  icon: React.ElementType;
  badge?: number;
}

export function DashboardShell({
  navItems,
  brandLabel,
  brandSub,
  children,
  variant = "classic",
}: {
  navItems: NavItem[];
  brandLabel: string;
  brandSub: string;
  children: React.ReactNode;
  variant?: "classic" | "farmer" | "console";
}) {
  const { route, navigate } = useApp();
  const currentPath = route.path;

  // Auto-redirect to first nav item if route is the bare prefix
  useEffect(() => {
    if (currentPath === "/dashboard") {
      navigate("/dashboard/overview");
    } else if (currentPath === "/admin") {
      navigate("/admin/dashboard");
    }
  }, [currentPath, navigate]);

  if (variant === "farmer" || variant === "console") {
    return (
      <FarmerShell navItems={navItems} brandLabel={brandLabel} brandSub={brandSub}>
        {children}
      </FarmerShell>
    );
  }

  return (
    <ClassicShell navItems={navItems} brandLabel={brandLabel} brandSub={brandSub}>
      {children}
    </ClassicShell>
  );
}

function ClassicShell({
  navItems,
  brandLabel,
  brandSub,
  children,
}: {
  navItems: NavItem[];
  brandLabel: string;
  brandSub: string;
  children: React.ReactNode;
}) {
  const { user, logout, route, navigate } = useApp();
  const { notifications, unreadCount, markAsRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);

  const currentPath = route.path;
  const activeItem = navItems.find(
    (n) => currentPath === n.path || (n.path !== "/" && currentPath.startsWith(n.path))
  );

  return (
    <div className="min-h-screen flex bg-muted/30">
      {/* Sidebar — desktop */}
      <aside className="hidden lg:flex w-64 shrink-0 border-r bg-card flex-col fixed inset-y-0 left-0">
        <SidebarContent
          navItems={navItems}
          brandLabel={brandLabel}
          brandSub={brandSub}
          currentPath={currentPath}
          onNavigate={(p) => navigate(p)}
          user={user}
          onLogout={logout}
        />
      </aside>

      {/* Sidebar — mobile */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden fixed top-4 left-4 z-40 bg-card shadow-md h-10 w-10"
          >
            <MenuIcon className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-72 p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Navigation</SheetTitle>
          </SheetHeader>
          <SidebarContent
            navItems={navItems}
            brandLabel={brandLabel}
            brandSub={brandSub}
            currentPath={currentPath}
            onNavigate={(p) => {
              navigate(p);
              setOpen(false);
            }}
            user={user}
            onLogout={logout}
          />
        </SheetContent>
      </Sheet>

      {/* Main content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 glass border-b border-border/60">
          <div className="flex items-center gap-3 px-4 lg:px-8 py-3">
            <div className="lg:hidden w-10" />
            <div className="flex-1 max-w-md">
              <GlobalSearch />
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 h-4 w-4 rounded-full bg-rose-500 text-[10px] font-bold text-white grid place-items-center ring-2 ring-card">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80 max-h-96 overflow-y-auto">
                <DropdownMenuLabel className="flex items-center justify-between">
                  <span>Notifications</span>
                  {unreadCount > 0 && (
                    <button onClick={markAllRead} className="text-xs text-emerald-700 hover:text-emerald-800 font-medium">
                      Mark all read
                    </button>
                  )}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {notifications.length === 0 ? (
                  <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                    No notifications yet
                  </div>
                ) : (
                  notifications.slice(0, 20).map((n, i) => (
                    <DropdownMenuItem
                      key={`${n.claimId}-${n.timestamp}-${i}`}
                      onClick={() => markAsRead(i)}
                      className={cn(
                        "flex items-start gap-3 py-3 cursor-pointer",
                        !n.read && "bg-emerald-50/50"
                      )}
                    >
                      <div className="h-8 w-8 rounded-lg grid place-items-center shrink-0 mt-0.5">
                        {n.notificationType === "StatusChanged" && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                        {n.notificationType === "PolicyStatusChanged" && <CheckCircle2 className="h-4 w-4 text-blue-600" />}
                        {n.notificationType === "WeatherComplete" && <Cloud className="h-4 w-4 text-sky-600" />}
                        {n.notificationType === "AIComplete" && <Brain className="h-4 w-4 text-purple-600" />}
                        {n.notificationType === "PolicyExpiryReminder" && <AlertTriangle className="h-4 w-4 text-amber-600" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium leading-snug">{n.title}</div>
                        <div className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.message}</div>
                        <div className="text-[10px] text-muted-foreground mt-1">
                          {new Date(n.timestamp).toLocaleString()}
                        </div>
                      </div>
                      {!n.read && (
                        <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0 mt-2" />
                      )}
                    </DropdownMenuItem>
                  ))
                )}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/")}
              className="hidden sm:flex gap-2 text-muted-foreground"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Home
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={logout}
              title="Sign out"
              className="lg:hidden"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </header>

        {/* Breadcrumb */}
        <div className="px-4 lg:px-8 py-3 border-b bg-card/50">
          <div className="flex items-center gap-1.5 text-sm">
            <span className="text-muted-foreground">{brandLabel}</span>
            {activeItem && activeItem.path !== currentPath && (
              <>
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="font-medium text-foreground">
                  {activeItem.label}
                </span>
              </>
            )}
            {activeItem && activeItem.path === currentPath && (
              <span className="font-medium text-foreground">{activeItem.label}</span>
            )}
          </div>
        </div>

        <main className="flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

function SidebarContent({
  navItems,
  brandLabel,
  brandSub,
  currentPath,
  onNavigate,
  user,
  onLogout,
}: {
  navItems: NavItem[];
  brandLabel: string;
  brandSub: string;
  currentPath: string;
  onNavigate: (p: string) => void;
  user: ReturnType<typeof useApp.getState>["user"];
  onLogout: () => void;
}) {
  return (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="p-5 border-b">
        <button
          onClick={() => onNavigate("/")}
          className="flex items-center gap-2.5 group"
        >
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-600 to-green-700 grid place-items-center shadow-md shadow-emerald-600/20 transition-transform group-hover:scale-105">
            <Leaf className="h-5 w-5 text-white" strokeWidth={2.5} />
          </div>
          <div className="flex flex-col items-start leading-none">
            <span className="font-serif text-base font-semibold">{brandLabel}</span>
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
              {brandSub}
            </span>
          </div>
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {navItems.map((item) => {
          const isActive =
            currentPath === item.path ||
            (item.path !== "/" && currentPath.startsWith(item.path + "/"));
          return (
            <button
              key={item.path}
              onClick={() => onNavigate(item.path)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group",
                isActive
                  ? "bg-emerald-50 text-emerald-700 shadow-sm"
                  : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
              )}
            >
              <item.icon
                className={cn(
                  "h-4.5 w-4.5 transition-colors",
                  isActive ? "text-emerald-700" : "text-muted-foreground group-hover:text-foreground"
                )}
                style={{ width: "1.125rem", height: "1.125rem" }}
              />
              <span className="flex-1 text-left">{item.label}</span>
              {item.badge ? (
                <span className="text-[10px] font-semibold bg-rose-100 text-rose-700 rounded-full px-1.5 py-0.5 min-w-[18px] text-center">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* User card */}
      <div className="p-3 border-t">
        <button
          onClick={() => onNavigate(user?.role === "Admin" ? "/admin/profile" : "/dashboard/profile")}
          className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-foreground/5 transition-colors"
        >
          <LegacyAvatar className="h-9 w-9 bg-gradient-to-br from-emerald-500 to-green-700 text-white">
            <LegacyAvatarFallback className="bg-transparent text-white text-xs font-semibold">
              {initials(user?.firstName, user?.lastName)}
            </LegacyAvatarFallback>
          </LegacyAvatar>
          <div className="flex-1 text-left min-w-0">
            <div className="text-sm font-medium truncate">
              {user?.firstName} {user?.lastName}
            </div>
            <div className="text-xs text-muted-foreground truncate">{user?.email}</div>
          </div>
        </button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onLogout}
          className="w-full justify-start text-rose-600 hover:text-rose-700 hover:bg-rose-50 mt-1"
        >
          <LogOut className="h-4 w-4 mr-2" />
          Sign out
        </Button>
      </div>
    </div>
  );
}

function NotificationGlyph({ type }: { type: string }) {
  const cls = "h-4 w-4";
  if (type === "StatusChanged") return <CheckCircle2 className={cn(cls, "text-emerald-600")} aria-hidden="true" />;
  if (type === "PolicyStatusChanged") return <CheckCircle2 className={cn(cls, "text-blue-600")} aria-hidden="true" />;
  if (type === "WeatherComplete") return <Cloud className={cn(cls, "text-sky-600")} aria-hidden="true" />;
  if (type === "AIComplete") return <Brain className={cn(cls, "text-purple-600")} aria-hidden="true" />;
  if (type === "PolicyExpiryReminder") return <AlertTriangle className={cn(cls, "text-amber-600")} aria-hidden="true" />;
  return <Bell className={cn(cls, "text-black/45")} aria-hidden="true" />;
}

function FarmerShell({
  navItems,
  brandLabel,
  brandSub,
  children,
}: {
  navItems: NavItem[];
  brandLabel: string;
  brandSub: string;
  children: React.ReactNode;
}) {
  const { user, logout, route, navigate } = useApp();
  const { notifications, unreadCount, markAsRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);

  const currentPath = route.path;
  const fullName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Farmer";
  const roleLabel = user?.role === "Admin" ? "Administrator" : brandSub;
  const isAdmin = user?.role === "Admin";

  return (
    <div className="fc-console min-h-screen lg:p-4 xl:p-5">
      <a
        href="#fc-main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("fc-main")?.focus();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-emerald-700 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to content
      </a>
      <div className="mx-auto flex min-h-screen w-full max-w-[1480px] bg-white ring-1 ring-black/[0.04] lg:min-h-[calc(100vh-2.5rem)] lg:rounded-[2rem] lg:shadow-[0_30px_80px_-40px_rgba(12,60,40,0.35)]">
        {/* Sidebar — desktop */}
        <aside className="hidden w-[236px] shrink-0 flex-col overflow-y-auto border-r border-black/[0.05] px-4 py-6 lg:sticky lg:top-4 lg:flex lg:h-[calc(100vh-2rem)] lg:self-start xl:top-5 xl:h-[calc(100vh-2.5rem)]">
          <FarmerSidebar
            navItems={navItems}
            brandLabel={brandLabel}
            brandSub={brandSub}
            currentPath={currentPath}
            fullName={fullName}
            roleLabel={roleLabel}
            user={user}
            onNavigate={(p) => navigate(p)}
            onLogout={logout}
          />
        </aside>

        {/* Sidebar — mobile */}
        <Drawer side="left" open={open} onOpenChange={setOpen}>
          <DrawerBackdrop className="bg-black/30" />
          <DrawerContent className="w-[280px] max-w-[85vw] rounded-r-[1.6rem] bg-white p-5 shadow-2xl outline-none">
            <DrawerTitle className="sr-only">Navigation</DrawerTitle>
            <FarmerSidebar
              navItems={navItems}
              brandLabel={brandLabel}
              brandSub={brandSub}
              currentPath={currentPath}
              fullName={fullName}
              roleLabel={roleLabel}
              user={user}
              onNavigate={(p) => {
                navigate(p);
                setOpen(false);
              }}
              onLogout={logout}
            />
          </DrawerContent>
        </Drawer>

        {/* Main column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-black/[0.05] bg-white/90 px-4 pb-3 pt-4 backdrop-blur-xl lg:rounded-t-[2rem] lg:px-8 lg:pt-5">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                aria-label="Open navigation"
                aria-expanded={open}
                onClick={() => setOpen(true)}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-black/[0.04] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/50 lg:hidden"
              >
                <MenuIcon className="h-5 w-5" aria-hidden="true" />
              </button>
              <div className="min-w-0 flex-1 sm:max-w-md">
                <GlobalSearch />
              </div>

              <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1.5">
                <Tooltip>
                  <TooltipTrigger
                    aria-label="Go to home page"
                    onClick={() => navigate("/")}
                    className="hidden h-10 w-10 place-items-center rounded-full text-black/55 transition-colors hover:bg-black/[0.045] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/50 sm:grid"
                  >
                    <House className="h-[18px] w-[18px]" aria-hidden="true" />
                  </TooltipTrigger>
                  <TooltipContent
                    sideOffset={8}
                    className="rounded-lg bg-foreground px-2.5 py-1.5 text-xs font-medium text-white shadow-lg"
                  >
                    Home page
                  </TooltipContent>
                </Tooltip>

                <Menu>
                  <MenuTrigger
                    aria-label={
                      unreadCount > 0
                        ? `Notifications, ${unreadCount} unread`
                        : "Notifications"
                    }
                    className="relative grid h-10 w-10 place-items-center rounded-full text-black/55 transition-colors hover:bg-black/[0.045] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/50"
                  >
                    <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
                    {unreadCount > 0 && (
                      <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                  </MenuTrigger>
                  <MenuContent
                    align="end"
                    sideOffset={8}
                    className="z-50 max-h-[26rem] w-[min(22rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-black/5 bg-white p-2 shadow-xl shadow-emerald-950/10"
                  >
                    <div className="flex items-center justify-between px-3 pb-1.5 pt-1 text-xs font-semibold uppercase tracking-wider text-black/40">
                      <span>Notifications</span>
                      <span className="font-medium normal-case tracking-normal text-black/35">
                        {unreadCount} unread
                      </span>
                    </div>
                    <MenuSeparator className="my-1 h-px bg-black/5" />
                    {notifications.length === 0 ? (
                      <div className="px-3 py-8 text-center text-sm text-muted-foreground">
                        No notifications yet
                      </div>
                    ) : (
                      <>
                        {notifications.slice(0, 20).map((n, i) => (
                          <MenuItem
                            key={`${n.claimId}-${n.timestamp}-${i}`}
                            onSelect={() => {
                              markAsRead(i);
                              if (n.claimId) navigate(isAdmin ? "/admin/claims" : `/dashboard/claims/${n.claimId}`);
                            }}
                            className={cn(
                              "flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5 text-left outline-none data-highlighted:bg-emerald-50",
                              !n.read && "bg-emerald-50/50"
                            )}
                          >
                            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-black/[0.03]">
                              <NotificationGlyph type={n.notificationType} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-medium leading-snug">{n.title}</span>
                              <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">
                                {n.message}
                              </span>
                              <span className="mt-1 block text-[10px] text-muted-foreground">
                                {new Date(n.timestamp).toLocaleString()}
                              </span>
                            </span>
                            {!n.read && (
                              <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
                            )}
                          </MenuItem>
                        ))}
                        {unreadCount > 0 && (
                          <>
                            <MenuSeparator className="my-1 h-px bg-black/5" />
                            <MenuItem
                              onSelect={() => markAllRead()}
                              className="flex cursor-pointer items-center justify-center rounded-xl px-3 py-2 text-xs font-semibold text-emerald-700 outline-none data-highlighted:bg-emerald-50"
                            >
                              Mark all as read
                            </MenuItem>
                          </>
                        )}
                      </>
                    )}
                  </MenuContent>
                </Menu>

                {isAdmin ? (
                  <div className="flex items-center gap-2.5 p-1 pr-1 md:pr-3">
                    <Avatar className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-emerald-100 text-emerald-800">
                      <AvatarFallback className="flex h-full w-full items-center justify-center text-xs font-semibold">
                        {initials(user?.firstName, user?.lastName)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden md:block">
                      <span className="block text-xs font-semibold leading-tight">{fullName}</span>
                      <span className="block max-w-[160px] truncate text-[11px] leading-tight text-black/45">
                        {user?.email}
                      </span>
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate("/dashboard/profile")}
                    aria-label="Open your profile"
                    className="flex items-center gap-2.5 rounded-full p-1 pr-1 text-left transition-colors hover:bg-black/[0.035] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/50 md:pr-3"
                  >
                    <Avatar className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-emerald-100 text-emerald-800">
                      <AvatarFallback className="flex h-full w-full items-center justify-center text-xs font-semibold">
                        {initials(user?.firstName, user?.lastName)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden md:block">
                      <span className="block text-xs font-semibold leading-tight">{fullName}</span>
                      <span className="block max-w-[160px] truncate text-[11px] leading-tight text-black/45">
                        {user?.email}
                      </span>
                    </span>
                  </button>
                )}
              </div>
            </div>
          </header>

          <main
            id="fc-main"
            tabIndex={-1}
            className="flex-1 px-4 pb-12 pt-5 focus:outline-none lg:px-8"
          >
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

function FarmerSidebar({
  navItems,
  brandLabel,
  currentPath,
  fullName,
  roleLabel,
  user,
  onNavigate,
  onLogout,
}: {
  navItems: NavItem[];
  brandLabel: string;
  brandSub: string;
  currentPath: string;
  fullName: string;
  roleLabel: string;
  user: ReturnType<typeof useApp.getState>["user"];
  onNavigate: (p: string) => void;
  onLogout: () => void;
}) {
  const isAdmin = user?.role === "Admin";
  return (
    <div className="flex h-full min-h-0 flex-col">
      <button
        type="button"
        onClick={() => onNavigate("/")}
        className="flex items-center gap-2.5 rounded-xl px-1 py-1 text-left"
        aria-label={`${brandLabel} home`}
      >
        <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-700 text-white shadow-sm shadow-emerald-700/30">
          <Leaf className="h-[18px] w-[18px]" strokeWidth={2.4} aria-hidden="true" />
        </span>
        <span className="text-[17px] font-semibold tracking-tight text-foreground">
          {brandLabel}
        </span>
      </button>

      <p className="mb-2 mt-8 px-2 text-[11px] font-medium uppercase tracking-[0.16em] text-black/35">
        Menu
      </p>
      <nav aria-label={isAdmin ? "Admin console" : "Farmer console"} className="min-h-0 flex-1 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive =
            currentPath === item.path ||
            (item.path !== "/" && currentPath.startsWith(item.path + "/"));
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => onNavigate(item.path)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/50",
                isActive
                  ? "bg-emerald-700 font-medium text-white shadow-sm shadow-emerald-700/20"
                  : "text-black/55 hover:bg-black/[0.04] hover:text-foreground"
              )}
            >
              <item.icon
                className="h-[18px] w-[18px] shrink-0"
                aria-hidden="true"
              />
              <span className="flex-1 text-left">{item.label}</span>
              {item.badge ? (
                <span className="min-w-[18px] rounded-full bg-rose-100 px-1.5 py-0.5 text-center text-[10px] font-semibold text-rose-700">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      <div className="relative mt-4 overflow-hidden rounded-[1.4rem] bg-[#0c5038] p-4 text-white">
        <div
          className="absolute -right-6 -top-8 h-24 w-24 rounded-full bg-emerald-400/20 blur-2xl"
          aria-hidden="true"
        />
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-emerald-200/80">
          {isAdmin ? "Review queue" : "Crop cover"}
        </p>
        <p className="mt-1.5 text-sm font-medium leading-snug">
          {isAdmin
            ? "Review, approve and pay farmer claims from one place."
            : "Protect your harvest against weather and pests."}
        </p>
        <UiButton
          type="button"
          onClick={() => onNavigate(isAdmin ? "/admin/claims" : "/dashboard/claims/new")}
          className="mt-3.5 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-semibold text-[#0c5038] transition-colors hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          {isAdmin ? "Review claims" : "File a claim"}
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </UiButton>
      </div>

      <div className="mt-4 border-t border-black/[0.05] pt-3">
        {isAdmin ? (
          <div className="flex w-full items-center gap-3 rounded-2xl p-2">
            <Avatar className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-emerald-100 text-emerald-800">
              <AvatarFallback className="flex h-full w-full items-center justify-center text-xs font-semibold">
                {initials(user?.firstName, user?.lastName)}
              </AvatarFallback>
            </Avatar>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{fullName}</span>
              <span className="block truncate text-[11px] text-black/45">{roleLabel}</span>
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate("/dashboard/profile")}
            className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors hover:bg-black/[0.035] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/50"
          >
            <Avatar className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-emerald-100 text-emerald-800">
              <AvatarFallback className="flex h-full w-full items-center justify-center text-xs font-semibold">
                {initials(user?.firstName, user?.lastName)}
              </AvatarFallback>
            </Avatar>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{fullName}</span>
              <span className="block truncate text-[11px] text-black/45">{roleLabel}</span>
            </span>
          </button>
        )}
        <button
          type="button"
          onClick={onLogout}
          className="mt-1 flex w-full items-center gap-2.5 rounded-full px-3 py-2 text-xs font-medium text-black/50 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/50"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Sign out
        </button>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
      <div>
        <h1 className="font-serif text-2xl lg:text-3xl font-semibold tracking-tight">
          {title}
        </h1>
        {subtitle && <p className="text-muted-foreground mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}

export function CardStat({
  label,
  value,
  delta,
  icon: Icon,
  accent = "emerald",
}: {
  label: string;
  value: string | number;
  delta?: { value: string; up: boolean };
  icon: React.ElementType;
  accent?: "emerald" | "amber" | "rose" | "blue";
}) {
  const colors: Record<string, string> = {
    emerald: "bg-emerald-100 text-emerald-700",
    amber: "bg-amber-100 text-amber-700",
    rose: "bg-rose-100 text-rose-700",
    blue: "bg-blue-100 text-blue-700",
  };
  return (
    <div className="rounded-xl border bg-card p-5">
      <div className="flex items-start justify-between">
        <div className={cn("h-10 w-10 rounded-lg grid place-items-center", colors[accent])}>
          <Icon className="h-5 w-5" />
        </div>
        {delta && (
          <span
            className={cn(
              "text-xs font-semibold px-2 py-0.5 rounded-full",
              delta.up
                ? "bg-emerald-100 text-emerald-700"
                : "bg-rose-100 text-rose-700"
            )}
          >
            {delta.up ? "↑" : "↓"} {delta.value}
          </span>
        )}
      </div>
      <div className="mt-4">
        <div className="text-2xl lg:text-3xl font-bold font-serif tracking-tight">
          {value}
        </div>
        <div className="text-sm text-muted-foreground mt-0.5">{label}</div>
      </div>
    </div>
  );
}
