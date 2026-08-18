"use client";

import { Leaf } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useApp } from "@/lib/store";

export function Footer() {
  const navigate = useApp((s) => s.navigate);

  return (
    <footer className="bg-emerald-950 text-emerald-100/70 pt-16 pb-8 mt-auto">
      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-4 gap-10 pb-10">
          {/* Brand */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 grid place-items-center">
                <Leaf className="h-5 w-5 text-white" />
              </div>
              <span className="font-serif text-xl font-semibold text-white">
                FarmClaim
              </span>
            </div>
            <p className="text-sm max-w-sm leading-relaxed">
              AI-powered crop insurance for India&apos;s farmers. Built with
              satellite data, ML and a whole lot of respect for the people who
              feed us.
            </p>
            <div className="flex gap-3 mt-5">
              <Badge
                variant="outline"
                className="bg-emerald-900/50 text-emerald-200 border-emerald-700"
              >
                Farmer-first
              </Badge>
              <Badge
                variant="outline"
                className="bg-emerald-900/50 text-emerald-200 border-emerald-700"
              >
                AI-powered
              </Badge>
            </div>
          </div>

          {/* Links */}
          {[
            {
              title: "Product",
              links: [
                { label: "Features", href: "#features" },
                { label: "Insurance Plans", href: "#plans" },
                { label: "How it works", href: "#how" },
                { label: "FAQ", href: "#faq" },
              ],
            },
            {
              title: "Account",
              links: [
                { label: "Sign up", href: "/signup" },
                { label: "Sign in", href: "/login" },
              ],
            },
          ].map((col) => (
            <div key={col.title}>
              <h4 className="text-white font-semibold mb-4 text-sm">
                {col.title}
              </h4>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <button
                      onClick={() => {
                        if (link.href.startsWith("#")) {
                          document
                            .querySelector(link.href)
                            ?.scrollIntoView({ behavior: "smooth" });
                        } else {
                          navigate(link.href);
                        }
                      }}
                      className="text-sm hover:text-white transition-colors text-left"
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="border-t border-emerald-800 pt-6 text-xs flex flex-col sm:flex-row justify-between gap-4">
          <div>
            © {new Date().getFullYear()} FarmClaim Insurance Technologies Pvt.
            Ltd.
          </div>
          <div className="flex gap-4">
            <button className="hover:text-white transition-colors">
              Privacy Policy
            </button>
            <button className="hover:text-white transition-colors">
              Terms of Service
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
