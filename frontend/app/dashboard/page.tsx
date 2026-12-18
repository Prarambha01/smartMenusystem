
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import API_URL from "../lib/api";

type MenuItem = {
  id: number;
  name: string;
  category: string;
  price: number;
  available: boolean;
};

export default function Dashboard() {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch menu items from FastAPI
  useEffect(() => {
    const fetchMenuItems = async () => {
      try {
        const token = localStorage.getItem("access_token");

        if (!token) {
          setError("Authentication required. Please log in again.");
          setLoading(false);
          return;
        }

        const response = await fetch(
          `${API_URL}/menu-items`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch menu items.");
        }

        const data = await response.json();

        const formattedItems: MenuItem[] = data.map((item: any) => ({
          id: item.id,
          name: item.name,
          category:
            typeof item.category === "object"
              ? item.category?.name || "Uncategorized"
              : item.category || item.category_name || "Uncategorized",
          price: Number(item.price),
          available: item.is_available ?? item.available ?? false,
        }));

        setMenuItems(formattedItems);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchMenuItems();
  }, []);

  const totalItems = menuItems.length;

  const availableItems = menuItems.filter(
    (item) => item.available
  ).length;

  const unavailableItems = totalItems - availableItems;

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">

    <main className="p-5 md:p-10">

        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Dashboard</h2>
            <p className="mt-1 text-sm text-gray-500">
              Manage your restaurant's digital menu.
            </p>
          </div>

          <Link
            href="/dashboard/menu"
            className="rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-orange-700"
          >
            + Add Menu Item
          </Link>
        </header>

        {/* Statistics */}
        <section className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-3">

          <div className="rounded-2xl border border-gray-200 bg-white p-6">
            <p className="text-sm text-gray-500">
              Total Menu Items
            </p>
            <h3 className="mt-3 text-3xl font-bold">
              {loading ? "..." : totalItems}
            </h3>
            <p className="mt-2 text-xs text-gray-400">
              All listed dishes
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6">
            <p className="text-sm text-gray-500">
              Available Items
            </p>
            <h3 className="mt-3 text-3xl font-bold text-green-600">
              {loading ? "..." : availableItems}
            </h3>
            <p className="mt-2 text-xs text-gray-400">
              Currently on the menu
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6">
            <p className="text-sm text-gray-500">
              Unavailable Items
            </p>
            <h3 className="mt-3 text-3xl font-bold text-red-500">
              {loading ? "..." : unavailableItems}
            </h3>
            <p className="mt-2 text-xs text-gray-400">
              Currently unavailable
            </p>
          </div>

        </section>

        {/* Menu Table */}
        <section className="mt-10 overflow-hidden rounded-2xl border border-gray-200 bg-white">

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-6">
            <div>
              <h3 className="text-lg font-bold">
                Recent Menu Items
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Your latest food items and availability.
              </p>
            </div>

            <Link
              href="/dashboard/menu"
              className="text-sm font-semibold text-orange-600 hover:text-orange-700"
            >
              View all →
            </Link>
          </div>

          {loading ? (
            <div className="p-10 text-center text-gray-500">
              Loading menu items...
            </div>
          ) : error ? (
            <div className="p-10 text-center text-red-500">
              {error}
            </div>
          ) : menuItems.length === 0 ? (
            <div className="p-10 text-center text-gray-500">
              No menu items found. Add your first dish!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">

                <thead className="bg-gray-50 text-gray-500">
                  <tr>
                    <th className="px-6 py-4 font-medium">
                      Food Name
                    </th>
                    <th className="px-6 py-4 font-medium">
                      Category
                    </th>
                    <th className="px-6 py-4 font-medium">
                      Price
                    </th>
                    <th className="px-6 py-4 font-medium">
                      Availability
                    </th>
                    <th className="px-6 py-4 font-medium">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {menuItems.slice(0, 5).map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">

                      <td className="px-6 py-5 font-semibold">
                        {item.name}
                      </td>

                      <td className="px-6 py-5 text-gray-500">
                        {item.category}
                      </td>

                      <td className="px-6 py-5 font-medium">
                        Rs. {item.price}
                      </td>

                      <td className="px-6 py-5">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            item.available
                              ? "bg-green-50 text-green-700"
                              : "bg-red-50 text-red-600"
                          }`}
                        >
                          {item.available
                            ? "Available"
                            : "Unavailable"}
                        </span>
                      </td>

                      <td className="px-6 py-5">
                        <Link
                          href="/dashboard/menu"
                          className="font-medium text-orange-600 hover:text-orange-800"
                        >
                          Manage
                        </Link>
                      </td>

                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}
        </section>

        {/* QR Code Section */}
        <section className="mt-8 flex flex-col items-start justify-between gap-5 rounded-2xl bg-orange-600 p-7 text-white sm:flex-row sm:items-center">
          <div>
            <h3 className="text-xl font-bold">
              Your Digital Menu
            </h3>
            <p className="mt-2 text-sm text-orange-100">
              Let customers scan your QR code and explore your menu.
            </p>
          </div>

          <Link
            href="/dashboard/qr"
            className="rounded-xl bg-white px-5 py-3 text-sm font-semibold text-orange-600 hover:bg-orange-50"
          >
            Manage QR Code →
          </Link>
        </section>

      </main>
    </div>
  );
}
