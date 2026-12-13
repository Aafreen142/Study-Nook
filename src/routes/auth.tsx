import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { useAccount } from "@/components/AccountProvider";
import { AppShell, Loading } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Sign in — Studynook" },
    { name: "description", content: "Sign in to your Studynook account and keep your study collection with you." },
    { property: "og:title", content: "Sign in — Studynook" },
    { property: "og:description", content: "Your flashcards and progress, together in your Studynook account." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: AuthPage,
});

function AuthPage() {
  const account = useAccount();
  const navigate = useNavigate();
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      if (signup) {
        const result = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: window.location.origin, data: { display_name: name.trim() } } });
        if (result.error) throw result.error;
        if (!result.data.session) setMessage("Check your email to confirm your account, then sign in here.");
      } else {
        const result = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (result.error) throw result.error;
      }
    } catch (err) { setError(err instanceof Error ? err.message : "Could not sign in. Please try again."); }
    finally { setBusy(false); }
  }
  async function social(provider: "google" | "lovable") {
    setError("");
    // The broker must be called directly from the click to open its preview popup.
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/auth` });
    if (result.error) setError(result.error.message);
  }

  return <AppShell right={<Button asChild variant="ghost"><Link to="/decks">My decks</Link></Button>}>
    {account.loading ? <Loading /> : account.user ? <div className="mx-auto max-w-md py-12">
      <h1 className="text-3xl">You're signed in</h1>
      <p className="mt-3 text-muted-foreground">Welcome back{account.profile?.display_name ? `, ${account.profile.display_name}` : ""}.</p>
      <div className="mt-6 flex flex-wrap gap-3"><Button onClick={() => { void navigate({ to: "/decks" }); }}>My decks</Button><Button asChild variant="outline"><Link to="/account">Your account</Link></Button></div>
    </div> : <div className="mx-auto max-w-md py-10 sm:py-16">
      <h1 className="text-3xl">{signup ? "Create your account" : "Welcome back"}</h1>
      <p className="mt-3 text-muted-foreground">Your study space, wherever you are.</p>
      <div className="mt-7 grid gap-3">
        <Button variant="outline" onClick={() => { void social("google"); }}>Continue with Google</Button>
        <Button variant="outline" onClick={() => { void social("lovable"); }}><LovableMark />Continue with Lovable</Button>
      </div>
      <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or use email<span className="h-px flex-1 bg-border" /></div>
      <form onSubmit={submit} className="space-y-4">
        {signup && <div className="space-y-2"><Label htmlFor="signup-name">Display name</Label><Input id="signup-name" value={name} onChange={e => setName(e.target.value)} required maxLength={100} autoComplete="name" /></div>}
        <div className="space-y-2"><Label htmlFor="auth-email">Email</Label><Input id="auth-email" type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" /></div>
        <div className="space-y-2"><Label htmlFor="auth-password">Password</Label><Input id="auth-password" type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={signup ? 8 : 1} autoComplete={signup ? "new-password" : "current-password"} /></div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {message && <p role="status" className="text-sm text-primary">{message}</p>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Please wait…" : signup ? "Create account" : "Sign in"}</Button>
      </form>
      <Button variant="link" className="mt-3 w-full" onClick={() => { setSignup(!signup); setError(""); setMessage(""); }}>{signup ? "Already have an account? Sign in" : "New here? Create an account"}</Button>
      <Button asChild variant="ghost" className="mt-3 w-full"><Link to="/decks">Continue without an account</Link></Button>
    </div>}
  </AppShell>;
}