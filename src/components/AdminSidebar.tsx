
"use client";

import Link from "next/link";

type AdminSidebarProps = {
  active: "overview" | "products" | "categories" | "inventory" | "orders";
};

const menuItems = [
  {
    name: "Overview",
    href: "/admin",
    key: "overview",
    icon: "▦",
  },
  {
    name: "Products",
    href: "/admin/products",
    key: "products",
    icon: "□",
  },
  {
    name: "Categories",
    href: "/admin/categories",
    key: "categories",
    icon: "▧",
  },
  {
    name: "Inventory",
    href: "/admin/inventory",
    key: "inventory",
    icon: "▤",
  },
  {
    name: "Orders",
    href: "/admin/orders",
    key: "orders",
    icon: "▣",
  },
] as const;

export default function AdminSidebar({
  active,
}: AdminSidebarProps) {
  return (
    <aside className="hidden w-64 shrink-0 border-r border-neutral-200 bg-white p-6 md:block">
      <Link href="/" className="text-2xl font-black tracking-tighter">
        HANS<span className="text-neutral-400">STORE.</span>
      </Link>

      <p className="mb-8 mt-2 text-[10px] font-bold tracking-[0.2em] text-neutral-400">
        MANAGEMENT SYSTEM
      </p>

      <p className="mb-4 text-[10px] font-bold tracking-widest text-neutral-400">
        MAIN MENU
      </p>

      <nav className="space-y-2">
        {menuItems.map((item) => {
          const isActive = active === item.key;

          return (
            <Link
              key={item.key}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm transition ${
                isActive
                  ? "bg-neutral-950 font-semibold text-white"
                  : "text-neutral-500 hover:bg-neutral-100 hover:text-neutral-950"
              }`}
            >
              <span className="w-4 text-center">{item.icon}</span>
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="mt-12 border-t border-neutral-100 pt-6">
        <Link
          href="/"
          className="text-sm text-neutral-500 transition hover:text-black"
        >
          ← Back to Store
        </Link>
      </div>
    </aside>
  );
}
