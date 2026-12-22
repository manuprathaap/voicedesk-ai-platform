export function LanguageChip({ language }: { language: "EN" | "HI" | "ML" }) {
  return <span className="rounded border border-border bg-surface px-2 py-0.5 text-[10px] font-semibold tracking-wide text-muted">{language}</span>;
}
