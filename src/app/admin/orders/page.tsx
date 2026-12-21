
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import AdminSidebar from "@/components/AdminSidebar";
import { createClient } from "@/lib/supabase/client";

type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "completed"
  | "cancelled";

type PaymentStatus =
  | "unpaid"
  | "paid"
  | "failed"
  | "refunded";

type OrderItem = {
  id: string;
  product_name: string;
  product_sku: string;
  quantity: number;
  unit_price: number;
  line_total: number;
};

type Order = {
  id: string;
  order_number: string;
  customer_id: string;
  customer: string;
  phone: string;
  date: string;
  items: OrderItem[];
  subtotal: number;
  shipping_fee: number;
  total: number;
  status: OrderStatus;
  payment: PaymentStatus;
  shipping_address: string;
  shipping_city: string;
  shipping_postal_code: string;
  notes: string;
};

const statusStyles: Record<OrderStatus, string> = {
  pending: "bg-amber-50 text-amber-700",
  processing: "bg-blue-50 text-blue-700",
  shipped: "bg-purple-50 text-purple-700",
  completed: "bg-green-50 text-green-700",
  cancelled: "bg-red-50 text-red-700",
};

const paymentStyles: Record<PaymentStatus, string> = {
  unpaid: "bg-amber-50 text-amber-700",
  paid: "bg-green-50 text-green-700",
  failed: "bg-red-50 text-red-700",
  refunded: "bg-purple-50 text-purple-700",
};

const statusOptions: OrderStatus[] = [
  "pending",
  "processing",
  "shipped",
  "completed",
  "cancelled",
];

const paymentOptions: PaymentStatus[] = [
  "unpaid",
  "paid",
  "failed",
  "refunded",
];

