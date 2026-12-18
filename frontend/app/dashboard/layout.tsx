
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: "⌂" },
  { name: "Menu Items", href: "/dashboard/menu", icon: "☷" },
  { name: "Categories", href: "/dashboard/categories", icon: "▦" },
  { name: "QR Code", href: "/dashboard/qr", icon: "▧" },
  { name: "Settings", href: "/dashboard/settings", icon: "⚙" },
];

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [authStatus, setAuthStatus] = useState<
    "checking" | "authorized" | "error"
  >("checking");

  // Verify login using the existing FastAPI endpoint
  useEffect(() => {
    const verifyLogin = async () => {
      const token = localStorage.getItem("access_token");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        const response = await fetch(`${API_URL}/profile`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          localStorage.removeItem("access_token");
          router.replace("/login");
          return;
        }

        setAuthStatus("authorized");
      } catch (error) {
        console.error("Authentication verification failed:", error);
        setAuthStatus("error");
      }
    };

    verifyLogin();
  }, [router]);

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("access_token");
    router.replace("/login");
  };

  // Don't show dashboard before authentication is verified
  if (authStatus === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-sm font-medium text-gray-500">
          Checking authentication...
        </p>
      </div>
    );
  }

  if (authStatus === "error") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-50">
        <p className="text-gray-700">
          Unable to verify your login. Please check your backend connection.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="rounded-lg bg-orange-600 px-5 py-2 text-white hover:bg-orange-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Sidebar */}
      <aside className="fixed left-0 top-0 z-40 hidden h-screen w-64 border-r border-gray-200 bg-white p-6 shadow-sm md:block">

        {/* Logo */}
        <Link href="/dashboard">
          <h1 className="text-2xl font-bold tracking-tight text-orange-600">
            SmartMenu<span className="text-gray-900">.</span>
          </h1>
        </Link>

        <p className="mt-2 text-xs font-semibold tracking-widest text-gray-500">
          RESTAURANT DASHBOARD
        </p>

        {/* Navigation */}
        <nav className="mt-10 space-y-2">
          {navigation.map((item) => {
            const isActive =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? "bg-orange-50 text-orange-600"
                    : "text-gray-700 hover:bg-gray-100 hover:text-orange-600"
                }`}
              >
                <span className="text-lg">{item.icon}</span>
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Section */}
        <div className="absolute bottom-6 left-6 right-6">

          <div className="mb-5 border-t border-gray-200 pt-5">
            <p className="text-sm font-semibold text-gray-800">
              Restaurant Admin
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Manage your digital menu
            </p>
          </div>

          {/* Logout */}
          <button
            onClick={handleLogout}
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-left text-sm font-semibold text-gray-700 transition hover:bg-red-50 hover:text-red-600"
          >
            ↪ Logout
          </button>

        </div>
      </aside>

      {/* Main Content */}
      <main className="min-h-screen p-5 md:ml-64 md:p-10">
        {children}
      </main>

    </div>
  );
}
