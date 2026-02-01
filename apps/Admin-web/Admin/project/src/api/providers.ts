import axios from "axios";
import { ENDPOINTS } from "./config";

const TIMEOUT = 10000;

export interface ProviderRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  service: string;
  serviceType: string;
  status: string;
  rating: number;
  jobs: number;
}

function mapApiToRow(p: Record<string, unknown>): ProviderRow {
  return {
    id: (p._id ?? p.id) as string,
    name: (p.name as string) || "",
    email: (p.email as string) || "",
    phone: (p.contactNumber as string) || (p.phone as string) || "",
    service: (p.service as string) || "Not Set",
    serviceType: (p.serviceType as string) || "Not Set",
    status: (p.status as string) || "pending",
    rating: typeof p.rating === "number" ? p.rating : 0,
    jobs: typeof p.jobsCompleted === "number" ? p.jobsCompleted : (p.jobs as number) ?? 0,
  };
}

export async function fetchProviders(): Promise<ProviderRow[]> {
  const res = await axios.get(ENDPOINTS.providers, { timeout: TIMEOUT });
  const raw = res.data;
  const arr = Array.isArray(raw) ? raw : (raw?.providers ?? raw?.data ?? []);
  return arr.map((p: Record<string, unknown>) => mapApiToRow(p));
}

export interface SyncResult {
  success: boolean;
  message: string;
  synced: number;
  failed: number;
  total: number;
}

export async function syncProvidersToAdmin(): Promise<SyncResult> {
  const res = await axios.post(ENDPOINTS.syncToAdmin, {}, { timeout: 15000 });
  const d = res.data;
  return {
    success: true,
    message: d.message ?? `Synced ${d.synced ?? 0} providers.`,
    synced: d.synced ?? 0,
    failed: d.failed ?? 0,
    total: d.total ?? 0,
  };
}
