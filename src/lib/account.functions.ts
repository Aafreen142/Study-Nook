import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { workspaceSchema, emptyWorkspace } from "./workspace";
import type { Json } from "@/integrations/supabase/types";

export const loadAccount = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const [profile, workspace] = await Promise.all([
    context.supabase.from("profiles").select("display_name,school,avatar_url").eq("id", context.userId).single(),
    context.supabase.from("study_workspaces").select("data,revision").eq("user_id", context.userId).maybeSingle(),
  ]);
  if (profile.error || workspace.error) throw new Error("Your account could not be loaded. Please try again.");
  return { profile: profile.data, workspace: workspace.data ? workspaceSchema.parse(workspace.data.data) : emptyWorkspace(), revision: workspace.data?.revision ?? 0 };
});

export const saveWorkspace = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ revision: z.number().int().nonnegative(), workspace: workspaceSchema }))
  .handler(async ({ data, context }) => {
    if (JSON.stringify(data.workspace).length > 15000000) throw new Error("This collection is too large to sync. Try removing unused source materials.");
    const result = await context.supabase.rpc("save_study_workspace", { expected_revision: data.revision, workspace_data: data.workspace as unknown as Json });
    if (result.error) {
      if (result.error.message.includes("SYNC_CONFLICT")) return { conflict: true as const, revision: data.revision };
      throw new Error("Your changes are safe on this device, but could not be synced. Please try again.");
    }
    return { conflict: false as const, revision: result.data };
  });

export const updateProfile = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ display_name: z.string().trim().min(1).max(100), school: z.string().trim().max(150), avatar_url: z.union([z.literal(""), z.url().startsWith("https://").max(2000)]) }))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.from("profiles").update(data).eq("id", context.userId).select("display_name,school,avatar_url").single();
    if (result.error) throw new Error("Your profile could not be saved. Please try again.");
    return result.data;
  });