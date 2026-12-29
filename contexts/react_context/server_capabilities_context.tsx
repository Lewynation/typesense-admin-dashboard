"use client";

import { createContext, ReactNode, useContext } from "react";
import {
  LEGACY_CAPABILITIES,
  ServerCapabilities,
} from "@/typesense/server_capabilities";

const ServerCapabilitiesContext =
  createContext<ServerCapabilities>(LEGACY_CAPABILITIES);

export const ServerCapabilitiesProvider = ({
  capabilities,
  children,
}: {
  capabilities: ServerCapabilities;
  children: ReactNode;
}) => (
  <ServerCapabilitiesContext.Provider value={capabilities}>
    {children}
  </ServerCapabilitiesContext.Provider>
);

export const useServerCapabilities = () =>
  useContext(ServerCapabilitiesContext);
