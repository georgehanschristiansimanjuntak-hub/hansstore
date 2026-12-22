
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";

type Product = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  description: string | null;
  price: number;
  image_url: string | null;
  categories: {
    name: string;
    slug: string;
  } | null;
};

type Category = {
  id: string;
  name: string;
  slug: string;
};

export default function HomePage() {
  const supabase = useMemo(() => createClient(), []);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const formatPrice = (price: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(price);

  const loadStore = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [productsResult, categoriesResult] = await Promise.all([
        supabase
          .from("products")
          .select(
            "id, name, slug, sku, description, price, image_url, categories(name, slug)"
          )
          .eq("is_active", true)
          .order("created_at", { ascending: false }),

        supabase
          .from("categories")
          .select("id, name, slug")
          .order("name", { ascending: true }),
      ]);

      if (productsResult.error) throw productsResult.error;
      if (categoriesResult.error) throw categoriesResult.error;

      setProducts((productsResult.data || []) as unknown as Product[]);
      setCategories(categoriesResult.data || []);
    } catch (err) {
      console.error("Store loading error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengambil data produk."
      );
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadStore();
  }, [loadStore]);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === "all") {
      return products;
    }

    return products.filter(
      (product) =>
        product.categories?.slug === selectedCategory
    );
  }, [products, selectedCategory]);

  return (
    <main className="min-h-screen bg-white text-neutral-900">
      {/* NAVBAR */}
      <header className="sticky top-0 z-50 border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-8">
          <Link href="/" className="text-2xl font-black tracking-tight">
            HANS<span className="text-neutral-400">STORE.</span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-medium md:flex">
            <Link href="/" className="hover:text-neutral-500">
              Home
            </Link>
            <a href="#products" className="hover:text-neutral-500">
              Shop
            </a>
            <a href="#categories" className="hover:text-neutral-500">
              Categories
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-full bg-neutral-950 px-5 py-2.5 text-xs font-bold text-white hover:bg-neutral-700"
            >
              Admin Login
            </Link>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="bg-neutral-950 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 md:grid-cols-2 md:px-8 md:py-28">
          <div>
            <p className="mb-5 text-xs font-bold uppercase tracking-[0.35em] text-neutral-400">
              Welcome to HansStore
            </p>

            <h1 className="max-w-xl text-5xl font-black leading-tight tracking-tight md:text-7xl">
              FIND YOUR
              <br />
              OWN STYLE.
            </h1>

            <p className="mt-6 max-w-md text-sm leading-7 text-neutral-400 md:text-base">
              Discover your favorite footwear. Find the perfect pair that
              matches your style and everyday lifestyle.
            </p>

            <a
              href="#products"
              className="mt-9 inline-flex rounded-full bg-white px-8 py-4 text-sm font-bold text-neutral-950 transition hover:bg-neutral-200"
            >
              SHOP NOW →
            </a>
          </div>

          <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-neutral-800 bg-neutral-900 p-10">
            <div className="text-center">
              <p className="text-6xl font-black tracking-tighter md:text-8xl">
                HS.
              </p>
              <p className="mt-4 text-xs font-semibold uppercase tracking-[0.4em] text-neutral-400">
                Step Into Your Style
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section
        id="categories"
        className="mx-auto max-w-7xl px-5 py-16 md:px-8"
      >
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-neutral-400">
            Explore
          </p>
          <h2 className="mt-2 text-3xl font-black">Shop by Category</h2>
        </div>

        {categories.length === 0 ? (
          <p className="text-sm text-neutral-500">
            No categories available yet.
          </p>
        ) : (
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setSelectedCategory("all")}
              className={`rounded-full border px-6 py-3 text-sm font-semibold transition ${
                selectedCategory === "all"
                  ? "border-neutral-950 bg-neutral-950 text-white"
                  : "border-neutral-200 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white"
              }`}
            >
              All
            </button>

            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.slug)}
                className={`rounded-full border px-6 py-3 text-sm font-semibold transition ${
                  selectedCategory === category.slug
                    ? "border-neutral-950 bg-neutral-950 text-white"
                    : "border-neutral-200 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white"
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* PRODUCTS */}
      <section id="products" className="bg-neutral-50">
        <div className="mx-auto max-w-7xl px-5 py-16 md:px-8">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-neutral-400">
                Our Collection
              </p>
              <h2 className="mt-2 text-3xl font-black">
                {selectedCategory === "all"
                  ? "Featured Products"
                  : categories.find(
                      (category) => category.slug === selectedCategory
                    )?.name || "Products"}
              </h2>
              <p className="mt-2 text-sm text-neutral-500">
                Discover our latest collection.
              </p>
            </div>

            <span className="text-sm text-neutral-500">
              {filteredProducts.length} Products
            </span>
          </div>

          {loading ? (
            <div className="py-20 text-center text-sm text-neutral-500">
              Loading products...
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
              {error}
              <button
                onClick={loadStore}
                className="ml-3 font-bold underline"
              >
                Try Again
              </button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-xl border border-neutral-200 bg-white py-20 text-center">
              <h3 className="text-xl font-bold">
                No Products in This Category
              </h3>
              <p className="mt-2 text-sm text-neutral-500">
                There are currently no products in this category.
                Please check back later.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((product) => (
                <article
                  key={product.id}
                  className="overflow-hidden rounded-xl border border-neutral-200 bg-white transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="relative aspect-square bg-neutral-100">
                    {product.image_url ? (
                      <Image
                        src={product.image_url}
                        alt={product.name}
                        fill
                        unoptimized
                        className="object-cover"
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-neutral-400">
                        No Product Image
                      </div>
                    )}
                  </div>

                  <div className="p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                      {product.categories?.name || "Uncategorized"}
                    </p>

                    <h3 className="mt-2 text-base font-bold">
                      {product.name}
                    </h3>

                    <p className="mt-2 text-sm font-bold">
                      {formatPrice(Number(product.price))}
                    </p>

                    <p className="mt-2 text-xs text-neutral-400">
                      SKU: {product.sku}
                    </p>

                    <Link
                      href={`/products/${product.slug}`}
                      className="mt-5 block w-full rounded-lg bg-neutral-950 py-3 text-center text-xs font-bold text-white transition hover:bg-neutral-700"
                    >
                      VIEW PRODUCT →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-neutral-950 px-5 py-10 text-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <p className="text-xl font-black">
              HANS<span className="text-neutral-500">STORE.</span>
            </p>
            <p className="mt-2 text-xs text-neutral-400">
              Step Into Your Style.
            </p>
          </div>

          <p className="text-xs text-neutral-500">
            © {new Date().getFullYear()} HansStore. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}
