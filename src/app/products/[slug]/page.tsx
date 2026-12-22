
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
      <main className="flex min-h-screen items-center justify-center bg-[#101820]">
        <p className="text-sm font-semibold text-[#70E1F5]">
          Loading product...
        </p>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#101820] px-5 text-center text-[#EAFBFF]">
        <h1 className="text-2xl font-black">Product Not Found</h1>
        <p className="mt-3 text-sm text-[#A8BAC5]">{error}</p>
        <Link
          href="/"
          className="mt-6 rounded-full bg-[#00B8D9] px-7 py-3 text-sm font-black text-[#101820] transition hover:bg-[#70E1F5]"
        >
          Back to Home
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#101820] text-[#EAFBFF]">
      {/* NAVBAR */}
      <header className="border-b border-[#29414E] bg-[#101820]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-8">
          <Link href="/" className="text-2xl font-black tracking-tight">
            HANS<span className="text-[#00B8D9]">STORE.</span>
          </Link>

          <Link
            href="/cart"
            className="rounded-full border border-[#29414E] bg-[#172631] px-5 py-2.5 text-sm font-bold text-[#70E1F5] transition hover:border-[#00B8D9] hover:bg-[#203441]"
          >
            Cart →
          </Link>
        </div>
      </header>

      {/* PRODUCT DETAIL */}
      <section className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-16">
        <div className="mb-8 text-xs text-[#8197A5]">
          <Link href="/" className="transition hover:text-[#00B8D9]">
            Home
          </Link>
          {" / "}
          {product.categories?.name || "Products"}
          {" / "}
          <span className="text-[#70E1F5]">{product.name}</span>
        </div>

        <div className="grid gap-10 md:grid-cols-2 md:gap-16">
          {/* PRODUCT IMAGE */}
          <div className="relative aspect-square overflow-hidden rounded-3xl border border-[#29414E] bg-[#172631] shadow-[0_0_40px_rgba(0,184,217,0.06)]">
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
              <div className="flex h-full items-center justify-center text-sm text-[#8197A5]">
                No Product Image
              </div>
            )}
          </div>

          {/* PRODUCT INFORMATION */}
          <div className="flex flex-col justify-center">
            <p className="text-xs font-black uppercase tracking-[0.3em] text-[#00B8D9]">
              {product.categories?.name || "Footwear"}
            </p>

            <h1 className="mt-4 text-3xl font-black leading-tight md:text-5xl">
              {product.name}
            </h1>

            <p className="mt-4 text-sm text-[#8197A5]">
              SKU: {product.sku}
            </p>

            <p className="mt-7 text-3xl font-black text-[#70E1F5]">
              {formatPrice(Number(product.price))}
            </p>

            <div className="my-8 border-t border-[#29414E]" />

            <h2 className="text-sm font-bold text-[#EAFBFF]">
              Product Description
            </h2>

            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#A8BAC5]">
              {product.description || "No product description available."}
            </p>

            <div className="my-8 border-t border-[#29414E]" />

            {/* STOCK */}
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#EAFBFF]">
                Availability
              </span>

              {stock > 0 ? (
                <span className="rounded-full border border-[#00B8D9]/30 bg-[#00B8D9]/10 px-3 py-1.5 text-sm font-bold text-[#70E1F5]">
                  In Stock ({stock} units)
                </span>
              ) : (
                <span className="rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-sm font-bold text-red-400">
                  Out of Stock
                </span>
              )}
            </div>

            {/* QUANTITY */}
            <div className="mt-8">
              <label className="text-sm font-bold">Quantity</label>

              <div className="mt-3 flex items-center gap-4">
                <button
                  onClick={() => {
                    setQuantity((current) => Math.max(1, current - 1));
                    setCartMessage("");
                  }}
                  disabled={quantity <= 1}
                  className="h-11 w-11 rounded-lg border border-[#29414E] bg-[#172631] text-lg font-bold transition hover:border-[#00B8D9] hover:text-[#70E1F5] disabled:opacity-30"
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
                  className="h-11 w-11 rounded-lg border border-[#29414E] bg-[#172631] text-lg font-bold transition hover:border-[#00B8D9] hover:text-[#70E1F5] disabled:opacity-30"
                >
                  +
                </button>
              </div>
            </div>

            {/* ADD TO CART */}
            <button
              onClick={handleAddToCart}
              disabled={stock <= 0}
              className="mt-8 w-full rounded-xl border border-[#00B8D9] bg-[#00B8D9] py-4 text-sm font-black text-[#101820] shadow-[0_0_20px_rgba(0,184,217,0.15)] transition duration-300 hover:bg-[#70E1F5] hover:shadow-[0_0_30px_rgba(0,184,217,0.3)] disabled:cursor-not-allowed disabled:border-[#29414E] disabled:bg-[#29414E] disabled:text-[#8197A5] disabled:shadow-none"
            >
              {stock > 0 ? "ADD TO CART" : "OUT OF STOCK"}
            </button>

            {cartMessage && (
              <p
                className={`mt-4 rounded-lg border p-3 text-center text-sm font-semibold ${
                  cartMessage.includes("berhasil")
                    ? "border-[#00B8D9]/30 bg-[#00B8D9]/10 text-[#70E1F5]"
                    : "border-red-500/30 bg-red-500/10 text-red-400"
                }`}
              >
                {cartMessage}
              </p>
            )}

            <p className="mt-4 text-center text-xs text-[#8197A5]">
              Secure shopping experience with HansStore.
            </p>
          </div>
        </div>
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
