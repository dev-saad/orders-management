import { create } from "zustand";
import { persist } from "zustand/middleware";

type States = {
 isNewOrderSheetOpen: boolean;
 isNewProductSheetOpen: boolean;
};

type Actions = {
 setIsNewOrderSheetOpen: (isOpen: boolean) => void;
 setIsNewProductSheetOpen: (isOpen: boolean) => void;
};

export const useGlobalStore = create(
 persist<States & Actions>(
  (set) => ({
   isNewOrderSheetOpen: false,
   isNewProductSheetOpen: false,
   setIsNewOrderSheetOpen: (isOpen: boolean) =>
    set(() => ({ isNewOrderSheetOpen: isOpen })),
   setIsNewProductSheetOpen: (isOpen: boolean) =>
    set(() => ({ isNewProductSheetOpen: isOpen })),
  }),
  {
   name: "global-store", // unique name for storage key
  }
 )
);
