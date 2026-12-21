
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

import { createClient } from "@/lib/supabase/client";

export type CartItem = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  image_url: string | null;
  quantity: number;
  stock: number;
};

type CartContextType = {
  cartItems: CartItem[];
  cartCount: number;
  subtotal: number;
  addToCart: (
    product: Omit<CartItem, "quantity">,
    quantity?: number
  ) => boolean;
  updateQuantity: (id: string, quantity: number) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadCart() {
      try {
        const savedCart = localStorage.getItem("hansstore-cart");

        if (!savedCart) {
          if (!cancelled) setIsLoaded(true);
          return;
        }

        const parsedCart = JSON.parse(savedCart);

        if (!Array.isArray(parsedCart) || parsedCart.length === 0) {
          if (!cancelled) setIsLoaded(true);
          return;
        }

        const productIds = parsedCart
          .map((item) => item.id)
          .filter(Boolean);

        const supabase = createClient();

        const { data: inventory, error } = await supabase
          .from("inventory")
          .select("product_id, quantity")
          .in("product_id", productIds);

        if (error) {
          throw error;
        }

        const stockMap: Record<string, number> = {};

        (inventory ?? []).forEach((row) => {
          stockMap[row.product_id] =
            (stockMap[row.product_id] ?? 0) + Number(row.quantity);
        });

        const updatedCart: CartItem[] = parsedCart.map((item) => {
          const stock = stockMap[item.id] ?? 0;

          return {
            id: item.id,
            name: item.name,
            slug: item.slug,
            sku: item.sku,
            price: Number(item.price),
            image_url: item.image_url ?? null,
            stock,
            quantity:
              stock > 0
                ? Math.min(Math.max(1, Number(item.quantity) || 1), stock)
                : Math.max(1, Number(item.quantity) || 1),
          };
        });

        if (!cancelled) {
          setCartItems(updatedCart);
        }
      } catch (error) {
        console.error("Failed to load cart:", error);

        if (!cancelled) {
          const savedCart = localStorage.getItem("hansstore-cart");

          if (savedCart) {
            try {
              const parsedCart = JSON.parse(savedCart);

              if (Array.isArray(parsedCart)) {
                setCartItems(
                  parsedCart.map((item) => ({
                    ...item,
                    stock: Number(item.stock ?? 0),
                  }))
                );
              }
            } catch {
              console.error("Invalid saved cart data.");
            }
          }
        }
      } finally {
        if (!cancelled) {
          setIsLoaded(true);
        }
      }
    }

    loadCart();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem("hansstore-cart", JSON.stringify(cartItems));
    }
  }, [cartItems, isLoaded]);

  const addToCart = (
    product: Omit<CartItem, "quantity">,
    quantity = 1
  ): boolean => {
    if (
      product.stock <= 0 ||
      quantity < 1 ||
      quantity > product.stock
    ) {
      return false;
    }

    const existingItem = cartItems.find(
      (item) => item.id === product.id
    );

    if (
      existingItem &&
      existingItem.quantity + quantity > product.stock
    ) {
      return false;
    }

    setCartItems((currentItems) => {
      const existing = currentItems.find(
        (item) => item.id === product.id
      );

      if (existing) {
        if (existing.quantity + quantity > product.stock) {
          return currentItems;
        }

        return currentItems.map((item) =>
          item.id === product.id
            ? {
                ...item,
                stock: product.stock,
                quantity: item.quantity + quantity,
              }
            : item
        );
      }

      return [...currentItems, { ...product, quantity }];
    });

    return true;
  };

  const updateQuantity = (id: string, quantity: number) => {
    setCartItems((currentItems) =>
      currentItems.map((item) => {
        if (item.id !== id || item.stock <= 0) {
          return item;
        }

        return {
          ...item,
          quantity: Math.max(
            1,
            Math.min(quantity, item.stock)
          ),
        };
      })
    );
  };

  const removeFromCart = (id: string) => {
    setCartItems((currentItems) =>
      currentItems.filter((item) => item.id !== id)
    );
  };

  const clearCart = () => {
    setCartItems([]);
  };

  const cartCount = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const subtotal = cartItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCount,
        subtotal,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}
