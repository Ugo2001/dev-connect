
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Code2,
  Eye,
  GitFork,
  Heart,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

import {
  api,
  type BackendSnippet,
  type BackendSnippetDetail,
  type SnippetLanguage,
  type SnippetVisibility,
  type CreateSnippetInput,
} from "@/services/api";

interface SnippetsProps {
  isAuthenticated: boolean;
  currentUserId: number | null;
  onRequireAuth: () => void;
}

type Ordering =
  | "created_at"
  | "-created_at"
  | "views_count"
  | "-views_count"
  | "likes_count"
  | "-likes_count"
  | "forks_count"
  | "-forks_count";

const inputClass =
  "w-full rounded-xl border border-[#343c50] bg-[#151a26] px-4 py-3 text-sm text-white outline-none placeholder:text-[#737e93] focus:border-[#aaa5ff]";

const buttonClass =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#706BFF] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#817cff] disabled:cursor-not-allowed disabled:opacity-50";

function formatDate(value: string) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Recently"
    : date.toLocaleDateString();
}

function SnippetCard({
  snippet,
  onOpen,
  onLike,
  isAuthenticated,
  onRequireAuth,
}: {
  snippet: BackendSnippet;
  onOpen: () => void;
  onLike: () => void;
  isAuthenticated: boolean;
  onRequireAuth: () => void;
}) {
  return (
    <article className="overflow-hidden rounded-2xl border border-[#2b3244] bg-[#191f2d]">
      <div className="p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="rounded-lg bg-[#292f43] px-3 py-1 text-xs text-[#aaa5ff]">
            {snippet.language?.name || "Unspecified"}
          </span>

          <span className="text-xs text-[#7f899d]">
            {formatDate(snippet.created_at)}
          </span>
        </div>

        <button
          type="button"
          onClick={onOpen}
          className="block w-full text-left"
        >
          <h3 className="text-lg font-semibold text-white transition hover:text-[#aaa5ff]">
            {snippet.title}
          </h3>

          <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#9ba6b9]">
            {snippet.description || "No description provided."}
          </p>
        </button>

        {snippet.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {snippet.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-[#252c3d] px-2 py-1 text-[11px] text-[#aab3c3]"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        <div className="mt-5 overflow-hidden rounded-xl border border-[#30384b] bg-[#111722]">
          <pre className="max-h-36 overflow-hidden whitespace-pre-wrap break-words p-4 font-mono text-xs leading-6 text-[#c4cce0]">
            {snippet.code_preview || "No code preview available."}
          </pre>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[#8b95a8]">
            @{snippet.author.username}
          </span>

          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1 text-xs text-[#8b95a8]">
              <Eye size={14} />
              {snippet.views_count}
            </span>

            <button
              type="button"
              onClick={() => {
                if (!isAuthenticated) {
                  onRequireAuth();
                  return;
                }

                onLike();
              }}
              className={`flex items-center gap-1 text-xs ${
                snippet.is_liked ? "text-pink-400" : "text-[#8b95a8]"
              }`}
              aria-label="Like snippet"
            >
              <Heart
                size={14}
                fill={snippet.is_liked ? "currentColor" : "none"}
              />
              {snippet.likes_count}
            </button>

            <span className="flex items-center gap-1 text-xs text-[#8b95a8]">
              <GitFork size={14} />
              {snippet.forks_count}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpen}
          className="mt-4 w-full border-t border-[#30384b] pt-4 text-left text-xs font-semibold text-[#aaa5ff]"
        >
          View snippet and comments →
        </button>
      </div>
    </article>
  );
}

export default function Snippets({
  isAuthenticated,
  currentUserId,
  onRequireAuth,
}: SnippetsProps) {
  const [snippets, setSnippets] = useState<BackendSnippet[]>([]);
  const [languages, setLanguages] = useState<SnippetLanguage[]>([]);

  const [loading, setLoading] = useState(true);
  const [languagesLoading, setLanguagesLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [language, setLanguage] = useState("");
  const [ordering, setOrdering] = useState<Ordering>("-created_at");

  const [selectedSnippet, setSelectedSnippet] =
    useState<BackendSnippetDetail | null>(null);

  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editingSnippetId, setEditingSnippetId] = useState<number | null>(
    null,
  );
  const [createError, setCreateError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [code, setCode] = useState("");
  const [languageId, setLanguageId] = useState("");
  const [visibility, setVisibility] =
    useState<SnippetVisibility>("public");
  const [tags, setTags] = useState("");

  const [comment, setComment] = useState("");
  const [commentError, setCommentError] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);

  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage("");
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  useEffect(() => {
    let active = true;

    const loadLanguages = async () => {
      try {
        const result = await api.getLanguages();

        if (active) {
          setLanguages(result);
        }
      } catch (err) {
        if (active) {
          console.error("Unable to load snippet languages:", err);
        }
      } finally {
        if (active) {
          setLanguagesLoading(false);
        }
      }
    };

    void loadLanguages();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    const loadSnippets = async () => {
      setLoading(true);
      setError("");

      try {
        const result = await api.getSnippets({
          search: search.trim() || undefined,
          language: language || undefined,
          ordering,
        });

        if (active) {
          setSnippets(result.results);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load snippets.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadSnippets();

    return () => {
      active = false;
    };
  }, [search, language, ordering]);

  const refreshSnippets = async () => {
    const result = await api.getSnippets({
      search: search.trim() || undefined,
      language: language || undefined,
      ordering,
    });

    setSnippets(result.results);
  };

  const resetSnippetForm = () => {
    setTitle("");
    setDescription("");
    setCode("");
    setLanguageId("");
    setVisibility("public");
    setTags("");
    setEditingSnippetId(null);
    setCreateError("");
    setShowCreateForm(false);
  };

  const openSnippet = async (id: number) => {
    setSelectedSnippet(null);
    setDetailError("");
    setDetailLoading(true);

    try {
      const result = await api.getSnippet(id);
      setSelectedSnippet(result);
    } catch (err) {
      setDetailError(
        err instanceof Error
          ? err.message
          : "Unable to load this snippet.",
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCreateSnippet = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }

    if (!title.trim() || !code.trim() || !languageId) {
      setCreateError("Title, language and code are required.");
      return;
    }

    const input: CreateSnippetInput = {
      title: title.trim(),
      description: description.trim(),
      code,
      language_id: Number(languageId),
      visibility,
      tags: tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    };

    const snippetBeingEdited = editingSnippetId;

    setCreating(true);
    setCreateError("");
    setSuccessMessage("");

    try {
      if (snippetBeingEdited !== null) {
        await api.updateSnippet(snippetBeingEdited, input);

        const refreshedDetail = await api.getSnippet(snippetBeingEdited);

        setSelectedSnippet(refreshedDetail);
        setSuccessMessage("Your snippet was updated successfully.");
      } else {
        await api.createSnippet(input);
        setSelectedSnippet(null);
        setSuccessMessage("Your snippet was created successfully.");
      }

      resetSnippetForm();
      await refreshSnippets();
    } catch (err) {
      setCreateError(
        err instanceof Error
          ? err.message
          : snippetBeingEdited !== null
            ? "Unable to update your snippet."
            : "Unable to create your snippet.",
      );
    } finally {
      setCreating(false);
    }
  };

  const handleEditSnippet = (snippet: BackendSnippetDetail) => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }

    if (snippet.author.id !== currentUserId) {
      setDetailError("You can only edit your own snippets.");
      return;
    }

    setEditingSnippetId(snippet.id);
    setTitle(snippet.title);
    setDescription(snippet.description);
    setCode(snippet.code);
    setLanguageId(String(snippet.language?.id ?? ""));
    setVisibility(snippet.visibility);
    setTags(snippet.tags.join(", "));
    setCreateError("");
    setSuccessMessage("");

    // Exit detail view so the edit form can render.
    setSelectedSnippet(null);
    setDetailError("");
    setShowCreateForm(true);
  };

  const handleDeleteSnippet = async () => {
    if (!selectedSnippet) return;

    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }

    if (selectedSnippet.author.id !== currentUserId) {
      setDetailError("You can only delete your own snippets.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${selectedSnippet.title}"? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setActionLoading(true);
    setDetailError("");

    try {
      await api.deleteSnippet(selectedSnippet.id);

      setSelectedSnippet(null);
      setComment("");
      setCommentError("");

      await refreshSnippets();

      setSuccessMessage("Your snippet was deleted successfully.");
    } catch (err) {
      setDetailError(
        err instanceof Error
          ? err.message
          : "Unable to delete this snippet.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleLike = async (snippet: BackendSnippet) => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }

    try {
      const result = snippet.is_liked
        ? await api.unlikeSnippet(snippet.id)
        : await api.likeSnippet(snippet.id);

      setSnippets((current) =>
        current.map((item) =>
          item.id === snippet.id
            ? {
                ...item,
                is_liked: !snippet.is_liked,
                likes_count:
                  result.likes_count ??
                  Math.max(
                    0,
                    item.likes_count + (snippet.is_liked ? -1 : 1),
                  ),
              }
            : item,
        ),
      );

      if (selectedSnippet?.id === snippet.id) {
        setSelectedSnippet((current) =>
          current
            ? {
                ...current,
                is_liked: !snippet.is_liked,
                likes_count:
                  result.likes_count ??
                  Math.max(
                    0,
                    current.likes_count + (snippet.is_liked ? -1 : 1),
                  ),
              }
            : current,
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update like.",
      );
    }
  };

  const handleFork = async () => {
    if (!selectedSnippet) return;

    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }

    setActionLoading(true);
    setDetailError("");

    try {
      const forked = await api.forkSnippet(selectedSnippet.id);
      setSelectedSnippet(forked);

      await refreshSnippets();

      setSuccessMessage("Snippet forked successfully.");
    } catch (err) {
      setDetailError(
        err instanceof Error ? err.message : "Unable to fork snippet.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleComment = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!selectedSnippet || !comment.trim()) return;

    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }

    setCommentSubmitting(true);
    setCommentError("");

    try {
      await api.createSnippetComment({
        snippet: selectedSnippet.id,
        content: comment.trim(),
      });

      setComment("");

      const refreshed = await api.getSnippet(selectedSnippet.id);
      setSelectedSnippet(refreshed);
    } catch (err) {
      setCommentError(
        err instanceof Error
          ? err.message
          : "Unable to submit your comment.",
      );
    } finally {
      setCommentSubmitting(false);
    }
  };

  const closeDetail = () => {
    setSelectedSnippet(null);
    setDetailError("");
    setComment("");
    setCommentError("");
  };

  if (selectedSnippet || detailLoading || detailError) {
    return (
      <section className="space-y-6">
        <button
          type="button"
          onClick={closeDetail}
          className="inline-flex items-center gap-2 text-sm text-[#aaa5ff] hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to snippets
        </button>

        {successMessage && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-300">
            {successMessage}
            <button
              type="button"
              onClick={() => setSuccessMessage("")}
              aria-label="Dismiss message"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {detailLoading && (
          <p className="py-12 text-center text-sm text-[#8b95a8]">
            Loading snippet...
          </p>
        )}

        {detailError && (
          <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            {detailError}
          </p>
        )}

        {selectedSnippet && (
          <>
            <div className="rounded-2xl border border-[#2b3244] bg-[#191f2d] p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="text-xs text-[#aaa5ff]">
                    {selectedSnippet.language?.name || "Unspecified"}
                  </span>

                  <h2 className="mt-2 text-2xl font-bold text-white">
                    {selectedSnippet.title}
                  </h2>

                  <p className="mt-2 text-sm text-[#9ba6b9]">
                    {selectedSnippet.description}
                  </p>

                  <p className="mt-3 text-xs text-[#7f899d]">
                    By @{selectedSnippet.author.username} ·{" "}
                    {formatDate(selectedSnippet.created_at)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {selectedSnippet.author.id === currentUserId && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleEditSnippet(selectedSnippet)}
                        className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#343c50] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#252c3d]"
                      >
                        Edit snippet
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleDeleteSnippet()}
                        disabled={actionLoading}
                        className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-red-500/40 px-4 py-2.5 text-sm font-semibold text-red-300 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 size={15} />
                        {actionLoading ? "Deleting..." : "Delete"}
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleFork()}
                    disabled={actionLoading}
                    className={buttonClass}
                  >
                    <GitFork size={15} />
                    {actionLoading ? "Please wait..." : "Fork snippet"}
                  </button>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-5 border-y border-[#30384b] py-4 text-xs text-[#9ba6b9]">
                <button
                  type="button"
                  onClick={() => void handleLike(selectedSnippet)}
                  className={
                    selectedSnippet.is_liked
                      ? "flex items-center gap-2 text-pink-400"
                      : "flex items-center gap-2"
                  }
                >
                  <Heart
                    size={15}
                    fill={
                      selectedSnippet.is_liked
                        ? "currentColor"
                        : "none"
                    }
                  />
                  {selectedSnippet.likes_count} likes
                </button>

                <span className="flex items-center gap-2">
                  <Eye size={15} />
                  {selectedSnippet.views_count} views
                </span>

                <span className="flex items-center gap-2">
                  <GitFork size={15} />
                  {selectedSnippet.forks_count} forks
                </span>

                <span className="flex items-center gap-2">
                  <MessageCircle size={15} />
                  {selectedSnippet.comments.length} comments
                </span>
              </div>

              {selectedSnippet.tags.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {selectedSnippet.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-[#252c3d] px-2 py-1 text-xs text-[#aab3c3]"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-6 overflow-hidden rounded-xl border border-[#30384b] bg-[#111722]">
                <pre className="overflow-x-auto p-5 font-mono text-xs leading-6 text-[#d2d8e5]">
                  <code>{selectedSnippet.code}</code>
                </pre>
              </div>

              {selectedSnippet.forked_from_snippet && (
                <p className="mt-4 text-xs text-[#8b95a8]">
                  Forked from {selectedSnippet.forked_from_snippet.title}
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-[#2b3244] bg-[#191f2d] p-6">
              <h3 className="text-lg font-semibold text-white">
                Comments ({selectedSnippet.comments.length})
              </h3>

              <form onSubmit={handleComment} className="mt-5 space-y-3">
                <textarea
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  placeholder="Share your thoughts about this snippet..."
                  rows={3}
                  maxLength={1000}
                  className={inputClass}
                />

                {commentError && (
                  <p className="text-xs text-red-400">{commentError}</p>
                )}

                <button
                  type="submit"
                  disabled={commentSubmitting || !comment.trim()}
                  className={buttonClass}
                >
                  {commentSubmitting ? "Posting..." : "Post comment"}
                </button>
              </form>

              <div className="mt-6 space-y-4">
                {selectedSnippet.comments.length === 0 ? (
                  <p className="text-sm text-[#8b95a8]">
                    No comments yet.
                  </p>
                ) : (
                  selectedSnippet.comments.map((item) => (
                    <div
                      key={item.id}
                      className="border-t border-[#30384b] pt-4"
                    >
                      <p className="text-xs font-semibold text-white">
                        @{item.author.username}
                      </p>

                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#b6bfd0]">
                        {item.content}
                      </p>

                      <p className="mt-2 text-[10px] text-[#7f899d]">
                        {formatDate(item.created_at)}
                        {item.line_number !== null &&
                          ` · Line ${item.line_number}`}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#aaa5ff]">
            <Code2 size={19} />
            <span className="text-xs font-semibold uppercase tracking-wider">
              Developer workspace
            </span>
          </div>

          <h1 className="mt-2 text-3xl font-bold text-white">
            Code Snippets
          </h1>

          <p className="mt-2 text-sm text-[#9ba6b9]">
            Discover, share and reuse useful code from the community.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!isAuthenticated) {
              onRequireAuth();
              return;
            }

            resetSnippetForm();
            setShowCreateForm(true);
          }}
          className={buttonClass}
        >
          <Plus size={17} />
          Create snippet
        </button>
      </div>

      {successMessage && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-300">
          {successMessage}
          <button
            type="button"
            onClick={() => setSuccessMessage("")}
            aria-label="Dismiss message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {showCreateForm && (
        <div className="rounded-2xl border border-[#343c50] bg-[#191f2d] p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">
              {editingSnippetId !== null
                ? "Edit snippet"
                : "Create a snippet"}
            </h2>

            <button
              type="button"
              onClick={resetSnippetForm}
              className="text-[#8b95a8] hover:text-white"
              aria-label="Close form"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleCreateSnippet} className="space-y-4">
            <div>
              <label className="mb-2 block text-xs text-[#aab3c3]">
                Title *
              </label>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={200}
                required
                placeholder="e.g. Python API request helper"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-xs text-[#aab3c3]">
                Description
              </label>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={2}
                placeholder="What does this code do?"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-xs text-[#aab3c3]">
                Programming language *
              </label>

              <select
                value={languageId}
                onChange={(event) => setLanguageId(event.target.value)}
                required
                disabled={languagesLoading}
                className={inputClass}
              >
                <option value="">Select a language</option>
                {languages.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-xs text-[#aab3c3]">
                Code *
              </label>
              <textarea
                value={code}
                onChange={(event) => setCode(event.target.value)}
                required
                rows={10}
                placeholder="Paste or write your code here..."
                className={`${inputClass} font-mono`}
              />
            </div>

            <div>
              <label className="mb-2 block text-xs text-[#aab3c3]">
                Tags
              </label>
              <input
                value={tags}
                onChange={(event) => setTags(event.target.value)}
                placeholder="python, django, api (comma separated)"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-xs text-[#aab3c3]">
                Visibility
              </label>
              <select
                value={visibility}
                onChange={(event) =>
                  setVisibility(event.target.value as SnippetVisibility)
                }
                className={inputClass}
              >
                <option value="public">Public</option>
                <option value="unlisted">Unlisted</option>
                <option value="private">Private</option>
              </select>
            </div>

            {createError && (
              <p className="text-sm text-red-400">{createError}</p>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={creating || languages.length === 0}
                className={buttonClass}
              >
                {creating
                  ? editingSnippetId !== null
                    ? "Saving..."
                    : "Creating..."
                  : editingSnippetId !== null
                    ? "Save changes"
                    : "Publish snippet"}
              </button>

              <button
                type="button"
                onClick={resetSnippetForm}
                className="rounded-xl border border-[#343c50] px-4 py-2.5 text-sm text-[#b6bfd0]"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-[1fr_220px_200px]">
        <div className="relative">
          <Search
            size={17}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7f899d]"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search snippets..."
            className={`${inputClass} pl-11`}
          />
        </div>

        <select
          value={language}
          onChange={(event) => setLanguage(event.target.value)}
          className={inputClass}
        >
          <option value="">All languages</option>
          {languages.map((item) => (
            <option key={item.id} value={item.slug}>
              {item.name}
            </option>
          ))}
        </select>

        <select
          value={ordering}
          onChange={(event) => setOrdering(event.target.value as Ordering)}
          className={inputClass}
        >
          <option value="-created_at">Newest first</option>
          <option value="created_at">Oldest first</option>
          <option value="-likes_count">Most liked</option>
          <option value="-views_count">Most viewed</option>
          <option value="-forks_count">Most forked</option>
        </select>
      </div>

      {loading ? (
        <p className="py-12 text-center text-sm text-[#8b95a8]">
          Loading snippets...
        </p>
      ) : error ? (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-300">
          {error}
          <button
            type="button"
            onClick={() => void refreshSnippets()}
            className="ml-3 font-semibold underline"
          >
            Try again
          </button>
        </div>
      ) : snippets.length === 0 ? (
        <div className="rounded-2xl border border-[#2b3244] bg-[#191f2d] px-5 py-14 text-center">
          <Code2 size={32} className="mx-auto text-[#7771ff]" />

          <h3 className="mt-4 text-lg font-semibold text-white">
            No snippets found
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#8b95a8]">
            There are no snippets matching your current search. Be the first
            to share useful code with the community.
          </p>

          <button
            type="button"
            onClick={() => {
              if (!isAuthenticated) {
                onRequireAuth();
                return;
              }

              resetSnippetForm();
              setShowCreateForm(true);
            }}
            className={`${buttonClass} mt-5`}
          >
            <Plus size={16} />
            Create the first snippet
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {snippets.map((snippet) => (
            <SnippetCard
              key={snippet.id}
              snippet={snippet}
              onOpen={() => void openSnippet(snippet.id)}
              onLike={() => void handleLike(snippet)}
              isAuthenticated={isAuthenticated}
              onRequireAuth={onRequireAuth}
            />
          ))}
        </div>
      )}

      <p className="text-center text-xs text-[#687388]">
        Showing {snippets.length} snippet(s) from the current results page.
      </p>
    </section>
  );
}
