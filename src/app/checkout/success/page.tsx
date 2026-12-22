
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
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-4xl text-green-600">
          ✓
        </div>

        <h1 className="mb-3 text-2xl font-bold text-gray-900">
          Pesanan Berhasil Dibuat!
        </h1>

        <p className="mb-6 text-gray-600">
          Terima kasih telah berbelanja di HansStore.
          Silakan lanjutkan ke pembayaran.
        </p>

        <div className="mb-6 rounded-xl bg-gray-50 p-4 text-left">
          <p className="text-sm text-gray-500">Nomor Pesanan</p>
          <p className="mt-1 break-all font-bold text-gray-900">
            {orderNumber || "-"}
          </p>

          <div className="mt-4 border-t border-gray-200 pt-4">
            <p className="text-sm text-gray-500">Status Pembayaran</p>
            <p className="mt-1 font-semibold text-yellow-600">
              Menunggu Pembayaran
            </p>
          </div>
        </div>

        {errorMessage && (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {errorMessage}
          </div>
        )}

        <button
          onClick={handlePayment}
          disabled={loading || !orderNumber}
          className="w-full rounded-xl bg-black px-6 py-4 font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Menghubungkan ke Midtrans..." : "BAYAR SEKARANG"}
        </button>

        <Link
          href="/"
          className="mt-4 inline-block text-sm text-gray-500 hover:text-black"
        >
          Kembali ke Beranda
        </Link>
      </div>
    </main>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          Memuat...
        </div>
      }
    >
      <CheckoutSuccessContent />
    </Suspense>
  );
}
