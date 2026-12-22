
"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type ChangeEvent,
} from "react";
import { useRouter } from "next/navigation";
import AdminSidebar from "@/components/AdminSidebar";
import { createClient } from "@/lib/supabase/client";

type Category = {
  id: string;
  name: string;
};

type Product = {
  id: string;
  name: string;
  sku: string;
  category: string;
  category_id: string | null;
  price: number;
  stock: number;
  image_url: string | null;
};

const BUCKET_NAME = "product-images";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export default function ProductsPage() {
  const router = useRouter();
  const supabase = createClient();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState("");

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewImage, setPreviewImage] = useState("");

  const [form, setForm] = useState({
    name: "",
    sku: "",
    categoryId: "",
    price: "",
    stock: "",
  });

  const formatPrice = (price: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(price);

  const loadData = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profileError || profile?.role !== "admin") {
        await supabase.auth.signOut();
        router.replace("/login");
        return;
      }

      const [
        { data: categoryData, error: categoryError },
        { data: warehouse, error: warehouseError },
        { data: productData, error: productError },
      ] = await Promise.all([
        supabase.from("categories").select("id, name").order("name"),
        supabase
          .from("warehouses")
          .select("id")
          .eq("code", "WH-MAIN")
          .single(),
        supabase
          .from("products")
          .select(
            "id, name, sku, price, image_url, category_id, categories(name), inventory(quantity, warehouse_id)"
          )
          .order("created_at", { ascending: false }),
      ]);

      if (categoryError) throw categoryError;
      if (warehouseError) throw warehouseError;
      if (productError) throw productError;

      setCategories((categoryData ?? []) as Category[]);

      const rows = (productData ?? []) as any[];

      const mappedProducts: Product[] = rows.map((item) => {
        const category = Array.isArray(item.categories)
          ? item.categories[0]
          : item.categories;

        const inventoryRows = Array.isArray(item.inventory)
          ? item.inventory
          : [];

        const mainInventory = inventoryRows.find(
          (stock: any) => stock.warehouse_id === warehouse.id
        );

        return {
          id: item.id,
          name: item.name,
          sku: item.sku,
          category: category?.name ?? "-",
          category_id: item.category_id,
          price: Number(item.price),
          stock: Number(mainInventory?.quantity ?? 0),
          image_url: item.image_url,
        };
      });

      setProducts(mappedProducts);
    } catch (error: any) {
      console.error("Load products error:", error);
      setPageError(error.message || "Failed to load product data.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      alert("Image size must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    if (previewImage.startsWith("blob:")) {
      URL.revokeObjectURL(previewImage);
    }

    setSelectedImage(file);
    setPreviewImage(URL.createObjectURL(file));
  }

  function resetForm() {
    if (previewImage.startsWith("blob:")) {
      URL.revokeObjectURL(previewImage);
    }

    setSelectedImage(null);
    setPreviewImage("");
    setEditingProduct(null);

    setForm({
      name: "",
      sku: "",
      categoryId: "",
      price: "",
      stock: "",
    });

    setShowForm(false);
  }

  function openAddForm() {
    resetForm();
    setShowForm(true);
  }

  function openEditForm(product: Product) {
    setEditingProduct(product);
    setSelectedImage(null);
    setPreviewImage(product.image_url ?? "");

    setForm({
      name: product.name,
      sku: product.sku,
      categoryId: product.category_id ?? "",
      price: String(product.price),
      stock: String(product.stock),
    });

    setShowForm(true);
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    if (Number(form.price) <= 0 || Number(form.stock) < 0) {
      alert("Please enter a valid price and stock quantity.");
      return;
    }

    const duplicateSku = products.some(
      (product) =>
        product.sku.toLowerCase() === form.sku.trim().toLowerCase() &&
        product.id !== editingProduct?.id
    );

    if (duplicateSku) {
      alert("SKU already exists.");
      return;
    }

    setSaving(true);

    let uploadedImagePath: string | null = null;
    let insertedProductId: string | null = null;

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Your login session has expired. Please log in again.");
      }

      let imageUrl = editingProduct?.image_url ?? null;

      if (selectedImage) {
        const safeFileName = selectedImage.name
          .replace(/[^a-zA-Z0-9.-]/g, "-")
          .toLowerCase();

        uploadedImagePath = `${crypto.randomUUID()}-${safeFileName}`;

        const { error: uploadError } = await supabase.storage
          .from(BUCKET_NAME)
          .upload(uploadedImagePath, selectedImage, {
            cacheControl: "3600",
            upsert: false,
          });

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from(BUCKET_NAME)
          .getPublicUrl(uploadedImagePath);

        imageUrl = publicUrlData.publicUrl;
      }

      const productName = form.name.trim();
      const productSku = form.sku.trim();

      const slug = `${productName}-${productSku}`
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      const productData = {
        name: productName,
        slug,
        sku: productSku,
        category_id: form.categoryId || null,
        price: Number(form.price),
        image_url: imageUrl,
      };

      if (editingProduct) {
        const { error: updateError } = await supabase
          .from("products")
          .update(productData)
          .eq("id", editingProduct.id);

        if (updateError) throw updateError;

        alert("Product successfully updated!");
      } else {
        const { data: warehouse, error: warehouseError } = await supabase
          .from("warehouses")
          .select("id")
          .eq("code", "WH-MAIN")
          .single();

        if (warehouseError || !warehouse) {
          throw new Error("Main warehouse WH-MAIN was not found.");
        }

        const { data: newProduct, error: productError } = await supabase
          .from("products")
          .insert({
            ...productData,
            is_active: true,
          })
          .select("id")
          .single();

        if (productError) throw productError;

        insertedProductId = newProduct.id;

        const { error: inventoryError } = await supabase
          .from("inventory")
          .insert({
            product_id: newProduct.id,
            warehouse_id: warehouse.id,
            quantity: Number(form.stock),
            low_stock_threshold: 5,
          });

        if (inventoryError) throw inventoryError;

        alert("Product successfully saved!");
      }

      resetForm();
      await loadData();
    } catch (error: any) {
      console.error("Save product error:", error);

      if (insertedProductId) {
        await supabase
          .from("products")
          .delete()
          .eq("id", insertedProductId);
      }

      if (uploadedImagePath) {
        await supabase.storage
          .from(BUCKET_NAME)
          .remove([uploadedImagePath]);
      }

      alert(
        error.message ||
          "Failed to save product. Please check your connection and permissions."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(product: Product) {
    const confirmed = confirm(
      `Are you sure you want to delete ${product.name}?`
    );

    if (!confirmed) return;

    try {
      const { error } = await supabase
        .from("products")
        .delete()
        .eq("id", product.id);

      if (error) throw error;

      alert("Product deleted successfully.");
      await loadData();
    } catch (error: any) {
      console.error("Delete product error:", error);
      alert(
        error.message ||
          "Could not delete product. It may have existing stock movement or order records."
      );
    }
  }

  const filtered = products.filter((product) =>
    `${product.name} ${product.sku} ${product.category}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <main className="min-h-screen bg-[#f7f8fa] text-neutral-900">
      <div className="flex min-h-screen">
        <AdminSidebar active="products" />

        <section className="min-w-0 flex-1">
          <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-5 py-5 md:px-10">
            <div>
              <p className="text-xs text-neutral-400">
                HansStore / Admin / Products
              </p>
              <h1 className="mt-1 text-xl font-bold">
                Product Management
              </h1>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-950 font-bold text-white">
              A
            </div>
          </header>

          <div className="p-5 md:p-10">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold">Products</h2>
                <p className="mt-2 text-sm text-neutral-500">
                  Manage your store catalog and product information.
                </p>
              </div>

              <button
                onClick={openAddForm}
                className="bg-neutral-950 px-5 py-3 text-sm font-semibold text-white hover:bg-neutral-700"
              >
                + Add Product
              </button>
            </div>

            <div className="mb-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-neutral-200 bg-white p-5">
                <p className="text-sm text-neutral-500">Total Products</p>
                <p className="mt-3 text-3xl font-bold">{products.length}</p>
              </div>

              <div className="rounded-xl border border-neutral-200 bg-white p-5">
                <p className="text-sm text-neutral-500">Total Units</p>
                <p className="mt-3 text-3xl font-bold">
                  {products.reduce((sum, item) => sum + item.stock, 0)}
                </p>
              </div>

              <div className="rounded-xl border border-neutral-200 bg-white p-5">
                <p className="text-sm text-neutral-500">Categories</p>
                <p className="mt-3 text-3xl font-bold">
                  {new Set(products.map((item) => item.category)).size}
                </p>
              </div>
            </div>

            {pageError && (
              <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {pageError}
                <button
                  onClick={loadData}
                  className="ml-3 font-bold underline"
                >
                  Try again
                </button>
              </div>
            )}

            <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
              <div className="border-b border-neutral-100 p-6">
                <h3 className="font-bold">Product Catalog</h3>

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search product, SKU, or category..."
                  className="mt-4 w-full max-w-md border border-neutral-200 px-4 py-3 text-sm outline-none focus:border-black"
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-neutral-50 text-xs text-neutral-500">
                    <tr>
                      <th className="px-6 py-4">Product</th>
                      <th className="px-6 py-4">SKU</th>
                      <th className="px-6 py-4">Category</th>
                      <th className="px-6 py-4">Price</th>
                      <th className="px-6 py-4">Stock</th>
                      <th className="px-6 py-4">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-neutral-100">
                    {loading ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-6 py-12 text-center text-neutral-400"
                        >
                          Loading products...
                        </td>
                      </tr>
                    ) : (
                      filtered.map((product) => (
                        <tr key={product.id}>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              {product.image_url ? (
                                <img
                                  src={product.image_url}
                                  alt={product.name}
                                  className="h-14 w-14 rounded-lg border border-neutral-200 object-cover"
                                />
                              ) : (
                                <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-neutral-100 text-xs text-neutral-400">
                                  No Image
                                </div>
                              )}

                              <span className="font-semibold">
                                {product.name}
                              </span>
                            </div>
                          </td>

                          <td className="px-6 py-5 text-neutral-500">
                            {product.sku}
                          </td>

                          <td className="px-6 py-5 text-neutral-500">
                            {product.category}
                          </td>

                          <td className="whitespace-nowrap px-6 py-5">
                            {formatPrice(product.price)}
                          </td>

                          <td className="px-6 py-5">{product.stock}</td>

                          <td className="px-6 py-5">
                            <div className="flex items-center gap-4">
                              <button
                                onClick={() => openEditForm(product)}
                                className="font-semibold text-blue-600 hover:underline"
                              >
                                Edit
                              </button>

                              <button
                                onClick={() => deleteProduct(product)}
                                className="font-semibold text-red-600 hover:underline"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}

                    {!loading && filtered.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-6 py-12 text-center text-neutral-400"
                        >
                          No products found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-lg rounded-xl bg-white p-6">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {editingProduct ? "Edit Product" : "Add New Product"}
              </h2>

              <button
                onClick={resetForm}
                className="text-2xl text-neutral-400"
              >
                ×
              </button>
            </div>

            <form onSubmit={saveProduct} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Product Name
                </label>
                <input
                  required
                  placeholder="Example: Nike Air Max"
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  className="w-full border border-neutral-200 p-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  SKU
                </label>
                <input
                  required
                  placeholder="Example: HS-SNK-005"
                  value={form.sku}
                  onChange={(e) =>
                    setForm({ ...form, sku: e.target.value })
                  }
                  className="w-full border border-neutral-200 p-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Category
                </label>
                <select
                  value={form.categoryId}
                  onChange={(e) =>
                    setForm({ ...form, categoryId: e.target.value })
                  }
                  className="w-full border border-neutral-200 p-3 text-sm"
                >
                  <option value="">No category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>

                {categories.length === 0 && (
                  <p className="mt-2 text-xs text-amber-600">
                    No categories found. Add a category in Categories first.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Price (IDR)
                </label>
                <input
                  required
                  type="number"
                  min="1"
                  placeholder="459000"
                  value={form.price}
                  onChange={(e) =>
                    setForm({ ...form, price: e.target.value })
                  }
                  className="w-full border border-neutral-200 p-3 text-sm"
                />
              </div>

              {!editingProduct && (
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Initial Stock
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="1"
                    placeholder="20"
                    value={form.stock}
                    onChange={(e) =>
                      setForm({ ...form, stock: e.target.value })
                    }
                    className="w-full border border-neutral-200 p-3 text-sm"
                  />
                </div>
              )}

              {editingProduct && (
                <div className="rounded-lg bg-neutral-50 p-3 text-sm text-neutral-600">
                  Current stock: <strong>{editingProduct.stock}</strong>
                  <p className="mt-1 text-xs">
                    To change stock, use the Inventory menu so stock
                    movements remain recorded correctly.
                  </p>
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Product Image
                </label>

                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="w-full rounded-lg border border-neutral-200 p-3 text-sm"
                />

                <p className="mt-2 text-xs text-neutral-500">
                  Select an image file. Maximum size: 5 MB.
                </p>

                {previewImage && (
                  <div className="mt-4">
                    <p className="mb-2 text-xs font-semibold text-neutral-600">
                      Image Preview
                    </p>
                    <img
                      src={previewImage}
                      alt="Product preview"
                      className="h-40 w-40 rounded-lg border border-neutral-200 object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={saving}
                  className="flex-1 border border-neutral-200 py-3 text-sm disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 bg-neutral-950 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingProduct
                      ? "Update Product"
                      : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
