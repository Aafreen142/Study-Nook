import { Link } from "@tanstack/react-router";
import { CloudCheck, CloudOff, Loader2, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAccount } from "./AccountProvider";

export function AccountControls() {
  const account = useAccount();
  if (account.loading) return <Loader2 aria-label="Opening account" className="h-4 w-4 animate-spin text-muted-foreground" />;
  return <Button asChild variant="ghost" size="sm"><Link to={account.user ? "/account" : "/auth"}><UserRound /><span className="max-w-24 truncate">{account.user ? account.profile?.display_name || "Account" : "Sign in"}</span></Link></Button>;
}

export function SyncNotice() {
  const account = useAccount();
  if (!account.user) return null;
  return <div className="mb-5 space-y-3">
    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground" role="status">
      {account.status === "saved" ? <CloudCheck className="h-4 w-4 text-primary" /> : account.status === "syncing" ? <Loader2 className="h-4 w-4 animate-spin" /> : <CloudOff className="h-4 w-4" />}
      {account.status === "saved" ? "Saved to your account" : account.status === "syncing" ? "Syncing your study space…" : account.status === "conflict" ? "Changes need your attention" : "Not synced yet"}
    </div>
    {account.error && <div className="border-l-2 border-warm pl-3 text-sm" role="alert">
      <p>{account.error}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {account.status === "conflict" ? <>
          <Button size="sm" onClick={() => account.resolve(true)}>Keep this device's changes</Button>
          <Button size="sm" variant="outline" onClick={() => { if (window.confirm("Discard unsynced changes on this device and use the account's saved collection?")) account.resolve(false); }}>Use saved account changes</Button>
        </> : <Button size="sm" variant="outline" onClick={account.retry}>Retry sync</Button>}
      </div>
    </div>}
  </div>;
}