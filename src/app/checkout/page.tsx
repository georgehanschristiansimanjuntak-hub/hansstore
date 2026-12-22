
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useCart } from "@/context/CartContext";

const SHIPPING_FEE = 15000;

export default function CheckoutPage() {
  const router = useRouter();
  const { cartItems, subtotal, clearCart } = useCart();

  const [shippingName, setShippingName] = useState("");
  const [shippingPhone, setShippingPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [shippingPostalCode, setShippingPostalCode] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const total = subtotal + SHIPPING_FEE;

  async function handleCheckout(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (cartItems.length === 0) {
      setErrorMessage("Keranjang belanja masih kosong.");
      return;
    }

    const invalidStock = cartItems.some(
      (item) =>
        item.stock <= 0 ||
        item.quantity < 1 ||
        item.quantity > item.stock
    );

    if (invalidStock) {
      setErrorMessage(
        "Ada produk yang stoknya tidak mencukupi. Silakan periksa keranjang."
      );
      return;
    }

    try {
      setLoading(true);
      setErrorMessage("");

      const supabase = createClient();

      const { data, error } = await (supabase as any).rpc(
        "create_checkout_order",
        {
          p_items: cartItems.map((item) => ({
            product_id: item.id,
            quantity: item.quantity,
          })),
          p_shipping_name: shippingName.trim(),
          p_shipping_phone: shippingPhone.trim(),
          p_shipping_address: shippingAddress.trim(),
          p_shipping_city: shippingCity.trim(),
          p_shipping_postal_code: shippingPostalCode.trim(),
          p_notes: notes.trim() || null,
        }
      );

      if (error) {
        throw new Error(error.message);
      }

      const result = Array.isArray(data) ? data[0] : data;

      if (!result?.success || !result?.order_number) {
        throw new Error(
          result?.message || "Pesanan gagal dibuat."
        );
      }

      clearCart();

      router.push(
        `/checkout/success?order=${encodeURIComponent(
          result.order_number
        )}`
      );
    } catch (error) {
      console.error("Checkout error:", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat membuat pesanan."
      );

      setLoading(false);
    }
  }

  if (cartItems.length === 0) {
    return (
      <main className="min-h-screen bg-gray-50 px-4 py-16">
        <div className="mx-auto max-w-lg rounded-2xl bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-gray-900">
            Keranjang Kosong
          </h1>

          <p className="mt-3 text-gray-600">
            Tambahkan produk ke keranjang sebelum melakukan checkout.
          </p>

          <Link
            href="/products"
            className="mt-6 inline-block rounded-xl bg-black px-6 py-3 font-semibold text-white"
          >
            Belanja Sekarang
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-8 text-3xl font-bold text-gray-900">
          Checkout
        </h1>

        <form
          onSubmit={handleCheckout}
          className="grid gap-8 lg:grid-cols-3"
        >
          <section className="space-y-6 lg:col-span-2">
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h2 className="mb-6 text-xl font-bold text-gray-900">
                Informasi Pengiriman
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Nama Penerima
                  </label>
                  <input
                    required
                    value={shippingName}
                    onChange={(e) => setShippingName(e.target.value)}
                    placeholder="Nama lengkap penerima"
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-black"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Nomor WhatsApp / HP
                  </label>
                  <input
                    required
                    type="tel"
                    value={shippingPhone}
                    onChange={(e) => setShippingPhone(e.target.value)}
                    placeholder="Contoh: 081234567890"
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-black"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Alamat Lengkap
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Nama jalan, nomor rumah, kelurahan, kecamatan"
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-black"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Kota / Kabupaten
                    </label>
                    <input
                      required
                      value={shippingCity}
                      onChange={(e) => setShippingCity(e.target.value)}
                      placeholder="Contoh: Medan"
                      className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-black"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Kode Pos
                    </label>
                    <input
                      required
                      value={shippingPostalCode}
                      onChange={(e) =>
                        setShippingPostalCode(e.target.value)
                      }
                      placeholder="Contoh: 20111"
                      className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-black"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Catatan Pesanan (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Catatan tambahan untuk pesanan"
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-black"
                  />
                </div>
              </div>
            </div>

            <Link
              href="/cart"
              className="inline-block text-sm font-medium text-gray-600 hover:text-black"
            >
              ← Kembali ke Keranjang
            </Link>
          </section>

          <aside className="h-fit rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-xl font-bold text-gray-900">
              Ringkasan Pesanan
            </h2>

            <div className="space-y-4">
              {cartItems.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between gap-4 text-sm"
                >
                  <div>
                    <p className="font-medium text-gray-900">
                      {item.name}
                    </p>
                    <p className="text-gray-500">
                      {item.quantity} × Rp{" "}
                      {item.price.toLocaleString("id-ID")}
                    </p>
                  </div>

                  <p className="whitespace-nowrap font-semibold text-gray-900">
                    Rp{" "}
                    {(item.price * item.quantity).toLocaleString("id-ID")}
                  </p>
                </div>
              ))}
            </div>

            <div className="my-5 border-t border-gray-200" />

            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Subtotal</span>
                <span className="font-medium">
                  Rp {subtotal.toLocaleString("id-ID")}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-600">Ongkos Kirim</span>
                <span className="font-medium">
                  Rp {SHIPPING_FEE.toLocaleString("id-ID")}
                </span>
              </div>

              <div className="flex justify-between border-t border-gray-200 pt-4 text-base font-bold">
                <span>Total</span>
                <span>
                  Rp {total.toLocaleString("id-ID")}
                </span>
              </div>
            </div>

            {errorMessage && (
              <div className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-600">
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || cartItems.length === 0}
              className="mt-6 w-full rounded-xl bg-black px-6 py-4 font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "MEMPROSES PESANAN..." : "BUAT PESANAN"}
            </button>

            <p className="mt-3 text-center text-xs text-gray-500">
              Pembayaran dilanjutkan melalui Midtrans setelah pesanan dibuat.
            </p>
          </aside>
        </form>
      </div>
    </main>
  );
}
