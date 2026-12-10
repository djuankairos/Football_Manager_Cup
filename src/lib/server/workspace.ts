import "server-only";

import { getSupabaseAdmin } from "@/lib/server/supabase-admin";

export async function getPrimaryWorkspaceId(): Promise<string> {
  const { data, error } = await getSupabaseAdmin()
    .from("fmc_workspaces")
    .select("id")
    .eq("workspace_key", "primary")
    .single();
  if (error || !data) throw new Error("Could not load the shared workspace.");
  return data.id as string;
}