export default function OrdersPage() {
  const supabase = useMemo(() => createClient(), []);

  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const formatPrice = (price: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(price || 0);

  const formatStatus = (value: string) =>
    value.charAt(0).toUpperCase() + value.slice(1);

  const loadData = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        window.location.href = "/login";
        return;
      }

      const { data: adminProfile, error: profileError } =
        await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();

      if (profileError) throw profileError;

      if (adminProfile?.role !== "admin") {
        window.location.href = "/login";
        return;
      }

      // Mengambil semua pesanan
      const { data: orderData, error: orderError } =
        await supabase
          .from("orders")
          .select("*")
          .order("created_at", { ascending: false });

      if (orderError) throw orderError;

      const rawOrders = orderData || [];

      if (rawOrders.length === 0) {
        setOrders([]);
        setSelected(null);
        return;
      }

      const orderIds = rawOrders.map((order) => order.id);

      const customerIds = [
        ...new Set(
          rawOrders
            .map((order) => order.customer_id)
            .filter(Boolean)
        ),
      ];

      // Mengambil detail produk setiap pesanan
      const { data: itemData, error: itemError } =
        await supabase
          .from("order_items")
          .select("*")
          .in("order_id", orderIds);

      if (itemError) throw itemError;

      // Mengambil informasi pelanggan
      let profiles: any[] = [];

      if (customerIds.length > 0) {
        const { data: profileData, error: customerError } =
          await supabase
            .from("profiles")
            .select("id, full_name, phone")
            .in("id", customerIds);

        if (customerError) throw customerError;

        profiles = profileData || [];
      }

      const mappedOrders: Order[] = rawOrders.map((order) => {
        const customerProfile = profiles.find(
          (profile) => profile.id === order.customer_id
        );

        const items = (itemData || [])
          .filter((item) => item.order_id === order.id)
          .map((item) => ({
            id: item.id,
            product_name: item.product_name || "Unknown Product",
            product_sku: item.product_sku || "-",
            quantity: Number(item.quantity || 0),
            unit_price: Number(item.unit_price || 0),
            line_total: Number(item.line_total || 0),
          }));

        return {
          id: order.id,
          order_number: order.order_number,
          customer_id: order.customer_id,
          customer:
            customerProfile?.full_name ||
            order.shipping_name ||
            "Customer",
          phone:
            customerProfile?.phone ||
            order.shipping_phone ||
            "-",
          date: order.created_at,
          items,
          subtotal: Number(order.subtotal || 0),
          shipping_fee: Number(order.shipping_fee || 0),
          total: Number(order.total || 0),
          status: order.status as OrderStatus,
          payment: order.payment_status as PaymentStatus,
          shipping_address: order.shipping_address || "-",
          shipping_city: order.shipping_city || "-",
          shipping_postal_code: order.shipping_postal_code || "-",
          notes: order.notes || "-",
        };
      });

      setOrders(mappedOrders);

      setSelected((current) => {
        if (!current) return null;

        return (
          mappedOrders.find(
            (order) => order.id === current.id
          ) || null
        );
      });
    } catch (error: any) {
      console.error("Orders loading error:", error);
      setPageError(
        error?.message || "Failed to load orders."
      );
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = orders.filter((order) => {
    const matchesSearch = (
      `${order.order_number} ${order.customer} ${order.phone}`
    )
      .toLowerCase()
      .includes(search.toLowerCase());

    return (
      matchesSearch &&
      (filter === "all" || order.status === filter)
    );
  });

  const revenue = orders
    .filter(
      (order) =>
        order.status === "completed" &&
        order.payment === "paid"
    )
    .reduce((sum, order) => sum + order.total, 0);

  async function updateOrder(
    field: "status" | "payment_status",
    value: OrderStatus | PaymentStatus
  ) {
    if (!selected || saving) return;

    setSaving(true);
    setPageError("");
    setSuccessMessage("");

    try {
      const column =
        field === "status" ? "status" : "payment_status";

      const { error } = await supabase
        .from("orders")
        .update({ [column]: value })
        .eq("id", selected.id);

      if (error) throw error;

      setOrders((current) =>
        current.map((order) =>
          order.id === selected.id
            ? {
                ...order,
                ...(field === "status"
                  ? { status: value as OrderStatus }
                  : { payment: value as PaymentStatus }),
              }
            : order
        )
      );

      setSelected((current) =>
        current
          ? {
              ...current,
              ...(field === "status"
                ? { status: value as OrderStatus }
                : { payment: value as PaymentStatus }),
            }
          : null
      );

      setSuccessMessage("Order successfully updated.");
    } catch (error: any) {
      console.error("Order update error:", error);
      setPageError(
        error?.message || "Failed to update order."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f8fa] text-neutral-900">
      <div className="flex min-h-screen">
        <AdminSidebar active="orders" />

        <section className="min-w-0 flex-1">
          <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-5 py-5 md:px-10">
            <div>
              <p className="text-xs text-neutral-400">
                HansStore / Admin / Orders
              </p>
              <h1 className="mt-1 text-xl font-bold">
                Orders Management
              </h1>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-950 font-bold text-white">
              A
            </div>
          </header>

          <div className="p-5 md:p-10">
            <div className="mb-8">
              <h2 className="text-2xl font-bold">
                Customer Orders
              </h2>
              <p className="mt-2 text-sm text-neutral-500">
                Review and manage customer purchases.
              </p>
            </div>

            {pageError && (
              <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <p>{pageError}</p>
                <button
                  onClick={loadData}
                  className="mt-2 font-semibold underline"
                >
                  Try Again
                </button>
              </div>
            )}

            {successMessage && (
              <div className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                {successMessage}
              </div>
            )}

            <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-xl border border-neutral-200 bg-white p-5">
                <p className="text-sm text-neutral-500">
                  Total Orders
                </p>
                <h3 className="mt-3 text-3xl font-bold">
                  {loading ? "..." : orders.length}
                </h3>
              </div>

              <div className="rounded-xl border border-neutral-200 bg-white p-5">
                <p className="text-sm text-neutral-500">
                  Pending Orders
                </p>
                <h3 className="mt-3 text-3xl font-bold text-amber-600">
                  {loading
                    ? "..."
                    : orders.filter(
                        (order) => order.status === "pending"
                      ).length}
                </h3>
              </div>

              <div className="rounded-xl border border-neutral-200 bg-white p-5">
                <p className="text-sm text-neutral-500">
                  Processing
                </p>
                <h3 className="mt-3 text-3xl font-bold text-blue-600">
                  {loading
                    ? "..."
                    : orders.filter(
                        (order) => order.status === "processing"
                      ).length}
                </h3>
              </div>

              <div className="rounded-xl border border-neutral-200 bg-white p-5">
                <p className="text-sm text-neutral-500">
                  Completed Revenue
                </p>
                <h3 className="mt-3 text-xl font-bold">
                  {loading ? "..." : formatPrice(revenue)}
                </h3>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
              <div className="flex flex-col gap-4 border-b border-neutral-100 p-6 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h3 className="font-bold">All Orders</h3>
                  <p className="mt-1 text-xs text-neutral-400">
                    {loading
                      ? "Loading orders..."
                      : `${filtered.length} orders found`}
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search order or customer..."
                    className="border border-neutral-200 px-4 py-3 text-sm outline-none focus:border-black"
                  />

                  <select
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    className="border border-neutral-200 px-4 py-3 text-sm outline-none focus:border-black"
                  >
                    <option value="all">All Status</option>
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {formatStatus(status)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-neutral-50 text-xs text-neutral-500">
                    <tr>
                      <th className="px-6 py-4">Order ID</th>
                      <th className="px-6 py-4">Customer</th>
                      <th className="px-6 py-4">Date</th>
                      <th className="px-6 py-4">Total</th>
                      <th className="px-6 py-4">Payment</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-neutral-100">
                    {!loading &&
                      filtered.map((order) => (
                        <tr key={order.id}>
                          <td className="whitespace-nowrap px-6 py-5 font-semibold">
                            {order.order_number}
                          </td>

                          <td className="px-6 py-5">
                            <p className="font-semibold">
                              {order.customer}
                            </p>
                            <p className="mt-1 text-xs text-neutral-400">
                              {order.phone}
                            </p>
                          </td>

                          <td className="whitespace-nowrap px-6 py-5 text-neutral-500">
                            {new Date(order.date).toLocaleDateString(
                              "id-ID",
                              {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              }
                            )}
                          </td>

                          <td className="whitespace-nowrap px-6 py-5 font-semibold">
                            {formatPrice(order.total)}
                          </td>

                          <td className="px-6 py-5">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                paymentStyles[order.payment]
                              }`}
                            >
                              {formatStatus(order.payment)}
                            </span>
                          </td>

                          <td className="px-6 py-5">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                statusStyles[order.status]
                              }`}
                            >
                              {formatStatus(order.status)}
                            </span>
                          </td>

                          <td className="px-6 py-5">
                            <button
                              onClick={() => {
                                setSelected(order);
                                setSuccessMessage("");
                                setPageError("");
                              }}
                              className="whitespace-nowrap font-semibold text-blue-600 hover:underline"
                            >
                              View Details
                            </button>
                          </td>
                        </tr>
                      ))}

                    {!loading && filtered.length === 0 && (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-6 py-12 text-center text-neutral-400"
                        >
                          No orders found.
                        </td>
                      </tr>
                    )}

                    {loading && (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-6 py-12 text-center text-neutral-400"
                        >
                          Loading orders...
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

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold">
                  Order Details
                </h2>
                <p className="mt-1 text-xs text-neutral-400">
                  {selected.order_number}
                </p>
              </div>

              <button
                onClick={() => setSelected(null)}
                className="text-2xl text-neutral-400"
              >
                ×
              </button>
            </div>

            <div className="max-h-[65vh] space-y-5 overflow-y-auto pr-1 text-sm">
              <div>
                <p className="text-neutral-400">Customer</p>
                <p className="mt-1 font-semibold">
                  {selected.customer}
                </p>
                <p className="text-neutral-500">
                  {selected.phone}
                </p>
              </div>

              <div>
                <p className="text-neutral-400">
                  Order Date
                </p>
                <p className="mt-1 font-semibold">
                  {new Date(selected.date).toLocaleString("id-ID")}
                </p>
              </div>

              <div>
                <p className="mb-2 text-neutral-400">
                  Shipping Address
                </p>
                <p className="font-medium">
                  {selected.shipping_address}
                </p>
                <p className="text-neutral-500">
                  {selected.shipping_city}{" "}
                  {selected.shipping_postal_code}
                </p>
              </div>

              <div>
                <p className="mb-2 text-neutral-400">
                  Products
                </p>

                {selected.items.length > 0 ? (
                  selected.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex justify-between gap-4 border-b border-neutral-100 py-3"
                    >
                      <div>
                        <p className="font-semibold">
                          {item.product_name}
                        </p>
                        <p className="mt-1 text-xs text-neutral-400">
                          SKU: {item.product_sku} · Qty:{" "}
                          {item.quantity}
                        </p>
                        <p className="mt-1 text-xs text-neutral-500">
                          {formatPrice(item.unit_price)} / item
                        </p>
                      </div>

                      <p className="whitespace-nowrap font-semibold">
                        {formatPrice(item.line_total)}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-neutral-400">
                    No product details found.
                  </p>
                )}
              </div>

              <div className="space-y-2 border-t border-neutral-200 pt-4">
                <div className="flex justify-between">
                  <span className="text-neutral-500">
                    Subtotal
                  </span>
                  <span>{formatPrice(selected.subtotal)}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-neutral-500">
                    Shipping Fee
                  </span>
                  <span>{formatPrice(selected.shipping_fee)}</span>
                </div>

                <div className="flex justify-between border-t border-neutral-200 pt-3">
                  <span className="font-semibold">
                    Total Payment
                  </span>
                  <span className="font-bold">
                    {formatPrice(selected.total)}
                  </span>
                </div>
              </div>

              <div>
                <p className="text-neutral-400">Order Notes</p>
                <p className="mt-1">{selected.notes}</p>
              </div>

              <div>
                <label className="mb-2 block font-semibold">
                  Update Order Status
                </label>

                <select
                  value={selected.status}
                  disabled={saving}
                  onChange={(e) =>
                    updateOrder(
                      "status",
                      e.target.value as OrderStatus
                    )
                  }
                  className="w-full border border-neutral-200 px-4 py-3 disabled:bg-neutral-100"
                >
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {formatStatus(status)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block font-semibold">
                  Update Payment Status
                </label>

                <select
                  value={selected.payment}
                  disabled={saving}
                  onChange={(e) =>
                    updateOrder(
                      "payment_status",
                      e.target.value as PaymentStatus
                    )
                  }
                  className="w-full border border-neutral-200 px-4 py-3 disabled:bg-neutral-100"
                >
                  {paymentOptions.map((payment) => (
                    <option key={payment} value={payment}>
                      {formatStatus(payment)}
                    </option>
                  ))}
                </select>
              </div>

              {saving && (
                <p className="text-xs text-neutral-500">
                  Saving changes...
                </p>
              )}
            </div>

            <button
              onClick={() => setSelected(null)}
              className="mt-6 w-full bg-neutral-950 py-3 text-sm font-semibold text-white"
            >
              Close Details
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
