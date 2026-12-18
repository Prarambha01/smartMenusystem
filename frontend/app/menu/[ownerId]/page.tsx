
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL 

type MenuItem = {
  id: number;
  name: string;
  description: string | null;
  price: number;
  available: boolean;
};

type Category = {
  id: number;
  name: string;
  items: MenuItem[];
};

type RestaurantMenu = {
  restaurant_id: number;
  restaurant_name: string;
  categories: Category[];
};

export default function PublicMenuPage() {
  const params = useParams<{ ownerId: string }>();
  const ownerId = params.ownerId;

  const [menu, setMenu] = useState<RestaurantMenu | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchMenu() {
      if (!ownerId || !/^\d+$/.test(ownerId)) {
        setError("Invalid restaurant ID.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_URL}/public/menu/${ownerId}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error(`Unable to load menu (${response.status}).`);
        }

        const data: RestaurantMenu = await response.json();
        setMenu(data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchMenu();
    return () => controller.abort();
  }, [ownerId]);

  const categoryIcons = ["🍜", "🍛", "🥗", "🍗", "🍹", "🍰"];

  const filteredCategories = menu?.categories.map((category) => ({
    ...category,
    items: category.items.filter(
      (item) =>
        item.available &&
        (
          item.name.toLowerCase().includes(search.toLowerCase()) ||
          (item.description || "").toLowerCase().includes(search.toLowerCase())
        )
    ),
  }));

  if (loading) {
    return (
      <main className="min-h-screen bg-[#151515] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-yellow-500/20 border-t-yellow-400 rounded-full animate-spin mx-auto" />
          <p className="text-yellow-400 mt-5 tracking-widest uppercase text-xs">
            Preparing Menu
          </p>
        </div>
      </main>
    );
  }

  if (error || !menu) {
    return (
      <main className="min-h-screen bg-[#151515] flex items-center justify-center text-center px-6">
        <div>
          <p className="text-5xl mb-5">🍽️</p>
          <h1 className="text-3xl text-white font-bold">Menu Unavailable</h1>
          <p className="text-stone-400 mt-3">{error || "Restaurant not found."}</p>
        </div>
      </main>
    );
  }

  const totalItems = menu.categories.reduce(
    (total, category) =>
      total + category.items.filter((item) => item.available).length,
    0
  );

  return (
    <main className="min-h-screen bg-[#171717] text-white overflow-hidden">

      {/* Decorative background */}
      <div className="fixed top-0 right-0 w-72 h-72 bg-yellow-500/10 blur-[120px] rounded-full pointer-events-none" />

      {/* Header */}
      <header className="relative border-b border-white/10">
        <div className="max-w-6xl mx-auto px-6 py-12 sm:py-16">

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-8">

            <div>
              <p className="text-yellow-400 text-2xl sm:text-3xl italic font-serif">
                Welcome to
              </p>

              <h1 className="text-4xl sm:text-6xl font-black uppercase tracking-tight mt-2">
                {menu.restaurant_name}
              </h1>

              <div className="h-1 w-28 bg-yellow-400 mt-4" />

              <p className="text-stone-400 mt-4 tracking-widest uppercase text-xs">
                Delicious food. Unforgettable taste.
              </p>
            </div>

            <div className="sm:text-right">
              <p className="text-yellow-400 font-black text-5xl">
                {totalItems}
              </p>
              <p className="text-stone-400 text-xs uppercase tracking-[0.2em] mt-2">
                Available dishes
              </p>
            </div>

          </div>
        </div>
      </header>

      {/* Menu */}
      <section className="relative max-w-6xl mx-auto px-6 py-12 sm:py-16">

        {/* Menu heading */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">

          <div>
            <p className="text-yellow-400 uppercase tracking-[0.3em] text-xs font-bold">
              Freshly prepared for you
            </p>

            <h2 className="text-4xl sm:text-5xl font-black uppercase mt-3">
              Food <span className="text-yellow-400">Menu</span>
            </h2>

            <div className="w-32 h-1 bg-yellow-400 mt-4" />
          </div>

          {/* Search */}
          <div className="w-full sm:max-w-xs">
            <input
              type="text"
              placeholder="Search food..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#242424] border border-white/15 px-5 py-4 text-white rounded-lg outline-none focus:border-yellow-400 placeholder:text-stone-500 transition"
            />
          </div>
        </div>

        {/* Categories */}
        {menu.categories.length === 0 ? (
          <div className="text-center py-20 border border-white/10 rounded-xl">
            <p className="text-5xl mb-5">🍜</p>
            <h3 className="text-2xl font-bold uppercase">
              Menu Coming Soon
            </h3>
            <p className="text-stone-400 mt-3">
              Our restaurant is preparing something delicious.
            </p>
          </div>
        ) : (
          <div className="space-y-16">

            {filteredCategories?.map((category, index) => {
              if (category.items.length === 0) return null;

              return (
                <section
                  key={category.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12"
                >

                  {/* Category visual */}
                  <div className="md:col-span-4 flex items-center">
                    <div className="relative w-full min-h-44 md:min-h-64 bg-[#222] border border-white/10 rounded-xl overflow-hidden flex items-center justify-center">

                      <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full border-[20px] border-yellow-400/10" />

                      <div className="absolute -left-10 -bottom-10 w-36 h-36 rounded-full border-[15px] border-orange-500/10" />

                      <div className="relative text-center">
                        <span className="text-6xl sm:text-7xl">
                          {categoryIcons[index % categoryIcons.length]}
                        </span>

                        <p className="text-yellow-400 uppercase text-xs font-bold tracking-[0.25em] mt-5">
                          Explore
                        </p>
                      </div>

                    </div>
                  </div>

                  {/* Category dishes */}
                  <div className="md:col-span-8">

                    {/* White category heading */}
                    <div className="inline-block bg-yellow-400 px-6 py-3 mb-7">
                      <h3 className="text-black text-2xl sm:text-3xl font-black uppercase">
                        {category.name}
                      </h3>
                    </div>

                    <div className="space-y-0">
                      {category.items.map((item) => (
                        <article
                          key={item.id}
                          className="flex items-start justify-between gap-5 py-5 border-b border-white/10 group"
                        >

                          <div className="min-w-0">
                            <h4 className="text-white text-lg sm:text-xl font-bold group-hover:text-yellow-400 transition-colors">
                              {item.name}
                            </h4>

                            {item.description && (
                              <p className="text-stone-400 text-sm mt-2 leading-relaxed">
                                {item.description}
                              </p>
                            )}

                            <span className="text-[10px] uppercase tracking-widest text-green-400 mt-2 inline-block">
                              ● Available
                            </span>
                          </div>

                          <div className="shrink-0 text-yellow-400 font-bold text-lg sm:text-xl whitespace-nowrap">
                            Rs. {Number(item.price).toLocaleString("en-IN", {
                              maximumFractionDigits: 2,
                            })}
                          </div>

                        </article>
                      ))}
                    </div>
                  </div>
                </section>
              );
            })}

            {/* No search results */}
            {search &&
              !filteredCategories?.some((category) => category.items.length > 0) && (
                <div className="text-center py-16">
                  <p className="text-4xl mb-4">🔍</p>
                  <h3 className="text-2xl font-bold uppercase">
                    No Dishes Found
                  </h3>
                  <p className="text-stone-400 mt-2">
                    Try another search.
                  </p>
                  <button
                    onClick={() => setSearch("")}
                    className="mt-5 text-yellow-400 underline"
                  >
                    Clear search
                  </button>
                </div>
              )}
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="relative bg-[#101010] border-t border-yellow-400/30 mt-10">

        <div className="max-w-6xl mx-auto px-6 py-12 text-center">

          <p className="text-yellow-400 font-serif italic text-2xl">
            Thank You
          </p>

          <h3 className="text-3xl sm:text-4xl font-black uppercase mt-3">
            Visit Us Again
          </h3>

          <div className="w-20 h-1 bg-yellow-400 mx-auto mt-5" />

          <p className="text-stone-500 text-xs uppercase tracking-[0.3em] mt-8">
            {menu.restaurant_name} · Digital Menu
          </p>

        </div>
      </footer>

    </main>
  );
}
