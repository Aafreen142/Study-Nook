import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { loadAccount, saveWorkspace, updateProfile } from "@/lib/account.functions";
import { configureDeckStore, getAllDecks, replaceDecks } from "@/lib/decks";
import { configureHistoryStore, getHistory, replaceHistory } from "@/lib/history";
import { emptyWorkspace, importBrowser, reconcile, same, workspaceSchema, type Workspace } from "@/lib/workspace";

type Profile = { display_name: string; school: string; avatar_url: string };
type SyncStatus = "loading" | "guest" | "syncing" | "saved" | "offline" | "conflict";
type Account = {
  user: User | null; loading: boolean; profile: Profile | null; status: SyncStatus; error: string;
  guestCount: number; importGuest: () => void; retry: () => void; resolve: (keepLocal: boolean) => void;
  saveProfile: (profile: Profile) => Promise<void>; signOut: () => Promise<void>;
};
const AccountContext = createContext<Account | null>(null);
export function useAccount() {
  const account = useContext(AccountContext);
  if (!account) throw new Error("AccountProvider is missing");
  return account;
}
type Envelope = { base: Workspace; local: Workspace; revision: number };
const accountKey = (id: string) => `studynook.sync.v1.${id}`;

export function AccountProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const load = useServerFn(loadAccount);
  const save = useServerFn(saveWorkspace);
  const setProfileRemote = useServerFn(updateProfile);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [status, setStatus] = useState<SyncStatus>("loading");
  const [error, setError] = useState("");
  const [guestCount, setGuestCount] = useState(0);
  const actions = useRef({ retry: () => {}, importGuest: () => {}, resolve: (_keep: boolean) => {}, flush: async () => {} });
  const identity = useRef<string | null>(null);

  useEffect(() => {
    let alive = true;
    configureDeckStore(null, false);
    const validate = async () => {
      const result = await supabase.auth.getUser();
      if (!alive) return;
      const next = result.data.user;
      if (identity.current !== (next?.id ?? null)) {
        configureDeckStore(next?.id ?? null, false);
        configureHistoryStore(next?.id ?? null);
        queryClient.clear();
        setProfile(null);
      }
      identity.current = next?.id ?? null;
      setUser(next);
      setLoading(false);
    };
    const { data } = supabase.auth.onAuthStateChange(event => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      // Do not await Auth calls inside Auth's session lock.
      if (event === "SIGNED_OUT") {
        identity.current = null;
        configureDeckStore(null, true);
        configureHistoryStore(null);
        setProfile(null); setUser(null); setLoading(false);
        void queryClient.cancelQueries().then(() => queryClient.clear());
        void router.invalidate();
      } else queueMicrotask(() => { void validate().then(() => { void router.invalidate(); void queryClient.invalidateQueries(); }); });
    });
    void validate();
    return () => { alive = false; data.subscription.unsubscribe(); };
  }, [queryClient, router]);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      configureDeckStore(null, true); configureHistoryStore(null);
      setStatus("guest"); setError(""); setGuestCount(0);
      actions.current = { retry: () => {}, importGuest: () => {}, resolve: () => {}, flush: async () => {} };
      return;
    }
    const userId = user.id;
    let stopped = false;
    let busy = false;
    let started = false;
    let conflictRemote: { workspace: Workspace; revision: number } | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let envelope: Envelope = { base: emptyWorkspace(), local: emptyWorkspace(), revision: 0 };
    try {
      const cached = JSON.parse(localStorage.getItem(accountKey(userId)) ?? "null") as Envelope | null;
      if (cached) envelope = { base: workspaceSchema.parse(cached.base), local: workspaceSchema.parse(cached.local), revision: cached.revision };
    } catch { /* damaged cache: load the private account copy */ }
    let browserId = localStorage.getItem("studynook.browser.v1");
    if (!browserId) { browserId = crypto.randomUUID(); localStorage.setItem("studynook.browser.v1", browserId); }
    const sourceId = browserId;
    const guest = emptyWorkspace();
    try {
      guest.decks = workspaceSchema.shape.decks.parse(JSON.parse(localStorage.getItem("studynook.decks.v1") ?? "[]"));
      guest.history = workspaceSchema.shape.history.parse(JSON.parse(localStorage.getItem("studynook.history.v1") ?? "[]"));
    } catch { /* leave original browser data untouched */ }

    const persist = () => {
      try { localStorage.setItem(accountKey(userId), JSON.stringify(envelope)); } catch { setError("Device storage is full. Keep this page open until your changes are saved to your account."); }
    };
    const apply = () => {
      replaceDecks(envelope.local.decks); replaceHistory(envelope.local.history);
      setGuestCount(envelope.local.browserImports.includes(sourceId) ? 0 : guest.decks.length);
      persist();
    };
    const changed = () => {
      if (stopped || identity.current !== userId) return;
      envelope.local = { ...envelope.local, decks: getAllDecks(), history: getHistory() };
      persist();
      if (conflictRemote) return;
      setStatus("syncing");
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { void sync(); }, 300);
    };
    const sync = async () => {
      if (stopped || busy || conflictRemote || identity.current !== userId) return;
      busy = true;
      setStatus("syncing"); setError("");
      try {
        const remote = await load();
        if (stopped || identity.current !== userId) return;
        setProfile(remote.profile);
        const merged = reconcile(envelope.base, envelope.local, remote.workspace);
        if (merged.conflicts.length > 0) {
          conflictRemote = remote;
          setStatus("conflict"); setError("This deck was also changed on another device. Choose which changes to keep.");
          return;
        }
        envelope = { base: remote.workspace, revision: remote.revision, local: merged.workspace };
        configureDeckStore(userId, true, changed); configureHistoryStore(userId, changed);
        started = true; apply();
        if (!same(envelope.base, envelope.local)) {
          const sent = envelope.local;
          const result = await save({ data: { revision: envelope.revision, workspace: sent } });
          if (stopped || identity.current !== userId) return;
          if (result.conflict) { timer = setTimeout(() => { void sync(); }, 100); return; }
          envelope.base = sent; envelope.revision = result.revision; persist();
        }
        if (same(envelope.local, envelope.base)) setStatus("saved");
        else timer = setTimeout(() => { void sync(); }, 100);
      } catch (err) {
        if (stopped || identity.current !== userId) return;
        setStatus("offline");
        setError(err instanceof Error ? err.message : "Could not connect. Your changes remain on this device; retry when you're online.");
        if (!started) { configureDeckStore(userId, true, changed); configureHistoryStore(userId, changed); started = true; apply(); }
      } finally {
        busy = false;
      }
    };
    actions.current = {
      retry: () => { void sync(); },
      flush: async () => {
        if (timer) clearTimeout(timer);
        if (busy || conflictRemote) throw new Error("Please wait for syncing or resolve your changes before signing out.");
        await sync();
        if (!same(envelope.base, envelope.local)) throw new Error("Your changes haven't reached your account yet. Please retry syncing before signing out.");
      },
      importGuest: () => { envelope.local = importBrowser(envelope.local, guest, sourceId); apply(); void sync(); },
      resolve: keepLocal => {
        if (!conflictRemote) return;
        const remote = conflictRemote;
        const local = keepLocal ? reconcile(envelope.base, envelope.local, remote.workspace).workspace : remote.workspace;
        envelope = { base: remote.workspace, local, revision: remote.revision };
        conflictRemote = null;
        configureDeckStore(userId, true, changed); configureHistoryStore(userId, changed); apply(); void sync();
      },
    };
    configureDeckStore(userId, false, changed); configureHistoryStore(userId, changed);
    setStatus("syncing");
    void sync();
    const interval = setInterval(() => { if (document.visibilityState === "visible") void sync(); }, 15000);
    const onFocus = () => { void sync(); };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== accountKey(userId) || !event.newValue || busy) return;
      // A sibling tab owns the latest local edits; read its envelope before polling.
      try {
        const incoming = JSON.parse(event.newValue) as Envelope;
        if (same(envelope.base, envelope.local)) {
          envelope = { base: workspaceSchema.parse(incoming.base), local: workspaceSchema.parse(incoming.local), revision: incoming.revision };
          replaceDecks(envelope.local.decks); replaceHistory(envelope.local.history); void sync();
        }
      } catch { /* ignore invalid tab storage */ }
    };
    window.addEventListener("focus", onFocus); window.addEventListener("online", onFocus); window.addEventListener("storage", onStorage);
    return () => { stopped = true; if (timer) clearTimeout(timer); clearInterval(interval); window.removeEventListener("focus", onFocus); window.removeEventListener("online", onFocus); window.removeEventListener("storage", onStorage); };
  }, [user?.id, loading, load, save]);

  return <AccountContext.Provider value={{ user, loading, profile, status, error, guestCount,
    retry: () => actions.current.retry(), importGuest: () => actions.current.importGuest(), resolve: keep => actions.current.resolve(keep),
    saveProfile: async next => { const saved = await setProfileRemote({ data: next }); setProfile(saved); },
    signOut: async () => {
      await actions.current.flush();
      await queryClient.cancelQueries(); queryClient.clear();
      const result = await supabase.auth.signOut();
      if (result.error) throw result.error;
      await router.navigate({ to: "/auth", replace: true });
    },
  }}>{children}</AccountContext.Provider>;
}