
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Order = {
  id: string;
  order_number: string;
  customer_id: string;
  status: string;
  payment_status: string;
  subtotal: number;
  shipping_fee: number;
  total: number;
  shipping_name: string;
  shipping_phone: string;
  shipping_address: string;
  shipping_city: string;
  shipping_postal_code: string;
  notes: string | null;
  created_at: string;
};

type OrderItem = {
  id: string;
  product_name: string;
  product_sku: string;
  quantity: number;
  unit_price: number;
  line_total: number;
};

export default function OrderDetailPage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const params = useParams<{ id: string }>();

  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const formatPrice = (price: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(Number(price || 0));

  const formatDate = (date: string) =>
    new Date(date).toLocaleString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const statusLabel = (status: string) => {
    const labels: Record<string, string> = {
      pending: "Menunggu",
      processing: "Diproses",
      shipped: "Dikirim",
      delivered: "Selesai",
      completed: "Selesai",
      cancelled: "Dibatalkan",
      failed: "Gagal",
    };

    return labels[status?.toLowerCase()] || status || "Belum tersedia";
  };

  const paymentLabel = (status: string) => {
    const labels: Record<string, string> = {
      pending: "Belum Dibayar",
      unpaid: "Belum Dibayar",
      paid: "Sudah Dibayar",
      settlement: "Sudah Dibayar",
      capture: "Sudah Dibayar",
      expire: "Kedaluwarsa",
      expired: "Kedaluwarsa",
      cancel: "Dibatalkan",
      cancelled: "Dibatalkan",
      failed: "Gagal",
    };

    return labels[status?.toLowerCase()] || status || "Belum tersedia";
  };

  useEffect(() => {
    let active = true;

    const loadOrder = async () => {
      setLoading(true);
      setError("");

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (!user) {
          router.replace("/customer/login");
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();

        if (profileError) throw profileError;

        if (profile?.role !== "customer") {
          router.replace("/login");
          return;
        }

        const { data: orderData, error: orderError } = await supabase
          .from("orders")
          .select("*")
          .eq("id", params.id)
          .eq("customer_id", user.id)
          .maybeSingle();

        if (orderError) throw orderError;

        if (!orderData) {
          throw new Error("Pesanan tidak ditemukan atau tidak dapat diakses.");
        }

        const { data: itemsData, error: itemsError } = await supabase
          .from("order_items")
          .select(
            "id, product_name, product_sku, quantity, unit_price, line_total"
          )
          .eq("order_id", orderData.id);

        if (itemsError) throw itemsError;

        if (active) {
          setOrder(orderData as Order);
          setItems((itemsData || []) as OrderItem[]);
        }
      } catch (err) {
        console.error("Order detail loading error:", err);

        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Gagal mengambil detail pesanan."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadOrder();

    return () => {
      active = false;
    };
  }, [supabase, router, params.id]);

  const statusColor = (status: string) => {
    const value = status?.toLowerCase();

    if (["paid", "settlement", "capture", "delivered", "completed"].includes(value)) {
      return "border-green-500/30 bg-green-500/10 text-green-400";
    }

    if (["cancelled", "cancel", "failed", "expire", "expired"].includes(value)) {
      return "border-red-500/30 bg-red-500/10 text-red-400";
    }

    return "border-yellow-500/30 bg-yellow-500/10 text-yellow-400";
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#101820] text-[#A8BAC5]">
        Loading order details...
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="min-h-screen bg-[#101820] px-5 py-20 text-[#EAFBFF]">
        <div className="mx-auto max-w-3xl rounded-2xl border border-[#29414E] bg-[#172631] p-8 text-center">
          <p className="text-4xl">📦</p>
          <h1 className="mt-4 text-2xl font-black">
            Order Not Found
          </h1>
          <p className="mt-3 text-sm text-[#A8BAC5]">
            {error || "Pesanan tidak ditemukan."}
          </p>
          <Link
            href="/account/orders"
            className="mt-7 inline-flex rounded-full bg-[#00B8D9] px-7 py-3 text-sm font-black text-[#101820] transition hover:bg-[#70E1F5]"
          >
            BACK TO MY ORDERS
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#101820] text-[#EAFBFF]">
      {/* HEADER */}
      <header className="border-b border-[#29414E] bg-[#101820]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-6">
          <Link href="/" className="text-2xl font-black">
            HANS<span className="text-[#00B8D9]">STORE.</span>
          </Link>

          <Link
            href="/account"
            className="text-sm font-bold text-[#70E1F5] transition hover:text-[#00B8D9]"
          >
            MY ACCOUNT
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-12">
        {/* PAGE TITLE */}
        <Link
          href="/account/orders"
          className="text-sm font-bold text-[#00B8D9] transition hover:text-[#70E1F5]"
        >
          ← BACK TO MY ORDERS
        </Link>

        <div className="mt-7">
          <p className="text-xs font-black uppercase tracking-[0.3em] text-[#00B8D9]">
            Customer Center
          </p>

          <h1 className="mt-2 text-3xl font-black md:text-4xl">
            ORDER DETAILS<span className="text-[#00B8D9]">.</span>
          </h1>

          <p className="mt-3 text-sm text-[#A8BAC5]">
            Review your HansStore purchase information.
          </p>
        </div>

        {/* ORDER SUMMARY */}
        <section className="mt-9 rounded-2xl border border-[#29414E] bg-[#172631] p-6 md:p-8">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#8197A5]">
                Order Number
              </p>

              <h2 className="mt-2 break-all text-xl font-black text-[#70E1F5]">
                {order.order_number}
              </h2>

              <p className="mt-2 text-xs text-[#A8BAC5]">
                {formatDate(order.created_at)}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <span
                className={`rounded-full border px-4 py-2 text-center text-xs font-bold ${statusColor(order.status)}`}
              >
                {statusLabel(order.status)}
              </span>

              <span
                className={`rounded-full border px-4 py-2 text-center text-xs font-bold ${statusColor(order.payment_status)}`}
              >
                {paymentLabel(order.payment_status)}
              </span>
            </div>
          </div>
        </section>

        {/* ORDER ITEMS */}
        <section className="mt-7 rounded-2xl border border-[#29414E] bg-[#172631] p-6 md:p-8">
          <h2 className="text-xl font-black">
            Purchased Products<span className="text-[#00B8D9]">.</span>
          </h2>

          {items.length === 0 ? (
            <p className="mt-6 text-sm text-[#A8BAC5]">
              No products found in this order.
            </p>
          ) : (
            <div className="mt-6 divide-y divide-[#29414E]">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-5"
                >
                  <div>
                    <h3 className="font-bold text-[#EAFBFF]">
                      {item.product_name}
                    </h3>

                    <p className="mt-1 text-xs text-[#8197A5]">
                      SKU: {item.product_sku}
                    </p>

                    <p className="mt-2 text-sm text-[#A8BAC5]">
                      {item.quantity} × {formatPrice(item.unit_price)}
                    </p>
                  </div>

                  <p className="font-black text-[#70E1F5]">
                    {formatPrice(item.line_total)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* PAYMENT SUMMARY */}
        <section className="mt-7 rounded-2xl border border-[#29414E] bg-[#172631] p-6 md:p-8">
          <h2 className="text-xl font-black">
            Payment Summary<span className="text-[#00B8D9]">.</span>
          </h2>

          <div className="mt-6 space-y-4 text-sm">
            <div className="flex justify-between gap-4 text-[#A8BAC5]">
              <span>Subtotal</span>
              <span>{formatPrice(order.subtotal)}</span>
            </div>

            <div className="flex justify-between gap-4 text-[#A8BAC5]">
              <span>Shipping Fee</span>
              <span>{formatPrice(order.shipping_fee)}</span>
            </div>

            <div className="border-t border-[#29414E] pt-5">
              <div className="flex justify-between gap-4">
                <span className="font-black">Total Payment</span>
                <span className="text-xl font-black text-[#00B8D9]">
                  {formatPrice(order.total)}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* SHIPPING INFORMATION */}
        <section className="mt-7 rounded-2xl border border-[#29414E] bg-[#172631] p-6 md:p-8">
          <h2 className="text-xl font-black">
            Shipping Information<span className="text-[#00B8D9]">.</span>
          </h2>

          <div className="mt-6 space-y-5 text-sm">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#8197A5]">
                Recipient Name
              </p>
              <p className="mt-2 font-semibold">
                {order.shipping_name}
              </p>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#8197A5]">
                Phone Number
              </p>
              <p className="mt-2 font-semibold">
                {order.shipping_phone}
              </p>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#8197A5]">
                Delivery Address
              </p>
              <p className="mt-2 leading-7 text-[#A8BAC5]">
                {order.shipping_address}
                <br />
                {order.shipping_city}
                {order.shipping_postal_code
                  ? `, ${order.shipping_postal_code}`
                  : ""}
              </p>
            </div>

            {order.notes && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#8197A5]">
                  Order Notes
                </p>
                <p className="mt-2 leading-7 text-[#A8BAC5]">
                  {order.notes}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* FOOTER BUTTON */}
        <div className="mt-9 flex flex-wrap gap-3">
          <Link
            href="/account/orders"
            className="rounded-full border border-[#00B8D9] px-7 py-3 text-sm font-black text-[#00B8D9] transition hover:bg-[#00B8D9] hover:text-[#101820]"
          >
            MY ORDERS
          </Link>

          <Link
            href="/products"
            className="rounded-full bg-[#00B8D9] px-7 py-3 text-sm font-black text-[#101820] transition hover:bg-[#70E1F5]"
          >
            CONTINUE SHOPPING
          </Link>
        </div>
      </div>

      <footer className="mt-16 border-t border-[#29414E] bg-[#0B1218] px-5 py-8 text-center">
        <p className="text-xs text-[#8197A5]">
          © {new Date().getFullYear()} HansStore. All rights reserved.
        </p>
      </footer>
    </main>
  );
}
