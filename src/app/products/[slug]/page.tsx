
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useCart } from "@/context/CartContext";

type Product = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  description: string | null;
  price: number;
  image_url: string | null;
  category_id: string | null;
  categories: {
    name: string;
    slug: string;
  } | null;
};

export default function ProductDetailPage() {
  const params = useParams();
  const slug = params.slug as string;
  const supabase = useMemo(() => createClient(), []);
  const { addToCart } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [stock, setStock] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cartMessage, setCartMessage] = useState("");

  const formatPrice = (price: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(price);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { data, error: productError } = await supabase
        .from("products")
        .select(
          "id, name, slug, sku, description, price, image_url, category_id, categories(name, slug)"
        )
        .eq("slug", slug)
        .eq("is_active", true)
        .single();

      if (productError) throw productError;

      const selectedProduct = data as unknown as Product;
      setProduct(selectedProduct);

      const { data: inventoryData, error: inventoryError } = await supabase
        .from("inventory")
        .select("quantity")
        .eq("product_id", selectedProduct.id);

      if (inventoryError) throw inventoryError;

      const totalStock = (inventoryData || []).reduce(
        (sum, item) => sum + Number(item.quantity || 0),
        0
      );

      setStock(totalStock);
      setQuantity(1);
    } catch (err) {
      console.error("Product detail error:", err);
      setError("Produk tidak ditemukan atau sedang tidak tersedia.");
    } finally {
      setLoading(false);
    }
  }, [supabase, slug]);

  useEffect(() => {
    if (slug) loadProduct();
  }, [slug, loadProduct]);

  const handleAddToCart = () => {
    if (!product || stock <= 0) return;

    const success = addToCart(
      {
        id: product.id,
        name: product.name,
        slug: product.slug,
        sku: product.sku,
        price: Number(product.price),
        image_url: product.image_url,
        stock: stock,
      },
      quantity
    );

    if (success) {
      setCartMessage(
        `${quantity} produk berhasil ditambahkan ke keranjang!`
      );
    } else {
      setCartMessage(
        `Jumlah melebihi stok tersedia. Stok saat ini hanya ${stock} unit.`
      );
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white">
        <p className="text-sm text-neutral-500">Loading product...</p>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-white px-5 text-center">
        <h1 className="text-2xl font-black">Product Not Found</h1>
        <p className="mt-3 text-sm text-neutral-500">{error}</p>
        <Link
          href="/"
          className="mt-6 rounded-full bg-neutral-950 px-7 py-3 text-sm font-bold text-white"
        >
          Back to Home
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white text-neutral-900">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-8">
          <Link href="/" className="text-2xl font-black tracking-tight">
            HANS<span className="text-neutral-400">STORE.</span>
          </Link>

          <Link
            href="/cart"
            className="text-sm font-bold hover:text-neutral-500"
          >
            Cart →
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-16">
        <div className="mb-8 text-xs text-neutral-400">
          <Link href="/" className="hover:text-neutral-900">
            Home
          </Link>
          {" / "}
          {product.categories?.name || "Products"}
          {" / "}
          <span className="text-neutral-900">{product.name}</span>
        </div>

        <div className="grid gap-10 md:grid-cols-2 md:gap-16">
          <div className="relative aspect-square overflow-hidden rounded-2xl bg-neutral-100">
            {product.image_url ? (
              <Image
                src={product.image_url}
                alt={product.name}
                fill
                unoptimized
                priority
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 50vw"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-neutral-400">
                No Product Image
              </div>
            )}
          </div>

          <div className="flex flex-col justify-center">
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-neutral-400">
              {product.categories?.name || "Footwear"}
            </p>

            <h1 className="mt-4 text-3xl font-black leading-tight md:text-5xl">
              {product.name}
            </h1>

            <p className="mt-4 text-sm text-neutral-400">
              SKU: {product.sku}
            </p>

            <p className="mt-7 text-2xl font-bold">
              {formatPrice(Number(product.price))}
            </p>

            <div className="my-8 border-t border-neutral-200" />

            <h2 className="text-sm font-bold">Product Description</h2>

            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-neutral-500">
              {product.description || "No product description available."}
            </p>

            <div className="my-8 border-t border-neutral-200" />

            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Availability</span>

              {stock > 0 ? (
                <span className="text-sm font-semibold text-green-600">
                  In Stock ({stock} units)
                </span>
              ) : (
                <span className="text-sm font-semibold text-red-600">
                  Out of Stock
                </span>
              )}
            </div>

            <div className="mt-8">
              <label className="text-sm font-bold">Quantity</label>

              <div className="mt-3 flex items-center gap-4">
                <button
                  onClick={() => {
                    setQuantity((current) => Math.max(1, current - 1));
                    setCartMessage("");
                  }}
                  disabled={quantity <= 1}
                  className="h-11 w-11 rounded-lg border border-neutral-200 text-lg disabled:opacity-30"
                >
                  -
                </button>

                <span className="min-w-8 text-center font-bold">
                  {quantity}
                </span>

                <button
                  onClick={() => {
                    setQuantity((current) =>
                      Math.min(stock, current + 1)
                    );
                    setCartMessage("");
                  }}
                  disabled={quantity >= stock}
                  className="h-11 w-11 rounded-lg border border-neutral-200 text-lg disabled:opacity-30"
                >
                  +
                </button>
              </div>
            </div>

            <button
              onClick={handleAddToCart}
              disabled={stock <= 0}
              className="mt-8 w-full rounded-xl bg-neutral-950 py-4 text-sm font-bold text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:bg-neutral-300"
            >
              {stock > 0 ? "ADD TO CART" : "OUT OF STOCK"}
            </button>

            {cartMessage && (
              <p className="mt-4 rounded-lg bg-green-50 p-3 text-center text-sm font-semibold text-green-700">
                {cartMessage}
              </p>
            )}

            <p className="mt-4 text-center text-xs text-neutral-400">
              Secure shopping experience with HansStore.
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-neutral-200 px-5 py-8">
        <div className="mx-auto max-w-7xl text-center text-xs text-neutral-400">
          © {new Date().getFullYear()} HansStore. All rights reserved.
        </div>
      </footer>
    </main>
  );
}
