import React, { createContext, useContext, useState, useMemo } from 'react';

export interface CartItem {
  key: string;
  drinkId: string;
  name: string;
  image?: string;
  basePrice: number;
  extraPrice?: number;
  size: string;
  sweetness: string;
  ice: string;
  quantity: number;
}

interface CartContextType {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  addToCart: (item: Omit<CartItem, 'key'>) => void;
  updateQuantity: (key: string, delta: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const cleanOptionLabel = (val?: string, fallback = '') => {
  if (!val) return fallback;
  return val.replace(/^Size\s+/i, '').trim() || fallback;
};

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  const addToCart = (newItem: Omit<CartItem, 'key'>) => {
    const cleanSize = cleanOptionLabel(newItem.size, 'M');
    const cleanSweetness = newItem.sweetness || 'Vừa';
    const cleanIce = newItem.ice || 'Đá thường';

    const key = `${newItem.drinkId}-${cleanSize}-${cleanSweetness}-${cleanIce}`;
    setItems((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key
            ? { ...item, quantity: item.quantity + newItem.quantity }
            : item
        );
      }
      return [
        ...prev,
        {
          ...newItem,
          size: cleanSize,
          sweetness: cleanSweetness,
          ice: cleanIce,
          key,
        },
      ];
    });
  };

  const updateQuantity = (key: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (key: string) => {
    setItems((prev) => prev.filter((item) => item.key !== key));
  };

  const clearCart = () => setItems([]);

  const { totalItems, subtotal } = useMemo(() => {
    return items.reduce(
      (acc, item) => {
        const unitPrice = item.basePrice + (item.extraPrice || 0);
        acc.totalItems += item.quantity;
        acc.subtotal += unitPrice * item.quantity;
        return acc;
      },
      { totalItems: 0, subtotal: 0 }
    );
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        totalItems,
        subtotal,
        addToCart,
        updateQuantity,
        removeItem,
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
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}