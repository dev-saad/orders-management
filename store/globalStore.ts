import { create } from "zustand";
import { persist } from "zustand/middleware";

type States = {
 isNewOrderSheetOpen: boolean;
 isNewProductSheetOpen: boolean;
 isEditOrderSheetOpen: boolean;
 editOrderId?: string | undefined;
};

type Actions = {
 setIsNewOrderSheetOpen: (isOpen: boolean) => void;
 setIsNewProductSheetOpen: (isOpen: boolean) => void;
 setIsEditOrderSheetOpen: (isOpen: boolean) => void;
 setEditOrderId?: (id: string | undefined) => void;
};

export const useGlobalStore = create(
 persist<States & Actions>(
  (set) => ({
   isNewOrderSheetOpen: false,
   isNewProductSheetOpen: false,
   isEditOrderSheetOpen: false,
   editOrderId: undefined,
   setIsNewOrderSheetOpen: (isOpen: boolean) =>
    set(() => ({ isNewOrderSheetOpen: isOpen })),
   setIsNewProductSheetOpen: (isOpen: boolean) =>
    set(() => ({ isNewProductSheetOpen: isOpen })),
   setIsEditOrderSheetOpen: (isOpen: boolean) =>
    set(() => ({ isEditOrderSheetOpen: isOpen })),
   setEditOrderId: (id: string | undefined) => set(() => ({ editOrderId: id })),
  }),
  {
   name: "global-store", // unique name for storage key
  }
 )
);
