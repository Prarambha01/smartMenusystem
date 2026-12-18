
"use client";

import { useEffect, useState } from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

type Category = {
  id: number;
  name: string;
};

type MenuItem = {
  id: number;
  name: string;
  category_id: number;
  description: string;
  price: number;
  available: boolean;
};

export default function MenuPage() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);

  const [form, setForm] = useState({
    name: "",
    category_id: "",
    description: "",
    price: "",
  });

  // API request
  const apiRequest = async (
    endpoint: string,
    method = "GET",
    body?: object
  ) => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      throw new Error("Authentication required. Please log in again.");
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal: controller.signal,
      });

      if (response.status === 204) return null;

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.detail || `Request failed (${response.status})`
        );
      }

      return data;
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        throw new Error(`Request timed out: ${endpoint}`);
      }

      throw err;
    } finally {
      clearTimeout(timeout);
    }
  };

  // Fetch menu data
  const fetchData = async () => {
    try {
      setError("");

      const [categoryData, itemData] = await Promise.all([
        apiRequest("/categories"),
        apiRequest("/menu-items"),
      ]);

      if (!Array.isArray(categoryData) || !Array.isArray(itemData)) {
        throw new Error("Unexpected response from backend.");
      }

      setCategories(categoryData);

      const formattedItems: MenuItem[] = itemData.map((item: any) => ({
        id: item.id,
        name: item.name,
        category_id: item.category_id,
        description: item.description || "",
        price: Number(item.price),
        available: item.available,
      }));

      setItems(formattedItems);
    } catch (err) {
      console.error("Menu loading error:", err);

      setError(
        err instanceof Error ? err.message : "Failed to load menu."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Reset form
  const resetForm = () => {
    setForm({
      name: "",
      category_id: categories.length
        ? String(categories[0].id)
        : "",
      description: "",
      price: "",
    });

    setEditId(null);
    setShowForm(false);
  };

  // Add or update item
  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (
      !form.name.trim() ||
      !form.category_id ||
      !form.price ||
      Number(form.price) <= 0
    ) {
      setError("Please fill in all required fields correctly.");
      return;
    }

    const existingItem = items.find(
      (item) => item.id === editId
    );

    const body = {
      name: form.name.trim(),
      category_id: Number(form.category_id),
      description: form.description.trim(),
      price: Number(form.price),
      available: existingItem
        ? existingItem.available
        : true,
    };

    try {
      setSaving(true);
      setError("");

      if (editId !== null) {
        await apiRequest(`/menu-items/${editId}`, "PUT", body);
      } else {
        await apiRequest("/menu-items", "POST", body);
      }

      await fetchData();
      resetForm();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save item."
      );
    } finally {
      setSaving(false);
    }
  };

  // Edit item
  const handleEdit = (item: MenuItem) => {
    setEditId(item.id);

    setForm({
      name: item.name,
      category_id: String(item.category_id),
      description: item.description,
      price: String(item.price),
    });

    setError("");
    setShowForm(true);
  };

  // Delete item
  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this item?")) {
      return;
    }

    try {
      setError("");

      await apiRequest(`/menu-items/${id}`, "DELETE");
      await fetchData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete item."
      );
    }
  };

  // Toggle availability
  const toggleAvailability = async (item: MenuItem) => {
    if (togglingId !== null) return;

    const newAvailability = !item.available;

    try {
      setError("");
      setTogglingId(item.id);

      const response = await apiRequest(
        `/menu-items/${item.id}/availability`,
        "PATCH",
        { available: newAvailability }
      );

      setItems((previousItems) =>
        previousItems.map((currentItem) =>
          currentItem.id === item.id
            ? {
                ...currentItem,
                available:
                  typeof response?.available === "boolean"
                    ? response.available
                    : newAvailability,
              }
            : currentItem
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to update availability."
      );
    } finally {
      setTogglingId(null);
    }
  };

  // Search
  const filteredItems = items.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase())
  );

  // Category name
  const getCategoryName = (categoryId: number) =>
    categories.find((category) => category.id === categoryId)?.name ||
    "Uncategorized";

  return (
    <div className="min-h-screen bg-gray-50 p-5 text-gray-900 md:p-10">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Menu Items</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your restaurant's food and drinks.
          </p>
        </div>

        <button
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-700"
        >
          + Add New Item
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          {error}
          <button
            onClick={() => fetchData()}
            className="ml-3 font-bold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border bg-white p-5">
          <p className="text-sm text-gray-500">Total Items</p>
          <h2 className="mt-2 text-2xl font-bold">
            {loading ? "..." : items.length}
          </h2>
        </div>

        <div className="rounded-2xl border bg-white p-5">
          <p className="text-sm text-gray-500">Available</p>
          <h2 className="mt-2 text-2xl font-bold text-green-600">
            {loading
              ? "..."
              : items.filter((item) => item.available).length}
          </h2>
        </div>

        <div className="rounded-2xl border bg-white p-5">
          <p className="text-sm text-gray-500">Unavailable</p>
          <h2 className="mt-2 text-2xl font-bold text-red-500">
            {loading
              ? "..."
              : items.filter((item) => !item.available).length}
          </h2>
        </div>
      </div>

      {/* Search */}
      <div className="mt-8">
        <input
          type="text"
          placeholder="Search food items..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-xl border border-gray-200 bg-white px-5 py-3 outline-none focus:border-orange-500 sm:max-w-md"
        />
      </div>

      {/* Add / Edit Form */}
      {showForm && (
        <div className="mt-8 rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="mb-6 text-lg font-bold">
            {editId !== null ? "Edit Menu Item" : "Add New Menu Item"}
          </h2>

          <form onSubmit={handleSubmit} className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Food Name
              </label>
              <input
                required
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                placeholder="e.g. Chicken Burger"
                className="w-full rounded-xl border px-4 py-3 outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Category
              </label>
              <select
                required
                value={form.category_id}
                onChange={(e) =>
                  setForm({ ...form, category_id: e.target.value })
                }
                className="w-full rounded-xl border bg-white px-4 py-3 outline-none focus:border-orange-500"
              >
                <option value="">Select Category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>

              {categories.length === 0 && (
                <p className="mt-2 text-xs text-red-500">
                  Create a category before adding menu items.
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Price (NPR)
              </label>
              <input
                required
                type="number"
                min="1"
                step="0.01"
                value={form.price}
                onChange={(e) =>
                  setForm({ ...form, price: e.target.value })
                }
                placeholder="350"
                className="w-full rounded-xl border px-4 py-3 outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Description
              </label>
              <input
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Describe your food..."
                className="w-full rounded-xl border px-4 py-3 outline-none focus:border-orange-500"
              />
            </div>

            <div className="flex gap-3 sm:col-span-2">
              <button
                type="submit"
                disabled={saving || categories.length === 0}
                className="rounded-xl bg-orange-600 px-6 py-3 font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editId !== null
                    ? "Save Changes"
                    : "Add Item"}
              </button>

              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border px-6 py-3 font-semibold text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Menu Table */}
      <div className="mt-8 overflow-hidden rounded-2xl border bg-white">
        <div className="border-b p-6">
          <h2 className="font-bold">All Menu Items</h2>
          <p className="mt-1 text-sm text-gray-500">
            {filteredItems.length} items found
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-gray-500">
            Loading menu items...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  <th className="px-6 py-4">Food Name</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Price</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-6 py-5">
                      <p className="font-semibold">{item.name}</p>
                      <p className="mt-1 text-xs text-gray-400">
                        {item.description}
                      </p>
                    </td>

                    <td className="px-6 py-5 text-gray-500">
                      {getCategoryName(item.category_id)}
                    </td>

                    <td className="px-6 py-5 font-medium">
                      Rs. {item.price}
                    </td>

                    <td className="px-6 py-5">
                      <button
                        type="button"
                        disabled={togglingId !== null}
                        onClick={() => toggleAvailability(item)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          item.available
                            ? "bg-green-50 text-green-700 hover:bg-green-100"
                            : "bg-red-50 text-red-600 hover:bg-red-100"
                        } disabled:opacity-60`}
                      >
                        {togglingId === item.id
                          ? "Updating..."
                          : item.available
                            ? "Available"
                            : "Unavailable"}
                      </button>
                    </td>

                    <td className="px-6 py-5">
                      <div className="flex gap-3">
                        <button
                          onClick={() => handleEdit(item)}
                          className="font-medium text-blue-600 hover:underline"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => handleDelete(item.id)}
                          className="font-medium text-red-500 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredItems.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-10 text-center text-gray-400">
                      No menu items found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
