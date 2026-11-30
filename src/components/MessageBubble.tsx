import { useState } from "react";
import { AlertCircle, Check, Copy, RotateCcw } from "lucide-react";
import type { Message } from "../types/chat";
import { copyTextToClipboard } from "../utils/clipboard";
import { LumenLogo } from "./LumenLogo";
import { MarkdownRenderer } from "./MarkdownRenderer";

interface MessageBubbleProps {
  message: Message;
  isStreaming?: boolean;
  isLastAssistant?: boolean;
  onRegenerate?: () => void;
}

function formatMessageTime(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(timestamp));
  } catch {
    return "";
  }
}

export function MessageBubble({
  message,
  isStreaming = false,
  isLastAssistant = false,
  onRegenerate,
}: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyReply = async () => {
    const ok = await copyTextToClipboard(message.content);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  if (message.role === "user") {
    return (
      <div className="flex justify-end w-full">
        <div className="max-w-[85%] sm:max-w-[75%] bg-[#1D2432] border border-white/[0.08] rounded-2xl rounded-br-sm px-4 py-3 text-[15px] leading-[1.6] text-slate-100 whitespace-pre-wrap break-words shadow-xs">
          {message.content}
        </div>
      </div>
    );
  }

  const timeLabel = formatMessageTime(message.createdAt);

  return (
    <div className="flex justify-start w-full">
      <article
        className={`w-full sm:max-w-[90%] rounded-2xl rounded-bl-sm px-4 py-3.5 sm:px-5 sm:py-4 border transition-colors ${
          message.isError
            ? "bg-red-950/30 border-red-500/25"
            : "bg-[#141923] border-white/[0.07]"
        }`}
      >
        {/* Assistant Bubble Header */}
        <div className="flex items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            {message.isError ? (
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            ) : (
              <LumenLogo className="w-5 h-5 shrink-0" />
            )}
            <span className="font-[family-name:var(--font-display)] text-xs font-semibold text-slate-300">
              {message.isError ? "Response Error" : "Lumen"}
            </span>
          </div>
          {timeLabel && (
            <time
              dateTime={new Date(message.createdAt).toISOString()}
              className="text-[11px] text-slate-500 tabular-nums shrink-0"
            >
              {timeLabel}
            </time>
          )}
        </div>

        {/* Message Body */}
        {isStreaming && !message.content ? (
          <div className="flex items-center gap-2 py-1 text-sm text-slate-400">
            <span className="inline-flex items-center gap-1" aria-hidden="true">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/70 animate-pulse [animation-delay:150ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/40 animate-pulse [animation-delay:300ms]" />
            </span>
            <span>Thinking...</span>
          </div>
        ) : message.isError ? (
          <p className="text-sm text-red-200 leading-relaxed break-words">
            {message.content}
          </p>
        ) : (
          <div className="min-w-0">
            <MarkdownRenderer content={message.content} />
            {isStreaming && (
              <span
                className="inline-block w-2 h-4 ml-1 align-middle bg-emerald-400/80 rounded-xs animate-pulse"
                aria-hidden="true"
              />
            )}
          </div>
        )}

        {/* Action Row with Copy Button on Every AI Reply */}
        {message.content.trim().length > 0 && !isStreaming && (
          <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={handleCopyReply}
              className="min-h-[36px] px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white hover:bg-white/[0.07] active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 whitespace-nowrap"
              aria-label={copied ? "Reply copied to clipboard" : "Copy reply"}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-300">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>

            {isLastAssistant && onRegenerate && (
              <button
                type="button"
                onClick={onRegenerate}
                className="min-h-[36px] px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white hover:bg-white/[0.07] active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 whitespace-nowrap"
                aria-label="Regenerate response"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Regenerate</span>
              </button>
            )}
          </div>
        )}
      </article>
    </div>
  );
}
