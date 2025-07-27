// import { create } from "zustand";
// import { persist } from "zustand/middleware";

// type States = {
//  isNewOrderSheetOpen: boolean;
//  isNewProductSheetOpen: boolean;
//  isNewCustomerSheetOpen: boolean;
//  isEditOrderSheetOpen: boolean;
//  isEditProductSheetOpen: boolean;
//  isEditCustomerSheetOpen: boolean;
//  editOrderId?: string | undefined;
//  editProductId?: string | undefined;
//  editCustomerId?: string | undefined;
// };

// type Actions = {
//  // New Sheets
//  setIsNewOrderSheetOpen: (isOpen: boolean) => void;
//  setIsNewProductSheetOpen: (isOpen: boolean) => void;
//  setIsNewCustomerSheetOpen: (isOpen: boolean) => void;
//  // Edit Sheets
//  setIsEditOrderSheetOpen: (isOpen: boolean) => void;
//  setIsEditProductSheetOpen: (isOpen: boolean) => void;
//  setIsEditCustomerSheetOpen: (isOpen: boolean) => void;
//  //  Edit ids
//  setEditOrderId: (id: string | undefined) => void;
//  setEditProductId: (id: string | undefined) => void;
//  setEditCustomerId: (id: string | undefined) => void;
// };

// export const useGlobalStore = create(
//  persist<States & Actions>(
//   (set) => ({
//    isNewOrderSheetOpen: false,
//    isNewProductSheetOpen: false,
//    isNewCustomerSheetOpen: false,
//    isEditOrderSheetOpen: false,
//    isEditProductSheetOpen: false,
//    isEditCustomerSheetOpen: false,
//    editOrderId: undefined,
//    editProductId: undefined,
//    editCustomerId: undefined,
//    setIsNewOrderSheetOpen: (isOpen: boolean) =>
//     set(() => ({ isNewOrderSheetOpen: isOpen })),
//    setIsNewProductSheetOpen: (isOpen: boolean) =>
//     set(() => ({ isNewProductSheetOpen: isOpen })),
//    setIsNewCustomerSheetOpen: (isOpen: boolean) =>
//     set(() => ({ isNewCustomerSheetOpen: isOpen })),
//    setIsEditOrderSheetOpen: (isOpen: boolean) =>
//     set(() => ({ isEditOrderSheetOpen: isOpen })),
//    setIsEditProductSheetOpen: (isOpen: boolean) =>
//     set(() => ({ isEditProductSheetOpen: isOpen })),
//    setIsEditCustomerSheetOpen: (isOpen: boolean) =>
//     set(() => ({ isEditCustomerSheetOpen: isOpen })),
//    setEditOrderId: (id: string | undefined) => set(() => ({ editOrderId: id })),
//    setEditProductId: (id: string | undefined) =>
//     set(() => ({ editProductId: id })),
//    setEditCustomerId: (id: string | undefined) =>
//     set(() => ({ editCustomerId: id })),
//   }),
//   {
//    name: "global-store", // unique name for storage key
//   }
//  )
// );
