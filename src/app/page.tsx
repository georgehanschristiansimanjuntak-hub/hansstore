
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
  category_id: string | null;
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
  const [isCustomerLoggedIn, setIsCustomerLoggedIn] = useState(false);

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
            "id, name, slug, sku, description, price, image_url, category_id"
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

      setProducts((productsResult.data || []) as Product[]);
      setCategories((categoriesResult.data || []) as Category[]);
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

  // CHECK CUSTOMER LOGIN
  useEffect(() => {
    let active = true;

    const checkCustomer = async (userId: string | null) => {
      if (!userId) {
        if (active) setIsCustomerLoggedIn(false);
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .maybeSingle();

      if (active) {
        setIsCustomerLoggedIn(
          !profileError && profile?.role === "customer"
        );
      }
    };

    const loadUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      await checkCustomer(user?.id || null);
    };

    loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      Promise.resolve().then(() => {
        checkCustomer(session?.user?.id || null);
      });
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  // FILTER PRODUCTS BY CATEGORY
  const filteredProducts = useMemo(() => {
    if (selectedCategory === "all") return products;

    const selectedCategoryData = categories.find(
      (category) => category.slug === selectedCategory
    );

    if (!selectedCategoryData) return [];

    return products.filter(
      (product) => product.category_id === selectedCategoryData.id
    );
  }, [products, categories, selectedCategory]);

  const buttonStyle =
    "rounded-full border px-6 py-3 text-sm font-bold transition duration-300";

  return (
    <main className="min-h-screen bg-[#101820] text-[#EAFBFF]">
      {/* NAVBAR */}
      <header className="sticky top-0 z-50 border-b border-[#29414E] bg-[#101820]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 md:px-8">
          <Link
            href="/"
            className="shrink-0 text-2xl font-black tracking-tight"
          >
            HANS<span className="text-[#00B8D9]">STORE.</span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-semibold text-[#A8BAC5] md:flex">
            <Link href="/" className="transition hover:text-[#00B8D9]">
              Home
            </Link>

            <Link href="/products" className="transition hover:text-[#00B8D9]">
              All Products
            </Link>

            <a href="#categories" className="transition hover:text-[#00B8D9]">
              Categories
            </a>

            <Link href="/cart" className="transition hover:text-[#00B8D9]">
              Shopping Cart
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {isCustomerLoggedIn ? (
              <>
                <Link
                  href="/account/orders"
                  className="hidden rounded-full border border-[#29414E] px-4 py-2.5 text-xs font-bold text-[#70E1F5] transition hover:border-[#00B8D9] hover:bg-[#172631] sm:inline-flex"
                >
                  My Orders
                </Link>

                <Link
                  href="/account"
                  className="rounded-full border border-[#00B8D9] bg-[#00B8D9] px-4 py-2.5 text-xs font-black text-[#101820] transition hover:bg-[#70E1F5] hover:shadow-[0_0_20px_rgba(0,184,217,0.35)]"
                >
                  My Account
                </Link>
              </>
            ) : (
              <Link
                href="/customer/login"
                className="rounded-full border border-[#00B8D9] bg-[#00B8D9] px-4 py-2.5 text-xs font-black text-[#101820] transition hover:bg-[#70E1F5] hover:shadow-[0_0_20px_rgba(0,184,217,0.35)]"
              >
                Customer Login
              </Link>
            )}

            <Link
              href="/login"
              className="hidden rounded-full border border-[#29414E] px-4 py-2.5 text-xs font-bold text-[#A8BAC5] transition hover:border-[#00B8D9] hover:text-[#70E1F5] sm:inline-flex"
            >
              Admin Login
            </Link>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="relative overflow-hidden border-b border-[#29414E] bg-[#101820]">
        <div className="pointer-events-none absolute -right-32 top-0 h-96 w-96 rounded-full bg-[#00B8D9]/10 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-40 left-0 h-80 w-80 rounded-full bg-[#00B8D9]/10 blur-[100px]" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 md:grid-cols-2 md:px-8 md:py-28">
          <div>
            <p className="mb-5 text-xs font-black uppercase tracking-[0.35em] text-[#00B8D9]">
              Welcome to HansStore
            </p>

            <h1 className="max-w-xl text-5xl font-black leading-tight tracking-tight md:text-7xl">
              LEVEL UP
              <br />
              YOUR <span className="text-[#00B8D9]">STYLE.</span>
            </h1>

            <p className="mt-6 max-w-md text-sm leading-7 text-[#A8BAC5] md:text-base">
              Discover your favorite footwear. Find the perfect pair that
              matches your style and takes your everyday look to the next level.
            </p>

            <Link
              href="/products"
              className="mt-9 inline-flex rounded-full bg-[#00B8D9] px-8 py-4 text-sm font-black text-[#101820] shadow-[0_0_25px_rgba(0,184,217,0.2)] transition duration-300 hover:bg-[#70E1F5] hover:shadow-[0_0_35px_rgba(0,184,217,0.4)]"
            >
              EXPLORE ALL PRODUCTS →
            </Link>
          </div>

          <div className="relative flex min-h-[280px] items-center justify-center overflow-hidden rounded-3xl border border-[#00B8D9]/30 bg-gradient-to-br from-[#1C3441] to-[#101820] p-10 shadow-[0_0_50px_rgba(0,184,217,0.08)]">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,184,217,0.13),transparent_65%)]" />

            <div className="relative text-center">
              <p className="text-7xl font-black tracking-tighter text-[#00B8D9] drop-shadow-[0_0_25px_rgba(0,184,217,0.4)] md:text-9xl">
                HS.
              </p>

              <p className="mt-4 text-xs font-bold uppercase tracking-[0.4em] text-[#70E1F5]">
                The Future Game
              </p>

              <p className="mt-2 text-xs text-[#A8BAC5]">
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
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#00B8D9]">
            Explore
          </p>

          <h2 className="mt-2 text-3xl font-black">
            Shop by Category<span className="text-[#00B8D9]">.</span>
          </h2>
        </div>

        {categories.length === 0 ? (
          <p className="text-sm text-[#A8BAC5]">
            No categories available yet.
          </p>
        ) : (
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setSelectedCategory("all")}
              className={`${buttonStyle} ${
                selectedCategory === "all"
                  ? "border-[#00B8D9] bg-[#00B8D9] text-[#101820] shadow-[0_0_20px_rgba(0,184,217,0.2)]"
                  : "border-[#29414E] bg-[#172631] text-[#A8BAC5] hover:border-[#00B8D9] hover:text-[#70E1F5]"
              }`}
            >
              All
            </button>

            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.slug)}
                className={`${buttonStyle} ${
                  selectedCategory === category.slug
                    ? "border-[#00B8D9] bg-[#00B8D9] text-[#101820] shadow-[0_0_20px_rgba(0,184,217,0.2)]"
                    : "border-[#29414E] bg-[#172631] text-[#A8BAC5] hover:border-[#00B8D9] hover:text-[#70E1F5]"
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* PRODUCTS */}
      <section id="products" className="border-y border-[#29414E] bg-[#131F29]">
        <div className="mx-auto max-w-7xl px-5 py-16 md:px-8">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.25em] text-[#00B8D9]">
                Our Collection
              </p>

              <h2 className="mt-2 text-3xl font-black">
                {selectedCategory === "all"
                  ? "Featured Products"
                  : categories.find(
                      (category) => category.slug === selectedCategory
                    )?.name || "Products"}
                <span className="text-[#00B8D9]">.</span>
              </h2>

              <p className="mt-2 text-sm text-[#A8BAC5]">
                Discover our latest collection.
              </p>
            </div>

            <span className="rounded-full border border-[#29414E] bg-[#172631] px-4 py-2 text-sm font-bold text-[#70E1F5]">
              {filteredProducts.length} Products
            </span>
          </div>

          {loading ? (
            <div className="py-20 text-center text-sm text-[#A8BAC5]">
              Loading products...
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-500/30 bg-red-950/30 p-6 text-sm text-red-300">
              {error}
              <button
                onClick={loadStore}
                className="ml-3 font-bold underline"
              >
                Try Again
              </button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-[#29414E] bg-[#172631] py-20 text-center">
              <h3 className="text-xl font-bold">
                No Products in This Category
              </h3>

              <p className="mt-2 text-sm text-[#A8BAC5]">
                There are currently no products in this category.
                Please check back later.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((product) => {
                const productCategory = categories.find(
                  (category) => category.id === product.category_id
                );

                return (
                  <article
                    key={product.id}
                    className="group overflow-hidden rounded-2xl border border-[#29414E] bg-[#172631] transition duration-300 hover:-translate-y-1 hover:border-[#00B8D9] hover:shadow-[0_0_25px_rgba(0,184,217,0.12)]"
                  >
                    <div className="relative aspect-square overflow-hidden bg-[#203441]">
                      {product.image_url ? (
                        <Image
                          src={product.image_url}
                          alt={product.name}
                          fill
                          unoptimized
                          className="object-cover transition duration-500 group-hover:scale-105"
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-[#A8BAC5]">
                          No Product Image
                        </div>
                      )}
                    </div>

                    <div className="p-5">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#00B8D9]">
                        {productCategory?.name || "Uncategorized"}
                      </p>

                      <h3 className="mt-2 text-base font-bold text-[#EAFBFF]">
                        {product.name}
                      </h3>

                      <p className="mt-2 text-sm font-black text-[#70E1F5]">
                        {formatPrice(Number(product.price))}
                      </p>

                      <p className="mt-2 text-xs text-[#8197A5]">
                        SKU: {product.sku}
                      </p>

                      <Link
                        href={`/products/${product.slug}`}
                        className="mt-5 block w-full rounded-lg border border-[#00B8D9] bg-[#00B8D9] py-3 text-center text-xs font-black text-[#101820] transition hover:bg-[#70E1F5] hover:shadow-[0_0_20px_rgba(0,184,217,0.25)]"
                      >
                        VIEW PRODUCT →
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* VIEW ALL PRODUCTS */}
          <div className="mt-12 flex justify-center">
            <Link
              href="/products"
              className="inline-flex items-center justify-center rounded-full border border-[#00B8D9] px-8 py-4 text-sm font-black text-[#00B8D9] transition hover:bg-[#00B8D9] hover:text-[#101820] hover:shadow-[0_0_25px_rgba(0,184,217,0.25)]"
            >
              VIEW ALL PRODUCTS →
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#0B1218] px-5 py-10 text-[#EAFBFF]">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <p className="text-xl font-black">
              HANS<span className="text-[#00B8D9]">STORE.</span>
            </p>

            <p className="mt-2 text-xs text-[#8197A5]">
              LEVEL UP YOUR STYLE.
            </p>
          </div>

          <div className="flex flex-wrap gap-5 text-xs font-semibold text-[#A8BAC5]">
            <Link href="/" className="transition hover:text-[#00B8D9]">
              Home
            </Link>

            <Link href="/products" className="transition hover:text-[#00B8D9]">
              All Products
            </Link>

            <Link href="/cart" className="transition hover:text-[#00B8D9]">
              Shopping Cart
            </Link>

            <Link href="/account" className="transition hover:text-[#00B8D9]">
              My Account
            </Link>

            <Link href="/account/orders" className="transition hover:text-[#00B8D9]">
              My Orders
            </Link>
          </div>

          <p className="text-xs text-[#8197A5]">
            © {new Date().getFullYear()} HansStore. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}
