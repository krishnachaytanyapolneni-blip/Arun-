import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, Code2, Compass, Lightbulb, Menu, PanelLeft, PenLine, Plus } from "lucide-react";
import { ChatComposer } from "./components/ChatComposer";
import { LumenLogo } from "./components/LumenLogo";
import { MessageBubble } from "./components/MessageBubble";
import { Sidebar } from "./components/Sidebar";
import type { Conversation, Message } from "./types/chat";
import {
  createId,
  deriveConversationTitle,
  loadActiveConversationId,
  loadConversations,
  saveActiveConversationId,
  saveConversations,
} from "./utils/storage";

interface StarterPrompt {
  title: string;
  subtitle: string;
  prompt: string;
  icon: typeof Lightbulb;
}

const STARTER_PROMPTS: StarterPrompt[] = [
  {
    title: "Explain a complex idea",
    subtitle: "Break down quantum computing in plain English",
    prompt: "Explain how quantum computing works in simple, intuitive terms with a real-world analogy.",
    icon: Lightbulb,
  },
  {
    title: "Write clean TypeScript",
    subtitle: "Build a debounced search hook in React",
    prompt: "Write a clean, reusable TypeScript React hook `useDebounce` with an example of using it for a search input.",
    icon: Code2,
  },
  {
    title: "Draft a thoughtful reply",
    subtitle: "Turn rough notes into a clear message",
    prompt: "Help me write a concise, friendly email following up on a project proposal sent last week.",
    icon: PenLine,
  },
  {
    title: "Plan a weekend trip",
    subtitle: "Organize a relaxed 2-day itinerary",
    prompt: "Give me a relaxed, practical 2-day itinerary template for exploring a new coastal city on foot.",
    icon: Compass,
  },
];

