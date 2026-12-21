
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
    <main className="min-h-screen bg-neutral-50 text-neutral-900">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-8">
          <Link href="/" className="text-2xl font-black tracking-tight">
            HANS<span className="text-neutral-400">STORE.</span>
          </Link>

          <Link
            href="/"
            className="text-sm font-semibold hover:text-neutral-500"
          >
            ← Continue Shopping
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-12 md:px-8">
        <div className="mb-10 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-neutral-400">
              Your Shopping Bag
            </p>

            <h1 className="mt-3 text-3xl font-black md:text-4xl">
              Shopping Cart
            </h1>

            <p className="mt-2 text-sm text-neutral-500">
              {cartCount} item(s) in your cart
            </p>
          </div>

          {cartItems.length > 0 && (
            <button
              onClick={clearCart}
              className="text-xs font-bold text-red-500 hover:text-red-700"
            >
              CLEAR CART
            </button>
          )}
        </div>

        {cartItems.length === 0 ? (
          <div className="rounded-2xl border border-neutral-200 bg-white px-6 py-20 text-center">
            <div className="text-5xl">🛒</div>

            <h2 className="mt-6 text-xl font-black">
              Your cart is empty
            </h2>

            <p className="mt-3 text-sm text-neutral-500">
              You haven't added any products to your shopping cart yet.
            </p>

            <Link
              href="/"
              className="mt-8 inline-block rounded-xl bg-neutral-950 px-8 py-4 text-sm font-bold text-white hover:bg-neutral-700"
            >
              START SHOPPING
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              {cartItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-5 rounded-2xl border border-neutral-200 bg-white p-5 sm:flex-row"
                >
                  <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-neutral-100 sm:h-36 sm:w-36 sm:shrink-0">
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
                      <div className="flex h-full items-center justify-center text-xs text-neutral-400">
                        No Image
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <Link
                        href={`/products/${item.slug}`}
                        className="text-lg font-black hover:text-neutral-500"
                      >
                        {item.name}
                      </Link>

                      <p className="mt-2 text-xs text-neutral-400">
                        SKU: {item.sku}
                      </p>

                      <p className="mt-3 text-sm font-bold">
                        {formatPrice(item.price)}
                      </p>

                      <p className="mt-2 text-xs text-neutral-500">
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
                          className="h-9 w-9 rounded-lg border border-neutral-200 text-lg disabled:opacity-30"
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
                          className="h-9 w-9 rounded-lg border border-neutral-200 text-lg disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          +
                        </button>
                      </div>

                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="text-xs font-bold text-red-500 hover:text-red-700"
                      >
                        REMOVE
                      </button>
                    </div>

                    {item.quantity >= item.stock && (
                      <p className="mt-3 text-xs text-orange-600">
                        Maximum available stock reached.
                      </p>
                    )}
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-xs text-neutral-400">Subtotal</p>

                    <p className="mt-2 font-black">
                      {formatPrice(item.price * item.quantity)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <aside className="h-fit rounded-2xl border border-neutral-200 bg-white p-6">
              <h2 className="text-lg font-black">Order Summary</h2>

              <div className="my-6 border-t border-neutral-200" />

              <div className="flex justify-between text-sm">
                <span className="text-neutral-500">
                  Subtotal ({cartCount} items)
                </span>

                <span className="font-bold">
                  {formatPrice(subtotal)}
                </span>
              </div>

              <div className="mt-4 flex justify-between text-sm">
                <span className="text-neutral-500">Shipping</span>

                <span className="text-neutral-400">
                  Calculated at checkout
                </span>
              </div>

              <div className="my-6 border-t border-neutral-200" />

              <div className="flex items-center justify-between">
                <span className="font-bold">Total</span>

                <span className="text-xl font-black">
                  {formatPrice(subtotal)}
                </span>
              </div>

              <button
                disabled
                className="mt-7 w-full cursor-not-allowed rounded-xl bg-neutral-950 py-4 text-sm font-bold text-white opacity-50"
              >
                PROCEED TO CHECKOUT — COMING SOON
              </button>

              <p className="mt-4 text-center text-xs leading-6 text-neutral-400">
                Shipping costs will be calculated during checkout.
              </p>
            </aside>
          </div>
        )}
      </section>

      <footer className="border-t border-neutral-200 bg-white px-5 py-8">
        <div className="mx-auto max-w-7xl text-center text-xs text-neutral-400">
          © {new Date().getFullYear()} HansStore. All rights reserved.
        </div>
      </footer>
    </main>
  );
}
