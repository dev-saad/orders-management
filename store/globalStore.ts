import { create } from "zustand";
import { persist } from "zustand/middleware";

type States = {
 isNewOrderSheetOpen: boolean;
 isEditOrderSheetOpen: boolean;
 isNewProductSheetOpen: boolean;
 isEditProductSheetOpen: boolean;
 editOrderId?: string | undefined;
 editProductId?: string | undefined;
};

type Actions = {
 setIsNewOrderSheetOpen: (isOpen: boolean) => void;
 setIsNewProductSheetOpen: (isOpen: boolean) => void;
 setIsEditOrderSheetOpen: (isOpen: boolean) => void;
 setIsEditProductSheetOpen: (isOpen: boolean) => void;
 setEditOrderId: (id: string | undefined) => void;
 setEditProductId: (id: string | undefined) => void;
};

export const useGlobalStore = create(
 persist<States & Actions>(
  (set) => ({
   isNewOrderSheetOpen: false,
   isNewProductSheetOpen: false,
   isEditOrderSheetOpen: false,
   isEditProductSheetOpen: false,
   editOrderId: undefined,
   setIsNewOrderSheetOpen: (isOpen: boolean) =>
    set(() => ({ isNewOrderSheetOpen: isOpen })),
   setIsNewProductSheetOpen: (isOpen: boolean) =>
    set(() => ({ isNewProductSheetOpen: isOpen })),
   setIsEditOrderSheetOpen: (isOpen: boolean) =>
    set(() => ({ isEditOrderSheetOpen: isOpen })),
   setIsEditProductSheetOpen: (isOpen: boolean) =>
    set(() => ({ isEditProductSheetOpen: isOpen })),
   setEditOrderId: (id: string | undefined) => set(() => ({ editOrderId: id })),
   setEditProductId: (id: string | undefined) =>
    set(() => ({ editProductId: id })),
  }),
  {
   name: "global-store", // unique name for storage key
  }
 )
);
