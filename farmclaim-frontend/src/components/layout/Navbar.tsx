"use client";

import { useEffect, useState, useRef } from "react";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
  SheetHeader,
} from "@/components/ui/sheet";
import { Leaf, Menu, LogOut, LayoutDashboard, Shield, ArrowRight, ChevronDown, User } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const navLinks = [
  { href: "#features", label: "Features" },
  { href: "#how", label: "How it works" },
  { href: "#plans", label: "Insurance Plans" },
  { href: "#testimonials", label: "Testimonials" },
  { href: "#faq", label: "FAQ" },
];

export function Navbar() {
  const navigate = useApp((s) => s.navigate);
  const user = useApp((s) => s.user);
  const logout = useApp((s) => s.logout);
  const route = useApp((s) => s.route);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout>>(null);

  // With hash-based routing, raw href="#features" would be parsed as a route → 404.
  // Instead: navigate home first (if needed), then smooth-scroll to the section.
  const scrollToSection = (id: string) => {
    const doScroll = () =>
      document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });
    if (route.path !== "/" && route.path !== "") {
      navigate("/");
      scrollTimerRef.current = setTimeout(doScroll, 100); // wait for landing page to mount
    } else {
      doScroll();
    }
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    };
  }, []);

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        scrolled ? "py-2" : "py-4"
      )}
    >
      <div className="container mx-auto px-4">
        <div
          className={cn(
            "flex items-center justify-between rounded-2xl px-4 py-2.5 transition-all duration-300",
            scrolled ? "glass shadow-lg shadow-emerald-900/5" : "bg-transparent"
          )}
        >
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2.5 group"
          >
            <div className="relative h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-600 to-green-700 grid place-items-center shadow-md shadow-emerald-600/20 transition-transform group-hover:scale-105">
              <Leaf className="h-5 w-5 text-white" strokeWidth={2.5} />
              <div className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-amber-400 ring-2 ring-white" />
            </div>
            <div className="flex flex-col items-start leading-none">
              <span className={cn("font-serif text-lg font-semibold transition-colors duration-300", scrolled ? "text-foreground" : "text-white")}>
                FarmClaim
              </span>
              <span className={cn("text-[10px] uppercase tracking-widest transition-colors duration-300", scrolled ? "text-muted-foreground" : "text-white/70")}>
                AI Crop Insurance
              </span>
            </div>
          </button>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => (
              <button
                key={link.href}
                onClick={() => scrollToSection(link.href)}
                className={cn(
                  "px-3 py-2 text-sm font-medium rounded-lg transition-colors",
                  scrolled
                    ? "text-muted-foreground hover:text-foreground hover:bg-foreground/5"
                    : "text-white/70 hover:text-white hover:bg-white/10"
                )}
              >
                {link.label}
              </button>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-2">
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="flex items-center gap-2 pl-1.5 pr-2 rounded-full hover:bg-foreground/5"
                  >
                    <Avatar className="h-7 w-7 bg-gradient-to-br from-emerald-500 to-green-700 text-white">
                      <AvatarFallback className="bg-transparent text-white text-[10px] font-bold">
                        {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium hidden sm:inline">
                      {user.firstName}
                    </span>
                    <ChevronDown className="h-3 w-3 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel className="font-normal">
                    <div className="text-sm font-semibold">{user.firstName} {user.lastName}</div>
                    <div className="text-xs text-muted-foreground">{user.email}</div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate(user.role === "Admin" ? "/admin" : "/dashboard")}>
                    {user.role === "Admin" ? (
                      <Shield className="h-4 w-4 mr-2" />
                    ) : (
                      <LayoutDashboard className="h-4 w-4 mr-2" />
                    )}
                    {user.role === "Admin" ? "Admin Console" : "Dashboard"}
                  </DropdownMenuItem>
                  {user.role !== "Admin" && (
                    <DropdownMenuItem onClick={() => navigate("/dashboard/profile")}>
                      <User className="h-4 w-4 mr-2" />
                      Profile
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} className="text-rose-600">
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Button
                  variant="ghost"
                  onClick={() => navigate("/login")}
                  className={cn("transition-colors duration-300", scrolled ? "text-foreground" : "text-white hover:bg-white/10")}
                >
                  Sign in
                </Button>
                <Button
                  onClick={() => navigate("/signup")}
                  className={cn(
                    "gap-1.5 shadow-md transition-all duration-300",
                    scrolled
                      ? "bg-emerald-700 hover:bg-emerald-800 text-white shadow-emerald-700/20"
                      : "bg-white text-emerald-800 hover:bg-white/90 shadow-black/20"
                  )}
                >
                  Protect Your Farm
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>

          {/* Mobile menu */}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent className="w-[280px]">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-emerald-600 to-green-700 grid place-items-center">
                    <Leaf className="h-4 w-4 text-white" />
                  </div>
                  FarmClaim
                </SheetTitle>
              </SheetHeader>
              <div className="mt-6 flex flex-col gap-1">
                {navLinks.map((link) => (
                  <button
                    key={link.href}
                    onClick={() => { setOpen(false); scrollToSection(link.href); }}
                    className="px-3 py-2.5 text-sm font-medium text-foreground hover:bg-foreground/5 rounded-lg"
                  >
                    {link.label}
                  </button>
                ))}
                <div className="h-px bg-border my-2" />
                {user ? (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setOpen(false);
                        navigate(
                          user.role === "Admin" ? "/admin" : "/dashboard"
                        );
                      }}
                      className="justify-start"
                    >
                      {user.role === "Admin" ? "Admin Console" : "Dashboard"}
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setOpen(false);
                        logout();
                      }}
                      className="justify-start text-rose-600"
                    >
                      Sign out
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setOpen(false);
                        navigate("/login");
                      }}
                    >
                      Sign in
                    </Button>
                    <Button
                      onClick={() => {
                        setOpen(false);
                        navigate("/signup");
                      }}
                      className="bg-emerald-700 hover:bg-emerald-800 text-white"
                    >
                      Protect Your Farm
                    </Button>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
