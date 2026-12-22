
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/services/api";
import type {
  BackendConversation,
  BackendMessage,
  UserProfile,
} from "@/services/api";
import {
  MessageCircle,
  Search,
  Send,
  RefreshCw,
} from "lucide-react";

interface MessagingProps {
  currentUserId: number;
}

export default function Messaging({ currentUserId }: MessagingProps) {
  const [conversations, setConversations] = useState<BackendConversation[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [messages, setMessages] = useState<BackendMessage[]>([]);
  const [activeConversation, setActiveConversation] =
    useState<BackendConversation | null>(null);

  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [showNewMessage, setShowNewMessage] = useState(false);

  const otherParticipant = useCallback(
    (conversation: BackendConversation) =>
      conversation.participant_one.id === currentUserId
        ? conversation.participant_two
        : conversation.participant_one,
    [currentUserId],
  );

  const loadConversations = useCallback(async () => {
    try {
      const response = await api.getConversations();
      setConversations(response.results);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load conversations.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    try {
      const response = await api.getUsers();
      setUsers(response.results.filter((user) => user.id !== currentUserId));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load users.",
      );
    }
  }, [currentUserId]);

  const loadMessages = useCallback(
    async (conversationId: number) => {
      try {
        const response = await api.getConversationMessages(conversationId);
        setMessages(response);

        await api.markMessagesRead(conversationId);

        setConversations((previous) =>
          previous.map((conversation) =>
            conversation.id === conversationId
              ? { ...conversation, unread_count: 0 }
              : conversation,
          ),
        );
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load messages.",
        );
      }
    },
    [],
  );

  useEffect(() => {
    void loadConversations();
    void loadUsers();

    const interval = window.setInterval(() => {
      void loadConversations();
    }, 5000);

    return () => window.clearInterval(interval);
  }, [loadConversations, loadUsers]);

  useEffect(() => {
    if (!activeConversation) {
      setMessages([]);
      return;
    }

    void loadMessages(activeConversation.id);

    const interval = window.setInterval(() => {
      void loadMessages(activeConversation.id);
    }, 3000);

    return () => window.clearInterval(interval);
  }, [activeConversation, loadMessages]);

  const startConversation = async (recipientId: number) => {
    try {
      setError("");

      const conversation = await api.createConversation(recipientId);

      await loadConversations();

      const refreshed = await api.getConversations();
      const selected =
        refreshed.results.find((item) => item.id === conversation.id) ??
        conversation;

      setConversations(refreshed.results);
      setActiveConversation(selected);
      setShowNewMessage(false);
      setSearch("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to start conversation.",
      );
    }
  };

  const sendMessage = async () => {
    const content = draft.trim();

    if (!content || !activeConversation || sending) return;

    try {
      setSending(true);
      setError("");

      const message = await api.sendMessage(
        activeConversation.id,
        content,
      );

      setMessages((previous) => [...previous, message]);
      setDraft("");

      await loadConversations();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to send message.",
      );
    } finally {
      setSending(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return users;

    return users.filter((user) =>
      `${user.username} ${user.first_name} ${user.last_name}`
        .toLowerCase()
        .includes(query),
    );
  }, [search, users]);

  const filteredConversations = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query || showNewMessage) return conversations;

    return conversations.filter((conversation) =>
      otherParticipant(conversation).username
        .toLowerCase()
        .includes(query),
    );
  }, [conversations, otherParticipant, search, showNewMessage]);

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Messages</h1>
        <p className="mt-1 text-sm text-[#929caf]">
          Your private conversations with other developers.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="grid min-h-[560px] overflow-hidden rounded-2xl border border-[#2b3244] bg-[#191f2d] md:grid-cols-[300px_1fr]">
        <aside className="border-b border-[#2b3244] md:border-b-0 md:border-r">
          <div className="flex items-center justify-between border-b border-[#2b3244] p-4">
            <h2 className="font-semibold text-white">Conversations</h2>

            <button
              type="button"
              onClick={() => {
                setShowNewMessage((previous) => !previous);
                setSearch("");
              }}
              className="rounded-lg bg-[#706BFF] px-3 py-2 text-xs font-semibold text-white hover:bg-[#625df0]"
            >
              {showNewMessage ? "Cancel" : "New message"}
            </button>
          </div>

          <div className="relative p-3">
            <Search
              size={15}
              className="absolute left-6 top-1/2 -translate-y-1/2 text-[#8791a5]"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={
                showNewMessage
                  ? "Find a developer..."
                  : "Search conversations..."
              }
              className="w-full rounded-lg border border-[#30374a] bg-[#141925] py-2 pl-9 pr-3 text-sm text-white outline-none focus:border-[#706BFF]"
            />
          </div>

          <div className="max-h-[450px] overflow-y-auto">
            {showNewMessage ? (
              filteredUsers.length === 0 ? (
                <p className="p-5 text-center text-sm text-[#8791a5]">
                  No matching developers found.
                </p>
              ) : (
                filteredUsers.map((user) => (
                  <button
                    type="button"
                    key={user.id}
                    onClick={() => void startConversation(user.id)}
                    className="flex w-full items-center gap-3 border-b border-[#2b3244] p-4 text-left hover:bg-[#22293a]"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#30334f] text-sm font-semibold text-[#b4b0ff]">
                      {user.username.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {`${user.first_name} ${user.last_name}`.trim() ||
                          user.username}
                      </p>
                      <p className="text-xs text-[#8791a5]">
                        @{user.username}
                      </p>
                    </div>
                  </button>
                ))
              )
            ) : loading ? (
              <p className="p-5 text-center text-sm text-[#8791a5]">
                Loading conversations...
              </p>
            ) : filteredConversations.length === 0 ? (
              <p className="p-5 text-center text-sm text-[#8791a5]">
                No conversations yet. Start a new message.
              </p>
            ) : (
              filteredConversations.map((conversation) => {
                const participant = otherParticipant(conversation);

                return (
                  <button
                    type="button"
                    key={conversation.id}
                    onClick={() => setActiveConversation(conversation)}
                    className={`flex w-full items-center gap-3 border-b border-[#2b3244] p-4 text-left hover:bg-[#22293a] ${
                      activeConversation?.id === conversation.id
                        ? "bg-[#706BFF]/10"
                        : ""
                    }`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#30334f] text-sm font-semibold text-[#b4b0ff]">
                      {participant.username.slice(0, 1).toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">
                        {participant.username}
                      </p>
                      <p className="truncate text-xs text-[#8791a5]">
                        {conversation.latest_message?.content ??
                          "No messages yet"}
                      </p>
                    </div>

                    {conversation.unread_count > 0 && (
                      <span className="rounded-full bg-[#706BFF] px-2 py-1 text-[10px] text-white">
                        {conversation.unread_count}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <div className="flex min-h-[560px] flex-col">
          {activeConversation ? (
            <>
              <div className="flex items-center gap-3 border-b border-[#2b3244] p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#30334f] text-sm font-semibold text-[#b4b0ff]">
                  {otherParticipant(activeConversation).username
                    .slice(0, 1)
                    .toUpperCase()}
                </div>

                <div>
                  <p className="font-semibold text-white">
                    {otherParticipant(activeConversation).username}
                  </p>
                  <p className="text-xs text-[#8791a5]">
                    Private conversation
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void loadMessages(activeConversation.id)}
                  className="ml-auto rounded-lg p-2 text-[#8791a5] hover:bg-[#22293a] hover:text-white"
                  aria-label="Refresh messages"
                >
                  <RefreshCw size={16} />
                </button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {messages.length === 0 ? (
                  <p className="py-12 text-center text-sm text-[#8791a5]">
                    No messages yet. Send the first message.
                  </p>
                ) : (
                  messages.map((message) => {
                    const isMine = message.sender.id === currentUserId;

                    return (
                      <div
                        key={message.id}
                        className={`flex ${
                          isMine ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                            isMine
                              ? "bg-[#706BFF] text-white"
                              : "bg-[#252d3e] text-[#e2e6ef]"
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words text-sm">
                            {message.content}
                          </p>
                          <div className="mt-2 flex items-center justify-end gap-2">
                            <span className="text-[10px] opacity-70">
                              {new Date(message.created_at).toLocaleTimeString(
                                [],
                                { hour: "2-digit", minute: "2-digit" },
                              )}
                            </span>
                            {isMine && message.is_read && (
                              <span className="text-[10px] opacity-80">
                                Read
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void sendMessage();
                }}
                className="flex items-center gap-2 border-t border-[#2b3244] p-3"
              >
                <input
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  maxLength={5000}
                  placeholder="Write a message..."
                  className="min-w-0 flex-1 rounded-xl border border-[#30374a] bg-[#141925] px-4 py-3 text-sm text-white outline-none focus:border-[#706BFF]"
                />

                <button
                  type="submit"
                  disabled={!draft.trim() || sending}
                  className="rounded-xl bg-[#706BFF] p-3 text-white hover:bg-[#625df0] disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Send message"
                >
                  <Send size={17} />
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <MessageCircle size={42} className="text-[#706BFF]" />
              <h3 className="mt-4 font-semibold text-white">
                Your messages
              </h3>
              <p className="mt-2 max-w-sm text-sm text-[#8791a5]">
                Select a conversation or start a new message to communicate
                privately with another developer.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
