import { useEffect, useRef, type FormEvent, type KeyboardEvent } from "react";
import { ArrowUp, Square } from "lucide-react";

interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  isStreaming: boolean;
}

export function ChatComposer({
  value,
  onChange,
  onSubmit,
  onStop,
  isStreaming,
}: ChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const nextHeight = Math.min(el.scrollHeight, 160);
    el.style.height = `${Math.max(nextHeight, 24)}px`;
  }, [value]);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      // Allow mobile virtual keyboard newlines if needed, or send on desktop Enter
      if (window.matchMedia("(pointer: fine)").matches) {
        e.preventDefault();
        if (!isStreaming && value.trim()) {
          onSubmit();
        }
      }
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isStreaming) {
      onStop();
      return;
    }
    if (value.trim()) {
      onSubmit();
    }
  };

  const canSend = value.trim().length > 0;

  return (
    <div className="shrink-0 bg-[#0E1116]/95 backdrop-blur-md border-t border-white/[0.06] px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:pt-3 sm:pb-4">
      <form
        onSubmit={handleFormSubmit}
        className="max-w-3xl mx-auto flex items-end gap-2 rounded-2xl bg-[#161B24] border border-white/[0.09] focus-within:border-emerald-400/50 transition-colors p-2 pl-3.5 sm:pl-4"
      >
        <label htmlFor="chat-input" className="sr-only">
          Message Lumen
        </label>
        <textarea
          id="chat-input"
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask Lumen anything..."
          className="flex-1 bg-transparent resize-none border-0 outline-none text-[16px] sm:text-[15px] leading-[1.5] text-slate-100 placeholder:text-slate-500 py-2 max-h-40 overflow-y-auto"
        />

        {isStreaming ? (
          <button
            type="submit"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-200 hover:bg-white text-slate-950 flex items-center justify-center shrink-0 active:scale-[0.96] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            aria-label="Stop generating"
            title="Stop generating"
          >
            <Square className="w-4 h-4 fill-current" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!canSend}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-white/[0.07] disabled:text-slate-500 text-slate-950 flex items-center justify-center shrink-0 active:scale-[0.96] transition-all cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            aria-label="Send message"
            title="Send message"
          >
            <ArrowUp className="w-5 h-5 stroke-[2.25]" />
          </button>
        )}
      </form>
      <p className="hidden sm:block max-w-3xl mx-auto text-center text-[11px] text-slate-500 mt-2">
        Press Enter to send · Shift + Enter for a new line
      </p>
    </div>
  );
}
