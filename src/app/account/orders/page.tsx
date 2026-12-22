
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Order = {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  subtotal: number;
  shipping_fee: number;
  total: number;
  created_at: string;
};

export default function MyOrdersPage() {
  const router = useRouter();
  const supabase = createClient();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadOrders() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/customer/login");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profileError || profile?.role !== "customer") {
        await supabase.auth.signOut();
        router.replace("/customer/login");
        return;
      }

      const { data, error: ordersError } = await supabase
        .from("orders")
        .select(
          "id, order_number, status, payment_status, subtotal, shipping_fee, total, created_at"
        )
        .eq("customer_id", user.id)
        .order("created_at", { ascending: false });

      if (ordersError) {
        setError("Unable to load your orders. Please try again.");
        setLoading(false);
        return;
      }

      setOrders((data || []) as Order[]);
      setLoading(false);
    }

    loadOrders();
  }, [router, supabase]);

  function formatPrice(price: number) {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(price);
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  function statusColor(status: string) {
    switch (status.toLowerCase()) {
      case "completed":
      case "delivered":
        return "border-green-500/30 bg-green-500/10 text-green-400";

      case "cancelled":
      case "failed":
        return "border-red-500/30 bg-red-500/10 text-red-400";

      case "pending":
      case "processing":
        return "border-yellow-500/30 bg-yellow-500/10 text-yellow-400";

      default:
        return "border-[#00B8D9]/30 bg-[#00B8D9]/10 text-[#70E1F5]";
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#101820] text-[#00B8D9]">
        <p className="animate-pulse font-semibold tracking-widest">
          LOADING ORDERS...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#101820] text-[#EAFBFF]">
      <header className="border-b border-[#29414E] bg-[#0B1218]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link href="/" className="text-2xl font-black">
            HANS<span className="text-[#00B8D9]">STORE</span>
          </Link>

          <Link
            href="/account"
            className="text-sm font-semibold text-[#A8BAC5] transition hover:text-[#00B8D9]"
          >
            My Account
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-6 py-12">
        <div className="mb-10">
          <p className="mb-2 text-sm font-bold tracking-[0.3em] text-[#00B8D9]">
            CUSTOMER CENTER
          </p>

          <h1 className="text-4xl font-black tracking-tight sm:text-5xl">
            MY ORDERS
          </h1>

          <p className="mt-3 text-[#A8BAC5]">
            Track and manage your HansStore purchases.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
          </div>
        )}

        {!error && orders.length === 0 ? (
          <div className="rounded-2xl border border-[#29414E] bg-[#172631] px-6 py-16 text-center">
            <div className="mb-5 text-5xl">📦</div>

            <h2 className="text-2xl font-bold">
              No Orders Yet
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#A8BAC5]">
              You haven't placed any orders yet. Explore our products
              and find something you love.
            </p>

            <Link
              href="/products"
              className="mt-8 inline-block rounded-lg bg-[#00B8D9] px-8 py-3 text-sm font-black text-[#101820] transition hover:bg-[#70E1F5]"
            >
              START SHOPPING
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {orders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border border-[#29414E] bg-[#172631] p-6 transition hover:border-[#00B8D9]/60"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <p className="text-xs font-bold tracking-widest text-[#8197A5]">
                      ORDER NUMBER
                    </p>

                    <h2 className="mt-2 text-lg font-black text-[#70E1F5]">
                      {order.order_number}
                    </h2>

                    <p className="mt-2 text-sm text-[#A8BAC5]">
                      {formatDate(order.created_at)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-bold capitalize ${statusColor(order.status)}`}
                    >
                      {order.status}
                    </span>

                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-bold capitalize ${statusColor(order.payment_status)}`}
                    >
                      Payment: {order.payment_status}
                    </span>
                  </div>
                </div>

                <div className="mt-6 flex flex-col justify-between gap-4 border-t border-[#29414E] pt-5 sm:flex-row sm:items-end">
                  <div>
                    <p className="text-xs font-bold tracking-widest text-[#8197A5]">
                      TOTAL PAYMENT
                    </p>

                    <p className="mt-2 text-xl font-black text-[#00B8D9]">
                      {formatPrice(Number(order.total))}
                    </p>
                  </div>

                  <Link
                    href={`/account/orders/${order.id}`}
                    className="inline-flex items-center justify-center rounded-lg border border-[#00B8D9] px-5 py-3 text-sm font-bold text-[#70E1F5] transition hover:bg-[#00B8D9] hover:text-[#101820]"
                  >
                    VIEW DETAILS →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-10">
          <Link
            href="/account"
            className="text-sm font-semibold text-[#A8BAC5] transition hover:text-[#00B8D9]"
          >
            ← Back to My Account
          </Link>
        </div>
      </div>

      <footer className="mt-16 border-t border-[#29414E] bg-[#0B1218] px-6 py-8 text-center">
        <p className="text-sm font-bold tracking-widest">
          HANS<span className="text-[#00B8D9]">STORE</span>
        </p>

        <p className="mt-2 text-xs text-[#8197A5]">
          LEVEL UP YOUR STYLE.
        </p>
      </footer>
    </main>
  );
}
