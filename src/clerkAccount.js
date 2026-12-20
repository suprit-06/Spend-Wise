import { createContext, useContext } from "react";

export const ClerkAccountContext = createContext(null);

export function useClerkAccount() {
  return useContext(ClerkAccountContext);
}
