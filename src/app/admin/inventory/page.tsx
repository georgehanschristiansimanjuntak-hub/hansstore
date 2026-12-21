
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import AdminSidebar from "@/components/AdminSidebar";
import { createClient } from "@/lib/supabase/client";

type Item = {
  id: string;
  inventoryId: string;
  name: string;
  sku: string;
  category: string;
  stock: number;
  minimum: number;
};

type Movement = {
  id: string;
  name: string;
  sku: string;
  type: string;
  quantity: number;
  reason: string;
  date: string;
};

export default function InventoryPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [items, setItems] = useState<Item[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [warehouseId, setWarehouseId] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState("");

  const [form, setForm] = useState({
    productId: "",
    type: "IN",
    quantity: "",
    reason: "",
  });

  const totalStock = items.reduce((sum, item) => sum + item.stock, 0);
  const lowStock = items.filter(
    (item) => item.stock <= item.minimum
  ).length;

  const filtered = items.filter((item) =>
    `${item.name} ${item.sku} ${item.category}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const formatDate = (date: string) =>
    new Date(date).toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    });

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

      const { data: warehouse, error: warehouseError } = await supabase
        .from("warehouses")
        .select("id")
        .eq("code", "WH-MAIN")
        .single();

      if (warehouseError) throw warehouseError;

      setWarehouseId(warehouse.id);

      const { data: inventoryData, error: inventoryError } = await supabase
        .from("inventory")
        .select(`
          id,
          quantity,
          low_stock_threshold,
          products (
            id,
            name,
            sku,
            categories (name)
          )
        `)
        .eq("warehouse_id", warehouse.id)
        .order("updated_at", { ascending: false });

      if (inventoryError) throw inventoryError;

      const mappedItems: Item[] = (inventoryData ?? [])
        .filter((row: any) => row.products)
        .map((row: any) => {
          const product = Array.isArray(row.products)
            ? row.products[0]
            : row.products;

          const category = Array.isArray(product?.categories)
            ? product.categories[0]
            : product?.categories;

          return {
            id: product.id,
            inventoryId: row.id,
            name: product.name,
            sku: product.sku,
            category: category?.name ?? "-",
            stock: Number(row.quantity),
            minimum: Number(row.low_stock_threshold),
          };
        });

      setItems(mappedItems);

      const { data: movementData, error: movementError } =
        await supabase
          .from("stock_movements")
          .select(`
            id,
            type,
            quantity,
            notes,
            created_at,
            products (
              name,
              sku
            )
          `)
          .eq("warehouse_id", warehouse.id)
          .order("created_at", { ascending: false })
          .limit(50);

      if (movementError) throw movementError;

      const mappedMovements: Movement[] = (movementData ?? []).map(
        (row: any) => {
          const product = Array.isArray(row.products)
            ? row.products[0]
            : row.products;

          return {
            id: row.id,
            name: product?.name ?? "Deleted Product",
            sku: product?.sku ?? "-",
            type: row.type,
            quantity: Number(row.quantity),
            reason: row.notes ?? "-",
            date: row.created_at,
          };
        }
      );

      setMovements(mappedMovements);
    } catch (error: any) {
      console.error("Inventory loading error:", error);
      setPageError(error.message || "Failed to load inventory.");
    } finally {
      setLoading(false);
    }
  }, [router, supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openForm(type: string) {
    setForm({
      productId: "",
      type,
      quantity: "",
      reason: "",
    });
    setShowForm(true);
  }

  async function submitMovement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    const quantity = Number(form.quantity);
    const product = items.find((item) => item.id === form.productId);

    if (
      !product ||
      !Number.isInteger(quantity) ||
      quantity <= 0 ||
      !form.reason.trim()
    ) {
      alert("Please complete all fields correctly.");
      return;
    }

    if (form.type === "OUT" && quantity > product.stock) {
      alert(`Insufficient stock. Available: ${product.stock}`);
      return;
    }

    setSaving(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Your login session has expired.");
      }

      const newQuantity =
        form.type === "IN"
          ? product.stock + quantity
          : product.stock - quantity;

      // Update inventory quantity
      const { error: updateError } = await supabase
        .from("inventory")
        .update({ quantity: newQuantity })
        .eq("id", product.inventoryId)
        .eq("warehouse_id", warehouseId);

      if (updateError) throw updateError;

      // Record stock movement
      const { error: movementError } = await supabase
        .from("stock_movements")
        .insert({
          product_id: product.id,
          warehouse_id: warehouseId,
          type: form.type,
          quantity,
          notes: form.reason.trim(),
          created_by: user.id,
        });

      if (movementError) {
        // Attempt to restore the previous quantity
        const { error: rollbackError } = await supabase
          .from("inventory")
          .update({ quantity: product.stock })
          .eq("id", product.inventoryId);

        if (rollbackError) {
          console.error("Stock rollback failed:", rollbackError);
          throw new Error(
            "Movement history failed to save and stock restoration also failed. Please check Inventory immediately."
          );
        }

        throw movementError;
      }

      alert(
        form.type === "IN"
          ? "Stock In successfully recorded!"
          : "Stock Out successfully recorded!"
      );

      setShowForm(false);

      setForm({
        productId: "",
        type: "IN",
        quantity: "",
        reason: "",
      });

      await loadData();
    } catch (error: any) {
      console.error("Stock movement error:", error);
      alert(error.message || "Failed to save stock movement.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f8fa] text-neutral-900">
      <div className="flex min-h-screen">
        <AdminSidebar active="inventory" />

        <section className="min-w-0 flex-1">
          <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-5 py-5 md:px-10">
            <div>
              <p className="text-xs text-neutral-400">
                HansStore / Admin / Inventory
              </p>
              <h1 className="mt-1 text-xl font-bold">
                Inventory Management
              </h1>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-950 font-bold text-white">
              A
            </div>
          </header>

          <div className="p-5 md:p-10">
            <div className="mb-8">
              <h2 className="text-2xl font-bold">
                Warehouse Inventory
              </h2>
              <p className="mt-2 text-sm text-neutral-500">
                Monitor and manage your warehouse stock.
              </p>
            </div>

            {pageError && (
              <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {pageError}
                <button
                  onClick={loadData}
                  className="ml-3 font-bold underline"
                >
                  Try again
                </button>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-neutral-200 bg-white p-6">
                <p className="text-sm text-neutral-500">
                  Total Products
                </p>
                <h3 className="mt-3 text-3xl font-bold">
                  {loading ? "..." : items.length}
                </h3>
              </div>

              <div className="rounded-xl border border-neutral-200 bg-white p-6">
                <p className="text-sm text-neutral-500">
                  Total Stock
                </p>
                <h3 className="mt-3 text-3xl font-bold">
                  {loading ? "..." : totalStock}
                </h3>
              </div>

              <div className="rounded-xl border border-neutral-200 bg-white p-6">
                <p className="text-sm text-neutral-500">
                  Low Stock Alerts
                </p>
                <h3 className="mt-3 text-3xl font-bold text-red-600">
                  {loading ? "..." : lowStock}
                </h3>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <button
                onClick={() => openForm("IN")}
                disabled={loading || items.length === 0}
                className="bg-neutral-950 px-6 py-3 text-sm font-semibold text-white hover:bg-neutral-700 disabled:opacity-50"
              >
                + Record Stock In
              </button>

              <button
                onClick={() => openForm("OUT")}
                disabled={loading || items.length === 0}
                className="border border-neutral-300 bg-white px-6 py-3 text-sm font-semibold hover:bg-neutral-100 disabled:opacity-50"
              >
                − Record Stock Out
              </button>
            </div>

            <div className="mt-8 overflow-hidden rounded-xl border border-neutral-200 bg-white">
              <div className="border-b border-neutral-100 p-6">
                <h3 className="font-bold">Current Inventory</h3>

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search product or SKU..."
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
                      <th className="px-6 py-4">Available Stock</th>
                      <th className="px-6 py-4">Minimum</th>
                      <th className="px-6 py-4">Status</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-neutral-100">
                    {loading ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center text-neutral-400">
                          Loading inventory...
                        </td>
                      </tr>
                    ) : (
                      filtered.map((item) => (
                        <tr key={item.id}>
                          <td className="px-6 py-5 font-semibold">
                            {item.name}
                          </td>
                          <td className="px-6 py-5 text-neutral-500">
                            {item.sku}
                          </td>
                          <td className="px-6 py-5 text-neutral-500">
                            {item.category}
                          </td>
                          <td className="px-6 py-5 font-bold">
                            {item.stock} units
                          </td>
                          <td className="px-6 py-5 text-neutral-500">
                            {item.minimum} units
                          </td>
                          <td className="px-6 py-5">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                item.stock <= item.minimum
                                  ? "bg-red-50 text-red-600"
                                  : "bg-green-50 text-green-700"
                              }`}
                            >
                              {item.stock <= item.minimum
                                ? "Low Stock"
                                : "In Stock"}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}

                    {!loading && filtered.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center text-neutral-400">
                          No inventory found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-8 overflow-hidden rounded-xl border border-neutral-200 bg-white">
              <div className="border-b border-neutral-100 p-6">
                <h3 className="font-bold">
                  Stock Movement History
                </h3>
                <p className="mt-1 text-xs text-neutral-400">
                  Incoming and outgoing warehouse records
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-neutral-50 text-xs text-neutral-500">
                    <tr>
                      <th className="px-6 py-4">Product</th>
                      <th className="px-6 py-4">Movement</th>
                      <th className="px-6 py-4">Quantity</th>
                      <th className="px-6 py-4">Reason</th>
                      <th className="px-6 py-4">Date</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-neutral-100">
                    {loading ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-neutral-400">
                          Loading movement history...
                        </td>
                      </tr>
                    ) : (
                      movements.map((movement) => (
                        <tr key={movement.id}>
                          <td className="px-6 py-5">
                            <p className="font-semibold">{movement.name}</p>
                            <p className="mt-1 text-xs text-neutral-400">
                              {movement.sku}
                            </p>
                          </td>
                          <td className="px-6 py-5">
                            <span
                              className={
                                movement.type === "IN"
                                  ? "font-semibold text-green-700"
                                  : "font-semibold text-red-600"
                              }
                            >
                              {movement.type === "IN" ? "Stock In" : "Stock Out"}
                            </span>
                          </td>
                          <td className="px-6 py-5 font-bold">
                            {movement.type === "IN" ? "+" : "-"}
                            {movement.quantity}
                          </td>
                          <td className="px-6 py-5 text-neutral-500">
                            {movement.reason}
                          </td>
                          <td className="whitespace-nowrap px-6 py-5 text-xs text-neutral-500">
                            {formatDate(movement.date)}
                          </td>
                        </tr>
                      ))
                    )}

                    {!loading && movements.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-neutral-400">
                          No stock movements recorded yet.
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
                {form.type === "IN"
                  ? "Record Incoming Stock"
                  : "Record Outgoing Stock"}
              </h2>

              <button
                onClick={() => setShowForm(false)}
                disabled={saving}
                className="text-2xl text-neutral-400"
              >
                ×
              </button>
            </div>

            <form onSubmit={submitMovement} className="space-y-4">
              <select
                value={form.type}
                onChange={(e) =>
                  setForm({ ...form, type: e.target.value })
                }
                className="w-full border border-neutral-200 p-3 text-sm"
              >
                <option value="IN">Stock In</option>
                <option value="OUT">Stock Out</option>
              </select>

              <select
                required
                value={form.productId}
                onChange={(e) =>
                  setForm({ ...form, productId: e.target.value })
                }
                className="w-full border border-neutral-200 p-3 text-sm"
              >
                <option value="">Choose a product</option>
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} — Available: {item.stock}
                  </option>
                ))}
              </select>

              <input
                required
                type="number"
                min="1"
                step="1"
                value={form.quantity}
                onChange={(e) =>
                  setForm({ ...form, quantity: e.target.value })
                }
                placeholder="Quantity"
                className="w-full border border-neutral-200 p-3 text-sm"
              />

              <textarea
                required
                rows={3}
                value={form.reason}
                onChange={(e) =>
                  setForm({ ...form, reason: e.target.value })
                }
                placeholder="Reason / Notes"
                className="w-full border border-neutral-200 p-3 text-sm"
              />

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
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
                  {saving ? "Saving..." : "Save Movement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
