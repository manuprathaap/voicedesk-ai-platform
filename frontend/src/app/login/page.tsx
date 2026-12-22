"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AudioLines, ArrowRight, LockKeyhole, PhoneCall } from "lucide-react";
import { Button } from "@/src/components/ui/Button";
import { FormField } from "@/src/components/ui/FormField";
import { Input } from "@/src/components/ui/Input";
import { LanguageChip } from "@/src/components/ui/LanguageChip";
import { api, ApiError } from "@/src/lib/api";
import { useAuth } from "@/src/lib/auth";
import type { MeResponse } from "@/src/lib/types";

export default function LoginPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const identity = await api<MeResponse>("/api/v1/auth/login", {
        method: "POST",
        body: { email, password },
        skipAuthRedirect: true,
      });
      await refresh();
      router.replace(identity.user.roles.includes("super_admin") ? "/admin" : "/dashboard");
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to sign in. Check that the API is running.");
    } finally {
      setLoading(false);
    }
  }

  return <main className="grid min-h-screen bg-surface lg:grid-cols-[minmax(400px,0.9fr)_1.1fr]">
    <section className="flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-[390px]">
        <Link href="/login" className="mb-12 inline-flex items-center gap-2.5 font-semibold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-primary text-white"><AudioLines size={18} /></span>VoiceDesk</Link>
        <p className="text-sm font-semibold text-brand-primary">WELCOME BACK</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Sign in to your workspace</h1>
        <p className="mt-2 text-sm text-muted">Manage your AI receptionist and customer conversations.</p>
        <form className="mt-8 space-y-5" onSubmit={submit}>
          <FormField label="Work email" htmlFor="email"><Input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.com" /></FormField>
          <FormField label="Password" htmlFor="password"><Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" /></FormField>
          {error && <p role="alert" className="rounded-lg border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] px-3 py-2 text-sm text-[var(--status-danger-text)]">{error}</p>}
          <Button type="submit" loading={loading} className="w-full">Sign in <ArrowRight size={16} /></Button>
        </form>
        <p className="mt-6 text-center text-sm text-muted">New to VoiceDesk? <Link href="/register" className="font-semibold text-brand-primary hover:underline">Create a workspace</Link></p>
        <div className="mt-10 flex items-center justify-center gap-2 text-xs text-muted"><LockKeyhole size={13} />Secure, tenant-isolated access</div>
      </div>
    </section>
    <section className="relative hidden items-center justify-center overflow-hidden bg-[var(--color-primary-soft)] p-10 lg:flex">
      <div className="absolute -right-32 -top-20 h-96 w-96 rounded-full bg-[var(--color-primary-glow)] blur-3xl" />
      <div className="relative w-full max-w-xl">
        <div className="mb-10 flex items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-brand-primary shadow-sm"><PhoneCall size={21} /></span><div><p className="font-semibold">Always on. Always welcoming.</p><p className="text-sm text-muted">A natural first impression in every language.</p></div></div>
        <div className="rounded-2xl border border-[var(--color-primary-border)] bg-surface p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between"><div className="flex items-center gap-2"><span className="h-2 w-2 animate-pulse rounded-full bg-[var(--status-positive-text)]" /><span className="text-xs font-medium text-muted">SAMPLE TRANSCRIPT</span></div><div className="flex gap-1.5"><LanguageChip language="EN" /><LanguageChip language="HI" /><LanguageChip language="ML" /></div></div>
          <div className="space-y-4">
            <div className="max-w-[85%] rounded-xl rounded-tl-sm bg-canvas p-4"><p className="mb-1 text-[11px] font-semibold text-muted">VOICEDESK · EN</p><p className="leading-6">“Good morning! Thanks for calling. I can help you schedule an appointment or answer any questions.”</p></div>
            <div className="ml-auto max-w-[75%] rounded-xl rounded-tr-sm bg-brand-primary p-4 text-white"><p className="mb-1 text-[11px] font-semibold text-white/75">CALLER</p><p className="leading-6">“Can I book a consultation for tomorrow afternoon?”</p></div>
            <div className="max-w-[85%] rounded-xl rounded-tl-sm bg-canvas p-4"><p className="mb-1 text-[11px] font-semibold text-muted">VOICEDESK · HI</p><p className="leading-6">“ज़रूर! मैं आपके लिए कल दोपहर का समय देखता हूँ।”</p><p className="mt-1 text-xs text-muted">Of course! I’ll check availability for tomorrow afternoon.</p></div>
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-border pt-4 text-xs text-muted"><span className="data-font">00:42</span><span>Multilingual voice assistant preview</span></div>
        </div>
        <p className="mt-5 text-center text-xs text-muted">Illustrative preview · not connected to a live call</p>
      </div>
    </section>
  </main>;
}
