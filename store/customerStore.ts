import { CustomerType } from "@/lib/types/customerTypes";
import { create } from "zustand";

type State = {
 customers: CustomerType[];
};

type Actions = {
 setCustomers: (customers: CustomerType[]) => void;
};

export const useCustomerStore = create<State & Actions>((set) => ({
 customers: [],
 setCustomers: (customers) => set({ customers }),
}));