export default function App() {
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    loadConversations()
  );
  const [activeId, setActiveId] = useState<string | null>(() => {
    const savedId = loadActiveConversationId();
    const list = loadConversations();
    if (savedId && list.some((c) => c.id === savedId)) {
      return savedId;
    }
    return list[0]?.id ?? null;
  });

  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return window.innerWidth >= 768;
    }
    return false;
  });

  const [input, setInput] = useState("");
  const [streamingConvId, setStreamingConvId] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const shouldAutoScrollRef = useRef(true);

  const activeConversation =
    conversations.find((c) => c.id === activeId) ?? null;

  const isStreaming = streamingConvId !== null;

  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    saveActiveConversationId(activeId);
  }, [activeId]);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 80;
    shouldAutoScrollRef.current = nearBottom;
    setShowScrollBottom(!nearBottom && el.scrollHeight > el.clientHeight + 120);
  };

  useEffect(() => {
    if (shouldAutoScrollRef.current) {
      scrollToBottom("auto");
    }
  }, [activeConversation?.messages, scrollToBottom]);

  useEffect(() => {
    shouldAutoScrollRef.current = true;
    scrollToBottom("auto");
    setShowScrollBottom(false);
  }, [activeId, scrollToBottom]);

  const stopStreaming = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setStreamingConvId(null);
  }, []);

  const handleNewChat = useCallback(() => {
    if (isStreaming) {
      stopStreaming();
    }
    setActiveId(null);
    setInput("");
  }, [isStreaming, stopStreaming]);

  const handleSelectConversation = useCallback(
    (id: string) => {
      if (isStreaming && id !== streamingConvId) {
        stopStreaming();
      }
      setActiveId(id);
    },
    [isStreaming, streamingConvId, stopStreaming]
  );

  const handleDeleteConversation = useCallback(
    (id: string) => {
      if (streamingConvId === id) {
        stopStreaming();
      }
      setConversations((prev) => {
        const remaining = prev.filter((c) => c.id !== id);
        if (activeId === id) {
          setActiveId(remaining[0]?.id ?? null);
        }
        return remaining;
      });
    },
    [activeId, streamingConvId, stopStreaming]
  );

  const handleClearAll = useCallback(() => {
    if (isStreaming) {
      stopStreaming();
    }
    setConversations([]);
    setActiveId(null);
  }, [isStreaming, stopStreaming]);

  const streamReply = useCallback(
    async (
      convId: string,
      historyMessages: Message[],
      assistantMsgId: string
    ) => {
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setStreamingConvId(convId);
      shouldAutoScrollRef.current = true;

      const appendDelta = (delta: string) => {
        setConversations((prev) =>
          prev.map((conv) => {
            if (conv.id !== convId) return conv;
            return {
              ...conv,
              updatedAt: Date.now(),
              messages: conv.messages.map((m) =>
                m.id === assistantMsgId
                  ? { ...m, content: m.content + delta }
                  : m
              ),
            };
          })
        );
      };

      const markError = (errorText: string) => {
        setConversations((prev) =>
          prev.map((conv) => {
            if (conv.id !== convId) return conv;
            return {
              ...conv,
              updatedAt: Date.now(),
              messages: conv.messages.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      content: m.content
                        ? `${m.content}\n\n${errorText}`
                        : errorText,
                      isError: true,
                    }
                  : m
              ),
            };
          })
        );
      };

      try {
        const response = await fetch("/api/chat/stream", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            messages: historyMessages
              .filter((m) => !m.isError && m.content.trim().length > 0)
              .map((m) => ({ role: m.role, content: m.content })),
          }),
        });

        if (!response.ok) {
          let errMsg = "Could not reach the assistant. Please try again.";
          try {
            const errJson = (await response.json()) as { error?: string };
            if (errJson?.error) errMsg = errJson.error;
          } catch {
            // Keep default message
          }
          markError(errMsg);
          return;
        }

        const reader = response.body?.getReader();
        if (!reader) {
          markError("Streaming response was unavailable.");
          return;
        }

        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split("\n\n");
          buffer = events.pop() ?? "";

          for (const event of events) {
            const lines = event.split("\n");
            for (const line of lines) {
              if (!line.startsWith("data: ")) continue;
              const rawPayload = line.slice(6).trim();
              if (!rawPayload) continue;
              try {
                const payload = JSON.parse(rawPayload) as {
                  text?: string;
                  error?: string;
                  done?: boolean;
                };
                if (payload.text) {
                  appendDelta(payload.text);
                }
                if (payload.error) {
                  markError(payload.error);
                }
              } catch {
                // Ignore malformed partial chunks
              }
            }
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        markError(
          "Connection interrupted while streaming the response. Please try again."
        );
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setStreamingConvId(null);
      }
    },
    []
  );

  const sendMessage = useCallback(
    async (textOverride?: string) => {
      const text = (textOverride ?? input).trim();
      if (!text || isStreaming) return;

      const now = Date.now();
      const userMsg: Message = {
        id: createId(),
        role: "user",
        content: text,
        createdAt: now,
      };
      const assistantMsg: Message = {
        id: createId(),
        role: "assistant",
        content: "",
        createdAt: now + 1,
      };

      if (!textOverride) {
        setInput("");
      }

      if (!activeConversation) {
        const newConvId = createId();
        const newConv: Conversation = {
          id: newConvId,
          title: deriveConversationTitle(text),
          messages: [userMsg, assistantMsg],
          createdAt: now,
          updatedAt: now,
        };
        setConversations((prev) => [newConv, ...prev]);
        setActiveId(newConvId);
        await streamReply(newConvId, [userMsg], assistantMsg.id);
      } else {
        const targetId = activeConversation.id;
        const nextHistory = [...activeConversation.messages, userMsg];
        const shouldUpdateTitle =
          activeConversation.messages.length === 0 ||
          activeConversation.title === "New Chat";

        setConversations((prev) =>
          prev
            .map((conv) =>
              conv.id === targetId
                ? {
                    ...conv,
                    title: shouldUpdateTitle
                      ? deriveConversationTitle(text)
                      : conv.title,
                    updatedAt: now,
                    messages: [...conv.messages, userMsg, assistantMsg],
                  }
                : conv
            )
            .sort((a, b) => b.updatedAt - a.updatedAt)
        );
        await streamReply(targetId, nextHistory, assistantMsg.id);
      }
    },
    [activeConversation, input, isStreaming, streamReply]
  );

  const handleRegenerate = useCallback(async () => {
    if (!activeConversation || isStreaming) return;
    const msgs = activeConversation.messages;
    if (msgs.length === 0) return;

    const lastMsg = msgs[msgs.length - 1];
    if (lastMsg.role !== "assistant") return;

    const historyBeforeLastAssistant = msgs.slice(0, -1);
    const freshAssistantMsg: Message = {
      id: createId(),
      role: "assistant",
      content: "",
      createdAt: Date.now(),
    };

    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === activeConversation.id
          ? {
              ...conv,
              updatedAt: Date.now(),
              messages: [...historyBeforeLastAssistant, freshAssistantMsg],
            }
          : conv
      )
    );

    await streamReply(
      activeConversation.id,
      historyBeforeLastAssistant,
      freshAssistantMsg.id
    );
  }, [activeConversation, isStreaming, streamReply]);

  const messages = activeConversation?.messages ?? [];
  const lastAssistantIndex = messages.reduce(
    (acc, m, idx) => (m.role === "assistant" ? idx : acc),
    -1
  );

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-[#0E1116] text-slate-100">
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        isOpen={sidebarOpen}
        onCloseMobile={() => {
          if (window.innerWidth < 768) {
            setSidebarOpen(false);
          }
        }}
        onNewChat={handleNewChat}
        onSelectConversation={handleSelectConversation}
        onDeleteConversation={handleDeleteConversation}
        onClearAll={handleClearAll}
      />

      {/* Main Chat Pane */}
      <div className="flex-1 flex flex-col min-w-0 h-full relative">
        {/* Compact Sticky Top Bar (56px height) */}
        <header className="h-14 shrink-0 px-3 sm:px-5 border-b border-white/[0.06] bg-[#0E1116]/90 backdrop-blur-md flex items-center justify-between gap-4 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen((open) => !open)}
              className="min-h-[44px] min-w-[44px] -ml-1.5 flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-white/[0.06] active:scale-[0.97] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 shrink-0"
              aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
              title={sidebarOpen ? "Toggle sidebar" : "Open sidebar"}
            >
              <Menu className="w-5 h-5 md:hidden" />
              <PanelLeft className="w-5 h-5 hidden md:block" />
            </button>

            <h1 className="font-[family-name:var(--font-display)] text-sm sm:text-[15px] font-semibold text-slate-100 truncate">
              {activeConversation ? activeConversation.title : "Lumen Assistant"}
            </h1>
          </div>

          <button
            type="button"
            onClick={handleNewChat}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08] text-xs font-medium text-slate-200 hover:text-white inline-flex items-center gap-1.5 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70"
            aria-label="Start new chat"
          >
            <Plus className="w-4 h-4 text-emerald-400" />
            <span>New Chat</span>
          </button>
        </header>

        {/* Scrollable Message Viewport */}
        <main
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto overscroll-contain"
        >
          {messages.length === 0 ? (
            <div className="min-h-full flex flex-col justify-center max-w-2xl mx-auto px-4 py-8 sm:px-6">
              <div className="mb-8">
                <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-[#141923] border border-white/[0.08] mb-4">
                  <LumenLogo className="w-6 h-6" />
                </div>
                <h2 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-semibold text-white tracking-tight text-balance">
                  How can I help you today?
                </h2>
                <p className="text-sm sm:text-[15px] text-slate-400 mt-2 leading-relaxed max-w-lg">
                  Ask a question, brainstorm ideas, draft writing, or debug code. Every reply streams in real time with clean formatting.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                {STARTER_PROMPTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => sendMessage(item.prompt)}
                      className="text-left p-3.5 sm:p-4 rounded-2xl bg-[#141923] hover:bg-[#19202D] border border-white/[0.07] hover:border-emerald-400/30 active:scale-[0.99] transition-all flex items-start gap-3 min-h-[68px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70"
                    >
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-400/20 flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-4 h-4 text-emerald-400" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-[family-name:var(--font-display)] text-sm font-medium text-slate-100">
                          {item.title}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
                          {item.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto px-3 py-5 sm:px-6 sm:py-7 space-y-4 sm:space-y-5">
              {messages.map((msg, idx) => {
                const isMsgStreaming =
                  isStreaming &&
                  streamingConvId === activeConversation?.id &&
                  idx === messages.length - 1 &&
                  msg.role === "assistant";

                return (
                  <MessageBubble
                    key={msg.id}
                    message={msg}
                    isStreaming={isMsgStreaming}
                    isLastAssistant={idx === lastAssistantIndex}
                    onRegenerate={handleRegenerate}
                  />
                );
              })}
            </div>
          )}
        </main>

        {/* Scroll-to-bottom button when reading earlier history */}
        {showScrollBottom && (
          <button
            type="button"
            onClick={() => {
              shouldAutoScrollRef.current = true;
              scrollToBottom("smooth");
            }}
            className="absolute right-4 sm:right-8 bottom-24 z-10 min-h-[40px] min-w-[40px] rounded-full bg-[#1C2331] hover:bg-[#242D3E] border border-white/[0.12] text-slate-200 shadow-lg flex items-center justify-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            aria-label="Scroll to latest message"
            title="Scroll to bottom"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
        )}

        <ChatComposer
          value={input}
          onChange={setInput}
          onSubmit={() => sendMessage()}
          onStop={stopStreaming}
          isStreaming={isStreaming}
        />
      </div>
    </div>
  );
}
