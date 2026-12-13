import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useAccount } from "@/components/AccountProvider";
import { SyncNotice } from "@/components/AccountControls";
import { AppShell, Loading } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/account")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Your account — Studynook" },
    { name: "description", content: "Manage your Studynook profile and account study collection." },
    { property: "og:title", content: "Your account — Studynook" },
    { property: "og:description", content: "Keep your profile and study collection up to date." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: AccountPage,
});

function AccountPage() {
  const account = useAccount();
  return <AppShell right={<Button asChild variant="ghost"><Link to="/decks">My decks</Link></Button>}>
    <div className="mx-auto max-w-lg py-10">
      <h1 className="mb-6 text-3xl">Your account</h1>
      {account.loading ? <Loading /> : !account.user ? <div><p className="text-muted-foreground">Sign in to view your profile.</p><Button asChild className="mt-5"><Link to="/auth">Sign in</Link></Button></div> : <>
        <SyncNotice />
        <p className="mb-6 break-all text-sm text-muted-foreground">{account.user.email}</p>
        {account.profile ? <ProfileForm key={account.user.id} initial={account.profile} /> : <Loading />}
        {account.guestCount > 0 && <section className="mt-8 border-t pt-6"><h2 className="text-xl">Your browser decks</h2><p className="mt-2 text-sm text-muted-foreground">{account.guestCount} decks are still saved in this browser.</p><Button variant="outline" className="mt-4" disabled={account.status !== "saved"} onClick={account.importGuest}>Add browser decks to this account</Button></section>}
      </>}
    </div>
  </AppShell>;
}

function ProfileForm({ initial }: { initial: { display_name: string; school: string; avatar_url: string } }) {
  const account = useAccount();
  const [profile, setProfile] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setSaved(false);
    try { await account.saveProfile(profile); setSaved(true); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not save your profile."); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="space-y-5">
    <div className="space-y-2"><Label htmlFor="profile-name">Display name</Label><Input id="profile-name" value={profile.display_name} onChange={e => { setSaved(false); setProfile({ ...profile, display_name: e.target.value }); }} required maxLength={100} autoComplete="name" /></div>
    <div className="space-y-2"><Label htmlFor="profile-school">School or course</Label><Input id="profile-school" value={profile.school} onChange={e => { setSaved(false); setProfile({ ...profile, school: e.target.value }); }} maxLength={150} /></div>
    <div className="space-y-2"><Label htmlFor="profile-avatar">Avatar link (optional)</Label><Input id="profile-avatar" type="url" placeholder="https://" value={profile.avatar_url} onChange={e => { setSaved(false); setProfile({ ...profile, avatar_url: e.target.value }); }} maxLength={2000} pattern="https://.*" /></div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {saved && <p role="status" className="text-sm text-primary">Profile saved.</p>}
    <div className="flex flex-wrap gap-3"><Button disabled={busy} type="submit">{busy ? "Saving…" : "Save profile"}</Button><Button type="button" variant="outline" disabled={busy || account.status === "syncing" || account.status === "conflict"} onClick={() => { setBusy(true); setError(""); void account.signOut().catch(err => setError(err instanceof Error ? err.message : "Could not sign out.")).finally(() => setBusy(false)); }}>Sign out</Button></div>
  </form>;
}