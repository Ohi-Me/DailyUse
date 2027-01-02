"use client";

import { Bug, Calculator, Lightbulb, Mail, MessageCircle } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Email } from "./email";

const KINDS = [
  { id: "idea", label: "Suggest a tool", Icon: Lightbulb, ask: "What should the tool do?", hint: "For example: I need to turn a bank statement PDF into Excel." },
  { id: "wrong", label: "Wrong answer", Icon: Calculator, ask: "What did you enter, and what should the answer be?", hint: "The numbers you typed help the most. Leave out anything private." },
  { id: "broken", label: "Something broke", Icon: Bug, ask: "What were you doing when it broke?", hint: "Mention your phone or browser if you know it." },
  { id: "other", label: "Something else", Icon: MessageCircle, ask: "What would you like to say?", hint: "" },
];
const noop = () => () => {};

/** Builds an email in the visitor's own mail app. The site itself sends nothing. */
export function FeedbackForm({ email }: { email: string }) {
  const query = useSyncExternalStore(noop, () => location.search, () => "");
  const [picked, setKind] = useState<string>();
  const [toolText, setTool] = useState<string>();
  const [message, setMessage] = useState("");
  const params = new URLSearchParams(query);
  const kind = KINDS.find((k) => k.id === (picked ?? params.get("about"))) ?? KINDS[0];
  const tool = toolText ?? (params.get("tool") ?? "").replace(/[^\p{L}\p{N} .,&()+/%-]/gu, "").slice(0, 80);
  const body = `${message.trim()}${tool && kind.id !== "idea" ? `\n\nTool: ${tool}` : ""}`;
  const href = `mailto:${email}?subject=${encodeURIComponent(`DailyUse: ${kind.label}${tool && kind.id !== "idea" ? ` (${tool})` : ""}`)}&body=${encodeURIComponent(body)}`;
  const ready = message.trim().length > 3;

  return (
    <form
      className="mt-8 space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready && email) location.href = href;
      }}
    >
      <fieldset>
        <legend className="sr-only">What is it about?</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {KINDS.map(({ id, label, Icon }) => (
            <label key={id} className="kind-card">
              <input type="radio" name="kind" checked={kind.id === id} onChange={() => setKind(id)} className="sr-only" />
              <Icon className="size-6" aria-hidden />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      {kind.id !== "idea" && kind.id !== "other" && (
        <div className="space-y-2">
          <label htmlFor="fb-tool" className="font-medium">
            Which tool?
          </label>
          <input id="fb-tool" value={tool} onChange={(e) => setTool(e.target.value)} maxLength={80} className="space-input" />
        </div>
      )}
      <div className="space-y-2">
        <label htmlFor="fb-msg" className="font-medium">
          {kind.ask}
        </label>
        <textarea id="fb-msg" value={message} onChange={(e) => setMessage(e.target.value)} rows={6} maxLength={1500} className="space-input py-3" />
        {kind.hint && <p className="text-sm text-muted-foreground">{kind.hint}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" size="lg" className="h-12 px-6 text-base" disabled={!ready || !email}>
          <Mail aria-hidden /> Open in my email app
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="h-12 px-5 text-base"
          disabled={!ready}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(body);
              toast.success("Message copied");
            } catch {
              toast.error("Copying is blocked here. Select the text and copy it instead.");
            }
          }}
        >
          Copy message
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        {email ? (
          <>
            Your email app opens with the message ready to send. No email app? Copy the message and send it to <Email address={email} className="font-medium text-foreground select-all" />.
          </>
        ) : (
          "The contact address isn't set up yet, so messages can't be sent from here."
        )}
      </p>
    </form>
  );
}
