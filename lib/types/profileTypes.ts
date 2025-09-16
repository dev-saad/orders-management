import { Database } from "./database";

export type ProfilesType = Database["public"]["Tables"]["profiles"]["Row"][];
export type ProfileRow = ProfilesType[number];
