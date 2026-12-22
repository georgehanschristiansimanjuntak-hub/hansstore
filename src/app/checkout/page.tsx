
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useCart } from "@/context/CartContext";

const SHIPPING_FEE = 15000;

const inputClass =
  "w-full rounded-xl border border-[#29414E] bg-[#101820] px-4 py-3 text-[#EAFBFF] placeholder:text-[#8197A5] outline-none transition focus:border-[#00B8D9] focus:ring-2 focus:ring-[#00B8D9]/20";

const labelClass = "mb-2 block text-sm font-medium text-[#A8BAC5]";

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
      <main className="min-h-screen bg-[#101820] px-4 py-16 text-[#EAFBFF]">
        <div className="mx-auto max-w-lg rounded-2xl border border-[#29414E] bg-[#172631] p-8 text-center shadow-[0_0_35px_rgba(0,184,217,0.08)]">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#00B8D9]/30 bg-[#00B8D9]/10 text-3xl text-[#00B8D9]">
            🛒
          </div>

          <h1 className="text-2xl font-bold">
            Keranjang Kosong
          </h1>

          <p className="mt-3 text-[#A8BAC5]">
            Tambahkan produk ke keranjang sebelum melakukan checkout.
          </p>

          <Link
            href="/products"
            className="mt-6 inline-block rounded-xl bg-[#00B8D9] px-6 py-3 font-bold text-[#101820] transition hover:bg-[#70E1F5]"
          >
            Belanja Sekarang
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#101820] px-4 py-10 text-[#EAFBFF]">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="mb-2 text-xs font-bold tracking-[0.3em] text-[#00B8D9]">
            THE FUTURE GAME
          </p>

          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
            CHECKOUT
          </h1>

          <p className="mt-2 text-sm text-[#A8BAC5]">
            Lengkapi informasi pengiriman untuk menyelesaikan pesananmu.
          </p>

          <div className="mt-5 h-1 w-24 rounded-full bg-[#00B8D9] shadow-[0_0_12px_#00B8D9]" />
        </div>

        <form
          onSubmit={handleCheckout}
          className="grid gap-8 lg:grid-cols-3"
        >
          <section className="space-y-6 lg:col-span-2">
            <div className="rounded-2xl border border-[#29414E] bg-[#172631] p-6 shadow-[0_0_30px_rgba(0,184,217,0.04)]">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00B8D9]/10 text-[#00B8D9]">
                  <span className="text-xl">📦</span>
                </div>

                <div>
                  <h2 className="text-xl font-bold">
                    Informasi Pengiriman
                  </h2>
                  <p className="text-xs text-[#8197A5]">
                    SHIPPING INFORMATION
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <label className={labelClass}>
                    Nama Penerima
                  </label>
                  <input
                    required
                    value={shippingName}
                    onChange={(e) => setShippingName(e.target.value)}
                    placeholder="Nama lengkap penerima"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Nomor WhatsApp / HP
                  </label>
                  <input
                    required
                    type="tel"
                    value={shippingPhone}
                    onChange={(e) => setShippingPhone(e.target.value)}
                    placeholder="Contoh: 081234567890"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Alamat Lengkap
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Nama jalan, nomor rumah, kelurahan, kecamatan"
                    className={inputClass}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>
                      Kota / Kabupaten
                    </label>
                    <input
                      required
                      value={shippingCity}
                      onChange={(e) => setShippingCity(e.target.value)}
                      placeholder="Contoh: Medan"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Kode Pos
                    </label>
                    <input
                      required
                      value={shippingPostalCode}
                      onChange={(e) =>
                        setShippingPostalCode(e.target.value)
                      }
                      placeholder="Contoh: 20111"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>
                    Catatan Pesanan (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Catatan tambahan untuk pesanan"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            <Link
              href="/cart"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#A8BAC5] transition hover:text-[#00B8D9]"
            >
              ← Kembali ke Keranjang
            </Link>
          </section>

          <aside className="h-fit rounded-2xl border border-[#29414E] bg-[#172631] p-6 shadow-[0_0_30px_rgba(0,184,217,0.06)]">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00B8D9]/10 text-[#00B8D9]">
                <span className="text-xl">🧾</span>
              </div>

              <div>
                <h2 className="text-xl font-bold">
                  Ringkasan Pesanan
                </h2>
                <p className="text-xs text-[#8197A5]">
                  ORDER SUMMARY
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {cartItems.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between gap-4 text-sm"
                >
                  <div>
                    <p className="font-semibold text-[#EAFBFF]">
                      {item.name}
                    </p>
                    <p className="mt-1 text-[#8197A5]">
                      {item.quantity} × Rp{" "}
                      {item.price.toLocaleString("id-ID")}
                    </p>
                  </div>

                  <p className="whitespace-nowrap font-bold text-[#EAFBFF]">
                    Rp{" "}
                    {(item.price * item.quantity).toLocaleString("id-ID")}
                  </p>
                </div>
              ))}
            </div>

            <div className="my-5 border-t border-[#29414E]" />

            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[#A8BAC5]">Subtotal</span>
                <span className="font-medium text-[#EAFBFF]">
                  Rp {subtotal.toLocaleString("id-ID")}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-[#A8BAC5]">Ongkos Kirim</span>
                <span className="font-medium text-[#EAFBFF]">
                  Rp {SHIPPING_FEE.toLocaleString("id-ID")}
                </span>
              </div>

              <div className="flex justify-between border-t border-[#29414E] pt-4 text-base font-bold">
                <span>Total Pembayaran</span>
                <span className="text-[#00B8D9]">
                  Rp {total.toLocaleString("id-ID")}
                </span>
              </div>
            </div>

            {errorMessage && (
              <div className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || cartItems.length === 0}
              className="mt-6 w-full rounded-xl bg-[#00B8D9] px-6 py-4 font-black tracking-wide text-[#101820] shadow-[0_0_20px_rgba(0,184,217,0.18)] transition hover:bg-[#70E1F5] hover:shadow-[0_0_25px_rgba(0,184,217,0.35)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "MEMPROSES PESANAN..." : "BUAT PESANAN →"}
            </button>

            <p className="mt-4 text-center text-xs leading-relaxed text-[#8197A5]">
              Pembayaran dilanjutkan melalui Midtrans setelah pesanan dibuat.
            </p>

            <div className="mt-5 flex items-center justify-center gap-2 border-t border-[#29414E] pt-4 text-xs text-[#8197A5]">
              <span className="text-[#00B8D9]">🔒</span>
              Secure Checkout
            </div>
          </aside>
        </form>
      </div>
    </main>
  );
}
