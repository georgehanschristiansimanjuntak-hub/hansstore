
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminSidebar from "@/components/AdminSidebar";
import { createClient } from "@/lib/supabase/client";

type Order = {
  id: string;
  order_number: string;
  shipping_name: string | null;
  status: string;
  payment_status: string;
  total: number;
  created_at: string;
};

type InventoryItem = {
  product_id: string;
  quantity: number;
  low_stock_threshold: number;
};

type LowStockProduct = {
  name: string;
  sku: string;
  quantity: number;
  threshold: number;
};

export default function AdminPage() {
  const supabase = useMemo(() => createClient(), []);

  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [totalProducts, setTotalProducts] = useState(0);
  const [totalInventory, setTotalInventory] = useState(0);
  const [totalOrders, setTotalOrders] = useState(0);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [lowStockProducts, setLowStockProducts] = useState<LowStockProduct[]>([]);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [warehouseName, setWarehouseName] = useState("Main Warehouse");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Silakan login terlebih dahulu.");
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profileError || profile?.role !== "admin") {
        throw new Error("Akses ditolak. Halaman ini hanya untuk admin.");
      }

      const [
        productsResult,
        inventoryResult,
        ordersCountResult,
        recentOrdersResult,
        completedOrdersResult,
        warehouseResult,
      ] = await Promise.all([
        supabase
          .from("products")
          .select("id", { count: "exact", head: true }),

        supabase
          .from("inventory")
          .select("product_id, quantity, low_stock_threshold"),

        supabase
          .from("orders")
          .select("id", { count: "exact", head: true }),

        supabase
          .from("orders")
          .select(
            "id, order_number, shipping_name, status, payment_status, total, created_at"
          )
          .order("created_at", { ascending: false })
          .limit(5),

        supabase
          .from("orders")
          .select("total")
          .eq("status", "completed"),

        supabase
          .from("warehouses")
          .select("name, code")
          .eq("code", "WH-MAIN")
          .maybeSingle(),
      ]);

      if (productsResult.error) throw productsResult.error;
      if (inventoryResult.error) throw inventoryResult.error;
      if (ordersCountResult.error) throw ordersCountResult.error;
      if (recentOrdersResult.error) throw recentOrdersResult.error;
      if (completedOrdersResult.error) throw completedOrdersResult.error;
      if (warehouseResult.error) throw warehouseResult.error;

      const inventory = (inventoryResult.data || []) as InventoryItem[];
      const orders = (recentOrdersResult.data || []) as Order[];

      setTotalProducts(productsResult.count || 0);
      setTotalOrders(ordersCountResult.count || 0);

      const stockTotal = inventory.reduce(
        (sum, item) => sum + Number(item.quantity || 0),
        0
      );

      setTotalInventory(stockTotal);

      const revenue = (completedOrdersResult.data || []).reduce(
        (sum, order) => sum + Number(order.total || 0),
        0
      );

      setTotalRevenue(revenue);

      setRecentOrders(orders);

      if (warehouseResult.data?.name) {
        setWarehouseName(warehouseResult.data.name);
      }

      const lowStock = inventory.filter(
        (item) =>
          Number(item.quantity) <= Number(item.low_stock_threshold)
      );

      if (lowStock.length > 0) {
        const productIds = lowStock.map((item) => item.product_id);

        const { data: productData, error: productError } = await supabase
          .from("products")
          .select("id, name, sku")
          .in("id", productIds);

        if (productError) throw productError;

        const mappedLowStock = lowStock.map((item) => {
          const product = (productData || []).find(
            (p) => p.id === item.product_id
          );

          return {
            name: product?.name || "Unknown Product",
            sku: product?.sku || "-",
            quantity: Number(item.quantity),
            threshold: Number(item.low_stock_threshold),
          };
        });

        setLowStockProducts(mappedLowStock);
      } else {
        setLowStockProducts([]);
      }
    } catch (error: unknown) {
      console.error("Dashboard loading error:", error);

      const message =
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat mengambil data dashboard.";

      setPageError(message);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const formatRupiah = (value: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(value);

  const formatDate = (value: string) =>
    new Date(value).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const statusStyle = (status: string) => {
    switch (status.toLowerCase()) {
      case "pending":
        return "bg-yellow-100 text-yellow-700";
      case "processing":
        return "bg-blue-100 text-blue-700";
      case "shipped":
        return "bg-purple-100 text-purple-700";
      case "completed":
        return "bg-green-100 text-green-700";
      case "cancelled":
        return "bg-red-100 text-red-700";
      default:
        return "bg-neutral-100 text-neutral-600";
    }
  };

  const stats = [
    {
      title: "Total Products",
      value: totalProducts.toLocaleString("id-ID"),
      description: "Products registered",
    },
    {
      title: "Total Inventory",
      value: totalInventory.toLocaleString("id-ID"),
      description: "Units in warehouse",
    },
    {
      title: "Total Orders",
      value: totalOrders.toLocaleString("id-ID"),
      description: "Orders received",
    },
    {
      title: "Total Revenue",
      value: formatRupiah(totalRevenue),
      description: "Completed orders",
    },
  ];

  return (
    <main className="min-h-screen bg-[#f7f8fa] text-neutral-900">
      <div className="flex min-h-screen">
        <AdminSidebar active="overview" />

        <section className="min-w-0 flex-1">
          <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-5 py-5 md:px-10">
            <div>
              <p className="text-xs text-neutral-400">HansStore / Admin</p>
              <h1 className="mt-1 text-xl font-bold">Admin Dashboard</h1>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-950 font-bold text-white">
              A
            </div>
          </header>

          <div className="p-5 md:p-10">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold">Welcome Back, Admin!</h2>
                <p className="mt-2 text-sm text-neutral-500">
                  Here is what&apos;s happening with your store today.
                </p>
              </div>

              <button
                onClick={loadDashboard}
                disabled={loading}
                className="rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm font-semibold hover:bg-neutral-50 disabled:opacity-50"
              >
                {loading ? "Loading..." : "Refresh Data"}
              </button>
            </div>

            {pageError && (
              <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {pageError}
              </div>
            )}

            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => (
                <div
                  key={stat.title}
                  className="rounded-xl border border-neutral-200 bg-white p-6"
                >
                  <p className="text-sm text-neutral-500">{stat.title}</p>
                  <h3 className="mt-4 break-words text-2xl font-bold">
                    {loading ? "..." : stat.value}
                  </h3>
                  <p className="mt-2 text-xs text-neutral-400">
                    {stat.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-8 grid gap-5 lg:grid-cols-2">
              <div className="rounded-xl border border-neutral-200 bg-white p-6">
                <h3 className="font-bold">Quick Actions</h3>
                <p className="mt-1 text-sm text-neutral-500">
                  Manage your store efficiently.
                </p>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <Link
                    href="/admin/products"
                    className="rounded-lg bg-neutral-950 p-4 text-sm font-semibold text-white hover:bg-neutral-700"
                  >
                    + Manage Products
                  </Link>

                  <Link
                    href="/admin/categories"
                    className="rounded-lg border border-neutral-200 p-4 text-sm font-semibold hover:bg-neutral-50"
                  >
                    Manage Categories →
                  </Link>

                  <Link
                    href="/admin/inventory"
                    className="rounded-lg border border-neutral-200 p-4 text-sm font-semibold hover:bg-neutral-50"
                  >
                    Manage Inventory →
                  </Link>

                  <Link
                    href="/admin/orders"
                    className="rounded-lg border border-neutral-200 p-4 text-sm font-semibold hover:bg-neutral-50"
                  >
                    View Orders →
                  </Link>
                </div>
              </div>

              <div className="rounded-xl border border-neutral-200 bg-white p-6">
                <h3 className="font-bold">Warehouse Overview</h3>
                <p className="mt-1 text-sm text-neutral-500">
                  Your warehouse summary.
                </p>

                <div className="mt-6 space-y-4">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-neutral-500">Warehouse</span>
                    <span className="text-right font-semibold">
                      {warehouseName}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-neutral-500">Low Stock Products</span>
                    <span className="font-semibold text-red-600">
                      {loading ? "..." : `${lowStockProducts.length} Products`}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-neutral-500">Warehouse Status</span>
                    <span className="font-semibold text-green-600">
                      Operational
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 rounded-xl border border-neutral-200 bg-white p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold">Recent Orders</h3>
                  <p className="mt-1 text-sm text-neutral-500">
                    Latest orders received by HansStore.
                  </p>
                </div>

                <Link
                  href="/admin/orders"
                  className="text-sm font-semibold text-neutral-700 hover:underline"
                >
                  View All →
                </Link>
              </div>

              {loading ? (
                <p className="py-6 text-center text-sm text-neutral-400">
                  Loading orders...
                </p>
              ) : recentOrders.length === 0 ? (
                <p className="py-6 text-center text-sm text-neutral-400">
                  No orders found.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[650px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-neutral-200 text-neutral-500">
                        <th className="px-3 py-3 font-medium">Order Number</th>
                        <th className="px-3 py-3 font-medium">Customer</th>
                        <th className="px-3 py-3 font-medium">Date</th>
                        <th className="px-3 py-3 font-medium">Total</th>
                        <th className="px-3 py-3 font-medium">Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {recentOrders.map((order) => (
                        <tr
                          key={order.id}
                          className="border-b border-neutral-100 last:border-0"
                        >
                          <td className="px-3 py-4 font-semibold">
                            {order.order_number}
                          </td>
                          <td className="px-3 py-4">
                            {order.shipping_name || "-"}
                          </td>
                          <td className="px-3 py-4 text-neutral-500">
                            {formatDate(order.created_at)}
                          </td>
                          <td className="px-3 py-4 font-medium">
                            {formatRupiah(Number(order.total))}
                          </td>
                          <td className="px-3 py-4">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(
                                order.status
                              )}`}
                            >
                              {order.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="mt-8 rounded-xl border border-neutral-200 bg-white p-6">
              <div className="mb-4">
                <h3 className="font-bold">Low Stock Alerts</h3>
                <p className="mt-1 text-sm text-neutral-500">
                  Products that have reached their minimum stock threshold.
                </p>
              </div>

              {loading ? (
                <p className="py-4 text-sm text-neutral-400">
                  Loading inventory...
                </p>
              ) : lowStockProducts.length === 0 ? (
                <p className="py-4 text-sm text-green-600">
                  No low stock products. Your inventory is in good condition.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[500px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-neutral-200 text-neutral-500">
                        <th className="px-3 py-3 font-medium">Product</th>
                        <th className="px-3 py-3 font-medium">SKU</th>
                        <th className="px-3 py-3 font-medium">Current Stock</th>
                        <th className="px-3 py-3 font-medium">Minimum Stock</th>
                      </tr>
                    </thead>

                    <tbody>
                      {lowStockProducts.map((product, index) => (
                        <tr
                          key={`${product.sku}-${index}`}
                          className="border-b border-neutral-100 last:border-0"
                        >
                          <td className="px-3 py-4 font-medium">
                            {product.name}
                          </td>
                          <td className="px-3 py-4 text-neutral-500">
                            {product.sku}
                          </td>
                          <td className="px-3 py-4 font-semibold text-red-600">
                            {product.quantity}
                          </td>
                          <td className="px-3 py-4">
                            {product.threshold}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="mt-8 rounded-xl border border-neutral-200 bg-white p-6">
              <h3 className="font-bold">System Information</h3>
              <p className="mt-2 text-sm text-neutral-500">
                HansStore is an E-Commerce and Inventory Management System
                with one centralized warehouse.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
