"use client";

import { useState } from "react";
import { Button } from "@/src/components/ui/Button";
import { FormField } from "@/src/components/ui/FormField";
import { Input } from "@/src/components/ui/Input";
import { Select } from "@/src/components/ui/Select";
import { Textarea } from "@/src/components/ui/Textarea";
import { SlideOverDrawer } from "@/src/components/ui/SlideOverDrawer";
import { api, ApiError } from "@/src/lib/api";
import type { Agent } from "@/src/lib/types";

export default function AgentDrawer({ open, agent, onClose, onSaved }: { open: boolean; agent: Agent | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(agent?.name ?? "");
  const [voice, setVoice] = useState(agent?.voice ?? "default");
  const [systemPrompt, setSystemPrompt] = useState(agent?.system_prompt ?? "");
  const [status, setStatus] = useState(agent?.status ?? "active");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api<Agent>(agent ? `/api/v1/agents/${agent.id}` : "/api/v1/agents", {
        method: agent ? "PATCH" : "POST",
        body: agent ? { name, voice, system_prompt: systemPrompt, status } : { name, voice, system_prompt: systemPrompt },
      });
      onSaved();
      onClose();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Could not save this agent.");
    } finally {
      setLoading(false);
    }
  }

  return <SlideOverDrawer open={open} onClose={onClose} title={agent ? "Edit agent" : "Create agent"}>
    <form className="space-y-5" onSubmit={submit}>
      <FormField label="Agent name" htmlFor="agent-name"><Input id="agent-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={160} required /></FormField>
      <FormField label="Voice" htmlFor="agent-voice" hint="Use the voice identifier configured in your voice provider."><Input id="agent-voice" value={voice} onChange={(event) => setVoice(event.target.value)} maxLength={80} required /></FormField>
      <FormField label="System prompt" htmlFor="agent-prompt"><Textarea id="agent-prompt" value={systemPrompt} onChange={(event) => setSystemPrompt(event.target.value)} maxLength={20000} /></FormField>
      {agent && <FormField label="Status" htmlFor="agent-status"><Select id="agent-status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="active">Active</option><option value="paused">Paused</option><option value="archived">Archived</option></Select></FormField>}
      <p className="rounded-lg bg-canvas p-3 text-xs leading-5 text-muted">Language and greeting are not fields in the current agent API.</p>
      {error && <p role="alert" className="text-sm text-[var(--status-danger-text)]">{error}</p>}
      <div className="flex justify-end gap-2 border-t border-border pt-5"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={loading}>{agent ? "Save changes" : "Create agent"}</Button></div>
    </form>
  </SlideOverDrawer>;
}
