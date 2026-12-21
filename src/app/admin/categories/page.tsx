
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import AdminSidebar from "@/components/AdminSidebar";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  created_at: string;
};

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function fetchCategories() {
    const supabase = createClient();
    setLoading(true);

    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setErrorMessage(error.message);
    } else {
      setCategories(data || []);
      setErrorMessage("");
    }

    setLoading(false);
  }

  useEffect(() => {
    fetchCategories();
  }, []);

  function createSlug(value: string) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!name.trim()) {
      setErrorMessage("Nama kategori wajib diisi.");
      return;
    }

    setSaving(true);
    setMessage("");
    setErrorMessage("");

    const supabase = createClient();

    const { error } = await supabase.from("categories").insert({
      name: name.trim(),
      slug: createSlug(name),
      description: description.trim() || null,
    });

    if (error) {
      setErrorMessage(
        error.code === "23505"
          ? "Nama atau slug kategori sudah digunakan."
          : error.message
      );
      setSaving(false);
      return;
    }

    setName("");
    setDescription("");
    setShowForm(false);
    setMessage("Kategori berhasil ditambahkan.");

    await fetchCategories();
    setSaving(false);
  }

  async function handleDelete(category: Category) {
    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menghapus kategori "${category.name}"?`
    );

    if (!confirmed) return;

    setMessage("");
    setErrorMessage("");

    const supabase = createClient();

    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", category.id);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    setMessage("Kategori berhasil dihapus.");
    await fetchCategories();
  }

  const filteredCategories = categories.filter((category) =>
    `${category.name} ${category.slug} ${category.description || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900">
      <div className="flex min-h-screen">
        <AdminSidebar active="categories" />

        <main className="min-w-0 flex-1">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b bg-white px-6 py-5">
            <div>
              <h2 className="text-2xl font-bold">Categories</h2>
              <p className="mt-1 text-sm text-gray-500">
                Kelola kategori produk HansStore.
              </p>
            </div>

            <button
              onClick={() => {
                setShowForm(!showForm);
                setErrorMessage("");
                setMessage("");
              }}
              className="rounded-lg bg-neutral-950 px-5 py-3 font-medium text-white hover:bg-neutral-800"
            >
              + Add Category
            </button>
          </header>

          <div className="p-6">
            {message && (
              <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                {message}
              </div>
            )}

            {errorMessage && (
              <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {errorMessage}
              </div>
            )}

            {showForm && (
              <section className="mb-6 rounded-xl border bg-white p-6 shadow-sm">
                <h3 className="mb-5 text-lg font-bold">
                  Add New Category
                </h3>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Category Name *
                    </label>

                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Contoh: Electronics"
                      required
                      className="w-full rounded-lg border px-4 py-3 outline-none focus:border-neutral-500"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Description
                    </label>

                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Deskripsi kategori..."
                      rows={3}
                      className="w-full rounded-lg border px-4 py-3 outline-none focus:border-neutral-500"
                    />
                  </div>

                  <div className="rounded-lg bg-gray-50 p-3 text-sm text-gray-500">
                    Slug otomatis:{" "}
                    <span className="font-medium text-gray-800">
                      {createSlug(name) || "category-name"}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-lg bg-neutral-950 px-5 py-3 font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
                    >
                      {saving ? "Saving..." : "Save Category"}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowForm(false)}
                      className="rounded-lg border px-5 py-3 font-medium hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </section>
            )}

            <section className="rounded-xl border bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b p-5">
                <div>
                  <h3 className="font-bold">Category List</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Total {categories.length} kategori
                  </p>
                </div>

                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search category..."
                  className="w-full rounded-lg border px-4 py-2 outline-none focus:border-neutral-500 sm:w-64"
                />
              </div>

              {loading ? (
                <div className="p-10 text-center text-gray-500">
                  Loading categories...
                </div>
              ) : filteredCategories.length === 0 ? (
                <div className="p-10 text-center">
                  <p className="font-medium text-gray-700">
                    {search
                      ? "Kategori tidak ditemukan."
                      : "Belum ada kategori."}
                  </p>
                  <p className="mt-2 text-sm text-gray-500">
                    Tambahkan kategori pertama HansStore.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 text-gray-600">
                      <tr>
                        <th className="px-5 py-4">Category Name</th>
                        <th className="px-5 py-4">Slug</th>
                        <th className="px-5 py-4">Description</th>
                        <th className="px-5 py-4">Created At</th>
                        <th className="px-5 py-4">Action</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y">
                      {filteredCategories.map((category) => (
                        <tr key={category.id} className="hover:bg-gray-50">
                          <td className="px-5 py-4 font-medium">
                            {category.name}
                          </td>

                          <td className="px-5 py-4 text-gray-500">
                            {category.slug}
                          </td>

                          <td className="px-5 py-4 text-gray-500">
                            {category.description || "-"}
                          </td>

                          <td className="px-5 py-4 text-gray-500">
                            {new Date(category.created_at).toLocaleDateString(
                              "id-ID"
                            )}
                          </td>

                          <td className="px-5 py-4">
                            <button
                              onClick={() => handleDelete(category)}
                              className="font-medium text-red-600 hover:text-red-800"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
