
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Product = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  description: string | null;
  price: number;
  image_url: string | null;
  categories:
    | {
        name: string;
        slug: string;
      }[]
    | null;
};

type Category = {
  id: string;
  name: string;
  slug: string;
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        setErrorMessage("");

        const supabase = createClient();

        const [
          { data: productData, error: productError },
          { data: categoryData, error: categoryError },
        ] = await Promise.all([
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

        if (productError) throw productError;
        if (categoryError) throw categoryError;

        setProducts((productData || []) as unknown as Product[]);
        setCategories((categoryData || []) as Category[]);
      } catch (error) {
        console.error("Products loading error:", error);

        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Gagal memuat produk."
        );
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === "all" ||
        product.categories?.some(
          (category) => category.slug === selectedCategory
        );

      const keyword = searchQuery.toLowerCase().trim();

      const matchesSearch =
        !keyword ||
        product.name.toLowerCase().includes(keyword) ||
        product.sku.toLowerCase().includes(keyword) ||
        (product.description || "").toLowerCase().includes(keyword);

      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  return (
    <main className="min-h-screen bg-[#101820] text-[#EAFBFF]">
      {/* Header */}
      <section className="border-b border-[#29414E] bg-[#131F29] px-4 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl">
          <p className="mb-3 text-xs font-bold tracking-[0.35em] text-[#00B8D9]">
            THE FUTURE GAME
          </p>

          <h1 className="text-3xl font-black tracking-tight sm:text-5xl">
            EXPLORE OUR PRODUCTS
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#A8BAC5] sm:text-base">
            Temukan koleksi pilihan HansStore dan upgrade gaya
            kamu dengan produk favoritmu.
          </p>

          <div className="mt-6 h-1 w-24 rounded-full bg-[#00B8D9] shadow-[0_0_15px_#00B8D9]" />

          <Link
            href="/"
            className="mt-8 inline-flex text-sm font-semibold text-[#A8BAC5] transition hover:text-[#00B8D9]"
          >
            ← Kembali ke Beranda
          </Link>
        </div>
      </section>

      {/* Product Catalog */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:py-14">
        {/* Search */}
        <div className="mb-8">
          <label className="mb-3 block text-sm font-semibold text-[#A8BAC5]">
            Cari Produk
          </label>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama produk, SKU, atau deskripsi..."
            className="w-full rounded-xl border border-[#29414E] bg-[#172631] px-5 py-4 text-sm text-[#EAFBFF] outline-none transition placeholder:text-[#8197A5] focus:border-[#00B8D9] focus:ring-2 focus:ring-[#00B8D9]/20"
          />
        </div>

        {/* Category Filter */}
        <div className="mb-8">
          <h2 className="mb-4 text-sm font-bold tracking-wider text-[#A8BAC5]">
            KATEGORI PRODUK
          </h2>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setSelectedCategory("all")}
              className={`rounded-full border px-5 py-2.5 text-sm font-semibold transition ${
                selectedCategory === "all"
                  ? "border-[#00B8D9] bg-[#00B8D9] text-[#101820] shadow-[0_0_15px_rgba(0,184,217,0.2)]"
                  : "border-[#29414E] bg-[#172631] text-[#A8BAC5] hover:border-[#00B8D9] hover:text-[#00B8D9]"
              }`}
            >
              Semua Produk
            </button>

            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.slug)}
                className={`rounded-full border px-5 py-2.5 text-sm font-semibold transition ${
                  selectedCategory === category.slug
                    ? "border-[#00B8D9] bg-[#00B8D9] text-[#101820] shadow-[0_0_15px_rgba(0,184,217,0.2)]"
                    : "border-[#29414E] bg-[#172631] text-[#A8BAC5] hover:border-[#00B8D9] hover:text-[#00B8D9]"
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>
        </div>

        {/* Product Count */}
        <div className="mb-6 flex items-center justify-between border-b border-[#29414E] pb-4">
          <h2 className="text-xl font-bold">
            Koleksi Produk
          </h2>

          <p className="text-sm text-[#8197A5]">
            {filteredProducts.length} Produk
          </p>
        </div>

        {/* Loading */}
        {loading && (
          <div className="py-20 text-center">
            <div className="mx-auto mb-5 h-10 w-10 animate-spin rounded-full border-4 border-[#29414E] border-t-[#00B8D9]" />

            <p className="text-sm text-[#A8BAC5]">
              Memuat produk...
            </p>
          </div>
        )}

        {/* Error */}
        {!loading && errorMessage && (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center">
            <p className="font-semibold text-red-300">
              Gagal Memuat Produk
            </p>

            <p className="mt-2 text-sm text-red-200">
              {errorMessage}
            </p>
          </div>
        )}

        {/* Empty State */}
        {!loading && !errorMessage && filteredProducts.length === 0 && (
          <div className="rounded-2xl border border-[#29414E] bg-[#172631] px-6 py-16 text-center">
            <div className="mb-4 text-4xl">🔍</div>

            <h3 className="text-xl font-bold">
              Produk Tidak Ditemukan
            </h3>

            <p className="mt-3 text-sm text-[#A8BAC5]">
              Coba gunakan kata kunci atau kategori lainnya.
            </p>

            <button
              onClick={() => {
                setSelectedCategory("all");
                setSearchQuery("");
              }}
              className="mt-6 rounded-xl bg-[#00B8D9] px-6 py-3 text-sm font-bold text-[#101820] transition hover:bg-[#70E1F5]"
            >
              Reset Filter
            </button>
          </div>
        )}

        {/* Product Grid */}
        {!loading && !errorMessage && filteredProducts.length > 0 && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">
            {filteredProducts.map((product) => (
              <Link
                key={product.id}
                href={`/products/${product.slug}`}
                className="group overflow-hidden rounded-2xl border border-[#29414E] bg-[#172631] transition duration-300 hover:-translate-y-1 hover:border-[#00B8D9] hover:shadow-[0_0_25px_rgba(0,184,217,0.12)]"
              >
                <div className="relative aspect-square overflow-hidden bg-[#101820]">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-4xl text-[#29414E]">
                      📦
                    </div>
                  )}

                  <div className="absolute left-3 top-3 rounded-full border border-[#00B8D9]/30 bg-[#101820]/90 px-3 py-1 text-[10px] font-bold tracking-wider text-[#00B8D9]">
                    HANSTORE
                  </div>
                </div>

                <div className="p-3 sm:p-4">
                  {product.categories?.[0] && (
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#00B8D9]">
                      {product.categories[0].name}
                    </p>
                  )}

                  <h3 className="line-clamp-2 min-h-10 text-sm font-bold text-[#EAFBFF] transition group-hover:text-[#70E1F5] sm:text-base">
                    {product.name}
                  </h3>

                  <p className="mt-2 truncate text-[11px] text-[#8197A5]">
                    SKU: {product.sku}
                  </p>

                  <p className="mt-3 text-sm font-black text-[#00B8D9] sm:text-base">
                    Rp{" "}
                    {Number(product.price).toLocaleString("id-ID")}
                  </p>

                  <div className="mt-4 border-t border-[#29414E] pt-3">
                    <p className="text-xs font-bold text-[#A8BAC5] transition group-hover:text-[#00B8D9]">
                      LIHAT PRODUK →
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="border-t border-[#29414E] bg-[#0B1218] px-4 py-8 text-center">
        <p className="text-xs font-bold tracking-[0.3em] text-[#00B8D9]">
          HANSTORE
        </p>

        <p className="mt-2 text-xs text-[#8197A5]">
          LEVEL UP YOUR STYLE.
        </p>
      </footer>
    </main>
  );
}
