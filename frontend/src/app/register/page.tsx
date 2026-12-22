"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AudioLines, ArrowLeft } from "lucide-react";
import { Button } from "@/src/components/ui/Button";
import { FormField } from "@/src/components/ui/FormField";
import { Input } from "@/src/components/ui/Input";
import { api, ApiError } from "@/src/lib/api";
import { useAuth } from "@/src/lib/auth";
import type { MeResponse } from "@/src/lib/types";

export default function RegisterPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [form, setForm] = useState({ tenant_name: "", full_name: "", email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const update = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) => setForm((value) => ({ ...value, [key]: event.target.value }));

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api<MeResponse>("/api/v1/auth/register", { method: "POST", body: form, skipAuthRedirect: true });
      await refresh();
      router.replace("/dashboard");
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to create the workspace. Check that the API is running.");
    } finally {
      setLoading(false);
    }
  }

  return <main className="flex min-h-screen items-center justify-center px-5 py-12">
    <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-8">
      <Link href="/login" className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink"><ArrowLeft size={15} />Back to sign in</Link>
      <div className="mt-7 flex items-center gap-2.5 font-semibold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-primary text-white"><AudioLines size={18} /></span>VoiceDesk</div>
      <h1 className="mt-6 text-2xl font-semibold">Create your workspace</h1>
      <p className="mt-1 text-sm text-muted">The first account is registered as the workspace owner.</p>
      <form className="mt-6 space-y-4" onSubmit={submit}>
        <FormField label="Workspace name" htmlFor="tenant"><Input id="tenant" required minLength={2} maxLength={160} value={form.tenant_name} onChange={update("tenant_name")} placeholder="Acme Healthcare" /></FormField>
        <FormField label="Your full name" htmlFor="name"><Input id="name" required maxLength={160} value={form.full_name} onChange={update("full_name")} placeholder="Taylor Morgan" /></FormField>
        <FormField label="Work email" htmlFor="email"><Input id="email" type="email" autoComplete="email" required value={form.email} onChange={update("email")} placeholder="you@company.com" /></FormField>
        <FormField label="Password" htmlFor="password" hint="Use at least 12 characters."><Input id="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={form.password} onChange={update("password")} placeholder="At least 12 characters" /></FormField>
        {error && <p role="alert" className="rounded-lg border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] px-3 py-2 text-sm text-[var(--status-danger-text)]">{error}</p>}
        <Button type="submit" loading={loading} className="w-full">Create workspace</Button>
      </form>
      <p className="mt-5 text-xs leading-5 text-muted">Registration is available on the current API. Invite acceptance is not yet exposed by the backend.</p>
    </div>
  </main>;
}
