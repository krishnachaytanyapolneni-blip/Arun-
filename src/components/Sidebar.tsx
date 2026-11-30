import { useEffect, useState } from "react";
import { MessageSquare, Plus, Trash2, X } from "lucide-react";
import type { Conversation } from "../types/chat";
import { groupConversationsByDate } from "../utils/storage";
import { LumenLogo } from "./LumenLogo";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  isOpen: boolean;
  onCloseMobile: () => void;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onClearAll: () => void;
}

export function Sidebar({
  conversations,
  activeId,
  isOpen,
  onCloseMobile,
  onNewChat,
  onSelectConversation,
  onDeleteConversation,
  onClearAll,
}: SidebarProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setConfirmClear(false);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseMobile();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCloseMobile]);

  const groups = groupConversationsByDate(conversations);

  const sidebarContent = (
    <div className="flex flex-col h-full w-[280px] md:w-[272px] bg-[#12161F] border-r border-white/[0.07] select-none">
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-14 border-b border-white/[0.06] shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <LumenLogo className="w-6 h-6 shrink-0" />
          <span className="font-[family-name:var(--font-display)] text-base font-semibold tracking-tight text-white truncate">
            Lumen
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="md:hidden min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary New Chat Action */}
      <div className="p-3 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/22 active:scale-[0.99] border border-emerald-400/30 text-emerald-200 hover:text-white font-medium text-sm flex items-center gap-2.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 whitespace-nowrap"
        >
          <Plus className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>New Chat</span>
        </button>
      </div>

      {/* Conversation History List */}
      <nav
        className="flex-1 overflow-y-auto px-2.5 pb-4 space-y-5"
        aria-label="Saved conversations"
      >
        {groups.length === 0 ? (
          <div className="px-3 py-10 text-center">
            <MessageSquare className="w-7 h-7 text-slate-600 mx-auto mb-2.5" />
            <p className="text-sm font-medium text-slate-400">No saved chats yet</p>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Your conversations will automatically appear here.
            </p>
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.label}>
              <h2 className="px-2.5 pb-1.5 text-xs font-medium text-slate-500">
                {group.label}
              </h2>
              <ul className="space-y-0.5">
                {group.items.map((conv) => {
                  const isActive = conv.id === activeId;
                  return (
                    <li key={conv.id} className="group relative flex items-center">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectConversation(conv.id);
                          onCloseMobile();
                        }}
                        className={`w-full min-h-[44px] pl-3 pr-10 py-2 rounded-xl text-left text-sm transition-colors flex items-center gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 ${
                          isActive
                            ? "bg-white/[0.09] text-white font-medium"
                            : "text-slate-300 hover:bg-white/[0.05] hover:text-white"
                        }`}
                      >
                        <MessageSquare
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? "text-emerald-400" : "text-slate-500"
                          }`}
                        />
                        <span className="truncate">{conv.title}</span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteConversation(conv.id);
                        }}
                        className="absolute right-1 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-red-300 hover:bg-red-500/15 opacity-75 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/70"
                        aria-label={`Delete chat: ${conv.title}`}
                        title="Delete conversation"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </nav>

      {/* Footer Clear History Control */}
      {conversations.length > 0 && (
        <div className="p-3 border-t border-white/[0.06] shrink-0">
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-red-300 hover:bg-red-500/10 flex items-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/70"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span>Clear all chats</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                }}
                className="flex-1 min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium bg-red-500/20 text-red-200 border border-red-500/30 hover:bg-red-500/30 transition-colors cursor-pointer"
              >
                Confirm clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium text-slate-300 hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      <div
        onClick={onCloseMobile}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/60 backdrop-blur-xs transition-opacity duration-200 md:hidden ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Mobile Slide-Out Drawer + Desktop Collapsible Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 transition-transform duration-200 ease-out md:static md:z-auto md:translate-x-0 md:transition-[width] md:duration-200 md:overflow-hidden shrink-0 ${
          isOpen
            ? "translate-x-0 md:w-[272px]"
            : "-translate-x-full md:w-0"
        }`}
        aria-label="Chat history sidebar"
      >
        {sidebarContent}
      </aside>
    </>
  );
}
