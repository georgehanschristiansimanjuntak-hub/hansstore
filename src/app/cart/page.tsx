
"use client";

import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/context/CartContext";

export default function CartPage() {
  const {
    cartItems,
    cartCount,
    subtotal,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  const formatPrice = (price: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(price);

  return (
    <main className="min-h-screen bg-[#101820] text-[#EAFBFF]">
      {/* NAVBAR */}
      <header className="border-b border-[#29414E] bg-[#101820]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-8">
          <Link href="/" className="text-2xl font-black tracking-tight">
            HANS<span className="text-[#00B8D9]">STORE.</span>
          </Link>

          <Link
            href="/"
            className="text-sm font-semibold text-[#A8BAC5] transition hover:text-[#00B8D9]"
          >
            ← Continue Shopping
          </Link>
        </div>
      </header>

      {/* CART CONTENT */}
      <section className="mx-auto max-w-7xl px-5 py-12 md:px-8">
        <div className="mb-10 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.3em] text-[#00B8D9]">
              Your Shopping Bag
            </p>
            <h1 className="mt-3 text-3xl font-black md:text-4xl">
              Shopping Cart<span className="text-[#00B8D9]">.</span>
            </h1>
            <p className="mt-2 text-sm text-[#A8BAC5]">
              {cartCount} item(s) in your cart
            </p>
          </div>

          {cartItems.length > 0 && (
            <button
              onClick={clearCart}
              className="text-xs font-bold text-red-400 transition hover:text-red-300"
            >
              CLEAR CART
            </button>
          )}
        </div>

        {/* EMPTY CART */}
        {cartItems.length === 0 ? (
          <div className="rounded-2xl border border-[#29414E] bg-[#172631] px-6 py-20 text-center">
            <div className="text-5xl">🛒</div>
            <h2 className="mt-6 text-xl font-black">
              Your cart is empty
            </h2>
            <p className="mt-3 text-sm text-[#A8BAC5]">
              You haven't added any products to your shopping cart yet.
            </p>
            <Link
              href="/"
              className="mt-8 inline-block rounded-xl border border-[#00B8D9] bg-[#00B8D9] px-8 py-4 text-sm font-black text-[#101820] transition hover:bg-[#70E1F5] hover:shadow-[0_0_25px_rgba(0,184,217,0.25)]"
            >
              START SHOPPING
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-3">
            {/* CART ITEMS */}
            <div className="space-y-4 lg:col-span-2">
              {cartItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-5 rounded-2xl border border-[#29414E] bg-[#172631] p-5 transition hover:border-[#00B8D9]/50 sm:flex-row"
                >
                  <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[#203441] sm:h-36 sm:w-36 sm:shrink-0">
                    {item.image_url ? (
                      <Image
                        src={item.image_url}
                        alt={item.name}
                        fill
                        unoptimized
                        className="object-cover"
                        sizes="144px"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-[#8197A5]">
                        No Image
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <Link
                        href={`/products/${item.slug}`}
                        className="text-lg font-black transition hover:text-[#00B8D9]"
                      >
                        {item.name}
                      </Link>

                      <p className="mt-2 text-xs text-[#8197A5]">
                        SKU: {item.sku}
                      </p>

                      <p className="mt-3 text-sm font-bold text-[#70E1F5]">
                        {formatPrice(item.price)}
                      </p>

                      <p className="mt-2 text-xs text-[#A8BAC5]">
                        Available stock: {item.stock} units
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() =>
                            updateQuantity(item.id, item.quantity - 1)
                          }
                          disabled={item.quantity <= 1}
                          className="h-9 w-9 rounded-lg border border-[#29414E] bg-[#203441] text-lg font-bold transition hover:border-[#00B8D9] hover:text-[#70E1F5] disabled:opacity-30"
                        >
                          -
                        </button>

                        <span className="min-w-6 text-center text-sm font-bold">
                          {item.quantity}
                        </span>

                        <button
                          onClick={() =>
                            updateQuantity(item.id, item.quantity + 1)
                          }
                          disabled={item.quantity >= item.stock}
                          className="h-9 w-9 rounded-lg border border-[#29414E] bg-[#203441] text-lg font-bold transition hover:border-[#00B8D9] hover:text-[#70E1F5] disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          +
                        </button>
                      </div>

                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="text-xs font-bold text-red-400 transition hover:text-red-300"
                      >
                        REMOVE
                      </button>
                    </div>

                    {item.quantity >= item.stock && (
                      <p className="mt-3 text-xs text-orange-400">
                        Maximum available stock reached.
                      </p>
                    )}
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-xs text-[#8197A5]">Subtotal</p>
                    <p className="mt-2 font-black text-[#70E1F5]">
                      {formatPrice(item.price * item.quantity)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* ORDER SUMMARY */}
            <aside className="h-fit rounded-2xl border border-[#29414E] bg-[#172631] p-6 shadow-[0_0_30px_rgba(0,184,217,0.05)]">
              <h2 className="text-lg font-black">
                Order Summary<span className="text-[#00B8D9]">.</span>
              </h2>

              <div className="my-6 border-t border-[#29414E]" />

              <div className="flex justify-between text-sm">
                <span className="text-[#A8BAC5]">
                  Subtotal ({cartCount} items)
                </span>
                <span className="font-bold">
                  {formatPrice(subtotal)}
                </span>
              </div>

              <div className="mt-4 flex justify-between gap-3 text-sm">
                <span className="text-[#A8BAC5]">Shipping</span>
                <span className="text-right text-[#8197A5]">
                  Calculated at checkout
                </span>
              </div>

              <div className="my-6 border-t border-[#29414E]" />

              <div className="flex items-center justify-between">
                <span className="font-bold">Total</span>
                <span className="text-xl font-black text-[#70E1F5]">
                  {formatPrice(subtotal)}
                </span>
              </div>

              <Link
                href="/checkout"
                className="mt-7 block w-full rounded-xl border border-[#00B8D9] bg-[#00B8D9] py-4 text-center text-sm font-black text-[#101820] transition hover:bg-[#70E1F5] hover:shadow-[0_0_25px_rgba(0,184,217,0.25)]"
              >
                PROCEED TO CHECKOUT
              </Link>

              <p className="mt-4 text-center text-xs leading-6 text-[#8197A5]">
                Shipping costs will be calculated during checkout.
              </p>
            </aside>
          </div>
        )}
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#29414E] bg-[#0B1218] px-5 py-8">
        <div className="mx-auto max-w-7xl text-center text-xs text-[#8197A5]">
          © {new Date().getFullYear()} HansStore. All rights reserved.
        </div>
      </footer>
    </main>
  );
}
