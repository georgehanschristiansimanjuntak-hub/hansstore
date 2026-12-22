
"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function CheckoutSuccessContent() {
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get("order");

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-4xl text-green-600">
          ✓
        </div>

        <h1 className="mt-6 text-2xl font-bold text-gray-900">
          Pesanan Berhasil Dibuat!
        </h1>

        <p className="mt-3 text-gray-600">
          Terima kasih telah berbelanja di HansStore.
          Pesanan kamu berhasil dicatat.
        </p>

        {orderNumber && (
          <div className="mt-6 rounded-lg bg-gray-50 p-4">
            <p className="text-sm text-gray-500">
              Nomor Pesanan
            </p>
            <p className="mt-1 text-lg font-bold text-gray-900">
              {orderNumber}
            </p>
          </div>
        )}

        <div className="mt-6 rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-left">
          <p className="font-semibold text-yellow-800">
            Status Pembayaran: Belum Dibayar
          </p>
          <p className="mt-2 text-sm text-yellow-700">
            Pembayaran online seperti QRIS dan Virtual Account
            akan kita hubungkan pada tahap integrasi payment gateway.
          </p>
        </div>

        <Link
          href="/"
          className="mt-8 inline-block w-full rounded-lg bg-black px-6 py-3 font-semibold text-white hover:bg-gray-800"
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
        <main className="flex min-h-screen items-center justify-center">
          Memuat informasi pesanan...
        </main>
      }
    >
      <CheckoutSuccessContent />
    </Suspense>
  );
}
