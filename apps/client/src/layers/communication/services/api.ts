import type { ArchitectureEvent, DashboardSnapshot, Mission } from "@daas/shared";

const API_BASE = "http://localhost:4000/api";

export async function getHealth(): Promise<{ ok: boolean; service: string; timestamp: number }> {
  const response = await fetch(`${API_BASE}/health`);
  if (!response.ok) throw new Error("Backend health check failed");
  return response.json();
}

export async function createMission(): Promise<Mission> {
  const response = await fetch(`${API_BASE}/missions`, { method: "POST" });
  if (!response.ok) throw new Error("Mission creation failed");
  return response.json();
}

export async function getDashboard(): Promise<DashboardSnapshot> {
  const response = await fetch(`${API_BASE}/dashboard`);
  if (!response.ok) throw new Error("Dashboard request failed");
  return response.json();
}

export async function getTelemetry(limit = 25): Promise<ArchitectureEvent[]> {
  const response = await fetch(`${API_BASE}/telemetry?limit=${limit}`);
  if (!response.ok) throw new Error("Telemetry request failed");
  return response.json();
}

export async function getAlerts(limit = 25): Promise<ArchitectureEvent[]> {
  const response = await fetch(`${API_BASE}/alerts?limit=${limit}`);
  if (!response.ok) throw new Error("Alerts request failed");
  return response.json();
}

export async function resetBackendDemo(): Promise<void> {
  const response = await fetch(`${API_BASE}/demo/reset`, { method: "POST" });
  if (!response.ok) throw new Error("Demo reset failed");
}
