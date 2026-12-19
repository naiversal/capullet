import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * Keranjang belanja (tanpa login), disimpan di localStorage.
 * Satu produk risol bisa muncul 2 baris: frozen & digoreng (harga + fryPrice).
 * Item: { key, productId, name, categoryName, price, fried, image, stock, qty }
 */
const CartContext = createContext(null);
const CART_KEY = 'capullet_cart_v2';

/** Item keranjang yang aman dipakai (data dari localStorage tidak bisa dipercaya begitu saja). */
const isValidItem = (it) =>
  Boolean(it) &&
  typeof it === 'object' &&
  typeof it.key === 'string' &&
  Number.isInteger(Number(it.productId)) &&
  typeof it.name === 'string' &&
  Number.isFinite(it.qty) &&
  it.qty > 0 &&
  Number.isFinite(it.price);

const itemKey = (productId, fried) => `${productId}-${fried ? 1 : 0}`;
const unitPrice = (product, fried) => product.price + (fried && product.canFry ? product.fryPrice || 0 : 0);

export function CartProvider({ children }) {
  // Keranjang tersimpan bisa rusak / berformat lama → hanya item yang bentuknya benar yang dipakai
  const [items, setItems] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_KEY));
      return Array.isArray(saved) ? saved.filter(isValidItem) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      /* mode privat / penyimpanan penuh: keranjang tetap jalan, hanya tidak tersimpan */
    }
  }, [items]);

  const addItem = useCallback((product, qty = 1, fried = false) => {
    const key = itemKey(product.id, fried);
    setItems((prev) => {
      const existing = prev.find((it) => it.key === key);
      if (existing) {
        return prev.map((it) => (it.key === key ? { ...it, stock: product.stock, qty: Math.min(product.stock, it.qty + qty) } : it));
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          slug: product.slug, // untuk tautan /produk/<slug> di keranjang
          name: product.name,
          categoryName: product.categoryName,
          price: unitPrice(product, fried),
          fried: Boolean(fried && product.canFry),
          image: product.image,
          stock: product.stock,
          qty: Math.min(product.stock, qty),
        },
      ];
    });
  }, []);

  const updateQty = useCallback((key, qty) => {
    setItems((prev) => prev.map((it) => (it.key === key ? { ...it, qty: Math.max(1, Math.min(it.stock, qty)) } : it)));
  }, []);

  const removeItem = useCallback((key) => setItems((prev) => prev.filter((it) => it.key !== key)), []);
  const clearCart = useCallback(() => setItems([]), []);

  /** Sinkronkan harga/stok terbaru dari server (dipanggil di halaman keranjang). */
  const syncWithProducts = useCallback((products) => {
    setItems((prev) =>
      prev.map((it) => {
        const p = products.find((x) => x.id === it.productId);
        if (!p) return { ...it, unavailable: true };
        return {
          ...it,
          name: p.name,
          categoryName: p.categoryName,
          price: unitPrice(p, it.fried),
          image: p.image,
          stock: p.stock,
          unavailable: p.stock < 1,
          qty: p.stock < 1 ? it.qty : Math.min(it.qty, p.stock),
        };
      }),
    );
  }, []);

  const value = useMemo(() => {
    const available = items.filter((it) => !it.unavailable);
    return {
      items,
      addItem,
      updateQty,
      removeItem,
      clearCart,
      syncWithProducts,
      totalQty: items.reduce((s, it) => s + it.qty, 0),
      totalPrice: available.reduce((s, it) => s + it.qty * it.price, 0),
      hasUnavailable: items.some((it) => it.unavailable),
      qtyOf: (productId) => items.filter((it) => it.productId === productId).reduce((s, it) => s + it.qty, 0),
    };
  }, [items, addItem, updateQty, removeItem, clearCart, syncWithProducts]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
