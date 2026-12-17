"use client";

import { createContext, useContext } from "react";
import type { AdminInfo } from "@/lib/admin-api";

export type AdminSession = AdminInfo;

const AdminSessionContext = createContext<AdminSession | null>(null);

export const AdminSessionProvider = AdminSessionContext.Provider;

export function useAdminSession(): AdminSession {
  const session = useContext(AdminSessionContext);
  if (!session) {
    throw new Error("useAdminSession must be used inside the admin panel");
  }
  return session;
}
