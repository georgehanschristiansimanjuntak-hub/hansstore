
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Profile = {
  id: string;
  full_name: string | null;
  phone: string | null;
  role: string;
  created_at: string;
};

export default function AccountPage() {
  const router = useRouter();
  const supabase = createClient();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadAccount() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/customer/login");
        return;
      }

      setEmail(user.email || "");

      const { data, error: profileError } = await supabase
        .from("profiles")
        .select("id, full_name, phone, role, created_at")
        .eq("id", user.id)
        .single();

      if (profileError || !data) {
        setError("Unable to load your account information.");
        setLoading(false);
        return;
      }

      if (data.role !== "customer") {
        router.replace("/login");
        return;
      }

      setProfile(data as Profile);
      setLoading(false);
    }

    loadAccount();
  }, [router, supabase]);

  async function handleLogout() {
    setLoggingOut(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      setError("Failed to sign out. Please try again.");
      setLoggingOut(false);
      return;
    }

    router.replace("/");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#101820] text-[#00B8D9]">
        <p className="animate-pulse font-semibold tracking-widest">
          LOADING ACCOUNT...
        </p>
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#101820] px-5">
        <div className="w-full max-w-md rounded-2xl border border-[#29414E] bg-[#172631] p-8 text-center">
          <p className="text-red-400">
            {error || "Account not found."}
          </p>

          <Link
            href="/"
            className="mt-6 inline-block rounded-lg bg-[#00B8D9] px-6 py-3 font-bold text-[#101820]"
          >
            Back to Home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#101820] text-[#EAFBFF]">
      {/* Header */}
      <header className="border-b border-[#29414E] bg-[#0B1218]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link
            href="/"
            className="text-2xl font-black tracking-tight"
          >
            HANS<span className="text-[#00B8D9]">STORE</span>
          </Link>

          <Link
            href="/"
            className="text-sm font-semibold text-[#A8BAC5] transition hover:text-[#00B8D9]"
          >
            Back to Shop
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-6 py-12">
        {/* Page Title */}
        <div className="mb-10">
          <p className="mb-2 text-sm font-bold tracking-[0.3em] text-[#00B8D9]">
            CUSTOMER CENTER
          </p>

          <h1 className="text-4xl font-black tracking-tight sm:text-5xl">
            MY ACCOUNT
          </h1>

          <p className="mt-3 text-[#A8BAC5]">
            Manage your HansStore customer account.
          </p>
        </div>

        {/* Profile Card */}
        <section className="overflow-hidden rounded-2xl border border-[#29414E] bg-[#172631]">
          <div className="border-b border-[#29414E] bg-[#131F29] px-6 py-6 sm:px-8">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#00B8D9] bg-[#00B8D9]/10 text-2xl font-black text-[#70E1F5]">
                {(profile.full_name || "C").charAt(0).toUpperCase()}
              </div>

              <div>
                <p className="text-xs font-bold tracking-widest text-[#00B8D9]">
                  CUSTOMER PROFILE
                </p>

                <h2 className="mt-1 text-xl font-bold sm:text-2xl">
                  {profile.full_name || "HansStore Customer"}
                </h2>

                <p className="text-sm text-[#8197A5]">
                  Customer Account
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-6 p-6 sm:grid-cols-2 sm:p-8">
            <div>
              <p className="mb-2 text-xs font-bold tracking-widest text-[#8197A5]">
                FULL NAME
              </p>
              <p className="font-semibold">
                {profile.full_name || "-"}
              </p>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold tracking-widest text-[#8197A5]">
                EMAIL ADDRESS
              </p>
              <p className="break-all font-semibold">
                {email || "-"}
              </p>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold tracking-widest text-[#8197A5]">
                WHATSAPP NUMBER
              </p>
              <p className="font-semibold">
                {profile.phone || "-"}
              </p>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold tracking-widest text-[#8197A5]">
                ACCOUNT TYPE
              </p>
              <p className="font-semibold capitalize text-[#70E1F5]">
                {profile.role}
              </p>
            </div>

            <div className="sm:col-span-2">
              <p className="mb-2 text-xs font-bold tracking-widest text-[#8197A5]">
                MEMBER SINCE
              </p>
              <p className="font-semibold">
                {new Date(profile.created_at).toLocaleDateString(
                  "en-US",
                  {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  }
                )}
              </p>
            </div>
          </div>
        </section>

        {/* Account Navigation */}
        <section className="mt-8 grid gap-5 sm:grid-cols-2">
          <Link
            href="/account/orders"
            className="group rounded-2xl border border-[#29414E] bg-[#172631] p-6 transition hover:border-[#00B8D9] hover:bg-[#1B303D]"
          >
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#00B8D9]/10 text-2xl text-[#00B8D9]">
              📦
            </div>

            <h3 className="text-lg font-bold transition group-hover:text-[#00B8D9]">
              My Orders
            </h3>

            <p className="mt-2 text-sm leading-6 text-[#A8BAC5]">
              View your order history, payment status, and purchases.
            </p>

            <p className="mt-5 text-sm font-bold text-[#00B8D9]">
              VIEW ORDERS →
            </p>
          </Link>

          <Link
            href="/"
            className="group rounded-2xl border border-[#29414E] bg-[#172631] p-6 transition hover:border-[#00B8D9] hover:bg-[#1B303D]"
          >
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#00B8D9]/10 text-2xl text-[#00B8D9]">
              🛍️
            </div>

            <h3 className="text-lg font-bold transition group-hover:text-[#00B8D9]">
              Continue Shopping
            </h3>

            <p className="mt-2 text-sm leading-6 text-[#A8BAC5]">
              Discover products and find your next favorite style.
            </p>

            <p className="mt-5 text-sm font-bold text-[#00B8D9]">
              EXPLORE PRODUCTS →
            </p>
          </Link>
        </section>

        {/* Logout */}
        <div className="mt-10 border-t border-[#29414E] pt-8">
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="rounded-lg border border-red-500/40 px-6 py-3 text-sm font-bold text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
          >
            {loggingOut ? "Signing Out..." : "SIGN OUT"}
          </button>
        </div>
      </div>

      {/* Footer */}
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
