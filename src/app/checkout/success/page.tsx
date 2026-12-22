
"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

function CheckoutSuccessContent() {
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get("order");

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handlePayment() {
    if (!orderNumber) {
      setErrorMessage("Nomor pesanan tidak ditemukan.");
      return;
    }

    try {
      setLoading(true);
      setErrorMessage("");

      const response = await fetch("/api/payment/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          order_number: orderNumber,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Gagal membuat transaksi pembayaran."
        );
      }

      if (!result.redirect_url) {
        throw new Error("URL pembayaran tidak ditemukan.");
      }

      window.location.assign(result.redirect_url);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat membuat pembayaran."
      );
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#101820] px-4 py-12 text-[#EAFBFF]">
      <div className="w-full max-w-lg rounded-3xl border border-[#29414E] bg-[#172631] p-8 text-center shadow-[0_0_50px_rgba(0,184,217,0.08)] sm:p-10">
        <p className="mb-8 text-xs font-black tracking-[0.35em] text-[#00B8D9]">
          THE FUTURE GAME
        </p>

        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-[#00B8D9]/40 bg-[#00B8D9]/10 text-4xl font-bold text-[#00B8D9] shadow-[0_0_25px_rgba(0,184,217,0.2)]">
          ✓
        </div>

        <h1 className="mb-3 text-2xl font-black sm:text-3xl">
          PESANAN BERHASIL!
        </h1>

        <p className="mb-8 text-sm leading-relaxed text-[#A8BAC5]">
          Terima kasih telah berbelanja di HansStore.
          Pesananmu berhasil dibuat. Silakan lanjutkan ke pembayaran
          untuk menyelesaikan transaksi.
        </p>

        <div className="mb-6 rounded-2xl border border-[#29414E] bg-[#101820] p-5 text-left">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8197A5]">
              Nomor Pesanan
            </p>

            <p className="mt-2 break-all text-lg font-bold text-[#EAFBFF]">
              {orderNumber || "-"}
            </p>
          </div>

          <div className="my-5 border-t border-[#29414E]" />

          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#8197A5]">
                Status Pembayaran
              </p>

              <p className="mt-2 font-bold text-yellow-400">
                Menunggu Pembayaran
              </p>
            </div>

            <span className="rounded-full border border-yellow-500/30 bg-yellow-500/10 px-3 py-1 text-xs font-bold text-yellow-400">
              PENDING
            </span>
          </div>
        </div>

        {errorMessage && (
          <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-left text-sm text-red-300">
            {errorMessage}
          </div>
        )}

        <button
          onClick={handlePayment}
          disabled={loading || !orderNumber}
          className="w-full rounded-xl bg-[#00B8D9] px-6 py-4 font-black tracking-wide text-[#101820] shadow-[0_0_20px_rgba(0,184,217,0.2)] transition hover:bg-[#70E1F5] hover:shadow-[0_0_30px_rgba(0,184,217,0.35)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "MENGHUBUNGKAN KE MIDTRANS..." : "BAYAR SEKARANG →"}
        </button>

        <Link
          href="/"
          className="mt-5 inline-block text-sm font-semibold text-[#A8BAC5] transition hover:text-[#00B8D9]"
        >
          ← Kembali ke Beranda
        </Link>

        <div className="mt-8 border-t border-[#29414E] pt-5">
          <p className="text-xs tracking-wide text-[#8197A5]">
            LEVEL UP YOUR STYLE.
          </p>
        </div>
      </div>
    </main>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#101820] text-[#00B8D9]">
          Memuat...
        </div>
      }
    >
      <CheckoutSuccessContent />
    </Suspense>
  );
}
