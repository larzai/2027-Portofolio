"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { supabase } from "@/lib/supabase";
import { IoShareSocialOutline } from "react-icons/io5";
import { IoChatbubbleOutline } from "react-icons/io5";
import { PiSmileySticker } from "react-icons/pi";
import { PiPaperPlaneRight } from "react-icons/pi";
import bannedKeywords from "@/datas/bannedKeyword.json";

import "./styles/Reaction.css";

type ReactionType = string;

interface ReactionProps {
  projectId: string;
  title: string;
  canAddComment?: boolean;
  commentVisitorId?: string;
}

interface Interaction {
  id?: string | number;
  visitor_id: string | null;
  reaction: string | null;
  share: boolean | null;
}

interface ReactionOption {
  id: string;
  icon?: string;
  stickerSrc?: string;
  label: string;
}

interface ProjectComment {
  id: string;
  project_id: string;
  visitor_id: string;
  author_name: string;
  message: string;
  created_at: string;
  updated_at: string;
  edited: boolean;
}

const EDIT_WINDOW_MS = 5 * 60 * 1000;
const VISITOR_STORAGE_KEY = "rifaldo_visitor_id";

const reactions: ReactionOption[] = [
  { id: "like", icon: "❤️", label: "Like" },
  { id: "fire", icon: "🔥", label: "Fire" },
  { id: "clap", icon: "👏", label: "Clap" },
  {
    id: "akuterdiam",
    stickerSrc: "/image/sticker/akuterdiam.webp",
    label: "Aku Terdiam",
  },
  {
    id: "gokil",
    stickerSrc: "/image/sticker/gokil.jpg",
    label: "Gokil",
  },
  {
    id: "izinkompe",
    stickerSrc: "/image/sticker/izinkompe.jpg",
    label: "Izin Kompe",
  },
  {
    id: "manangry",
    stickerSrc: "/image/sticker/manangry.webp",
    label: "Man Angry",
  },
];

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getBannedWordList(): string[] {
  if (!Array.isArray(bannedKeywords)) return [];
  return bannedKeywords
    .filter((word): word is string => typeof word === "string" && word.trim().length > 0)
    .map((word) => word.trim().toLowerCase());
}

function findBannedWord(text: string): string | null {
  const words = getBannedWordList();
  for (const banned of words) {
    const pattern = new RegExp(`(^|[^\\p{L}\\p{N}_])${escapeRegExp(banned)}([^\\p{L}\\p{N}_]|$)`, "iu");
    if (pattern.test(text)) {
      return banned;
    }
  }
  return null;
}

function sanitizeBannedWords(text: string): string {
  const words = getBannedWordList();
  let result = text;
  for (const banned of words) {
    const pattern = new RegExp(`(^|[^\\p{L}\\p{N}_])(${escapeRegExp(banned)})(?=[^\\p{L}\\p{N}_]|$)`, "giu");
    result = result.replace(pattern, (_, prefix: string, matched: string) => {
      return `${prefix}${"*".repeat(matched.length)}`;
    });
  }
  return result;
}

function getOrCreateCommentVisitorId(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing && existing.trim()) return existing.trim();

    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `visitor_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

    window.localStorage.setItem(VISITOR_STORAGE_KEY, generated);
    return generated;
  } catch {
    return "";
  }
}

function isCommentOwner(comment: ProjectComment, visitorId: string): boolean {
  return Boolean(visitorId && comment.visitor_id === visitorId);
}

function canEditComment(comment: ProjectComment, visitorId: string, nowMs: number): boolean {
  if (!isCommentOwner(comment, visitorId)) return false;
  const createdMs = new Date(comment.created_at).getTime();
  if (Number.isNaN(createdMs)) return false;
  return nowMs - createdMs <= EDIT_WINDOW_MS;
}

function formatRemainingEditTime(createdAt: string, nowMs: number): string {
  const createdMs = new Date(createdAt).getTime();
  if (Number.isNaN(createdMs)) return "";
  const remainingMs = Math.max(0, EDIT_WINDOW_MS - (nowMs - createdMs));
  const totalSec = Math.ceil(remainingMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function formatCommentDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function buildShareUrl(projectId: string) {
  if (typeof window === "undefined") return "";
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set("id", projectId);
  return url.toString();
}

async function copyTextFallback(text: string): Promise<boolean> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Lanjut ke fallback textarea
    }
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

function getVisitorId() {
  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith("visitor_id="));

  if (cookie) {
    return cookie.split("=")[1];
  }

  const id = crypto.randomUUID();

  document.cookie = [
    `visitor_id=${id}`,
    "Path=/",
    "Max-Age=31536000",
    "SameSite=Lax",
    ...(location.protocol === "https:" ? ["Secure"] : []),
  ].join("; ");

  return id;
}

function ReactionVisual({ item }: { item: ReactionOption }) {
  if (item.stickerSrc) {
    return (
      <img
        src={item.stickerSrc}
        alt={item.label}
        className="reaction-sticker"
        loading="lazy"
        decoding="async"
      />
    );
  }

  return <span className="reaction-icon">{item.icon || "✨"}</span>;
}

export default function Reaction({
  projectId,
  title,
  canAddComment = false,
  commentVisitorId = "",
}: ReactionProps) {
  const [visitorId, setVisitorId] = useState("");
  const [activeCommentVisitor, setActiveCommentVisitor] = useState("");
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [selected, setSelected] = useState<ReactionType>("");
  const [loading, setLoading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // State komentar
  const [comments, setComments] = useState<ProjectComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(true);
  const [commentOpen, setCommentOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [authorName, setAuthorName] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editMessage, setEditMessage] = useState("");
  const [savingEditId, setSavingEditId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setActiveCommentVisitor(commentVisitorId || getOrCreateCommentVisitorId());
  }, [commentVisitorId]);

  async function loadData(id: string) {
    const { data, error } = await supabase
      .from("interactions")
      .select("id, visitor_id, reaction, share")
      .eq("project_id", projectId);

    if (error || !data) {
      console.error("Load reaction error:", error?.message || error);
      return;
    }

    const rows = data as Interaction[];
    const result: Record<string, number> = {};

    reactions.forEach((item) => {
      result[item.id] = rows.filter((row) => row.reaction === item.id).length;
    });

    result.share = rows.filter((row) => row.share === true).length;

    const mine = rows.find((row) => row.visitor_id === id && row.reaction);
    const validSelected = reactions.some((r) => r.id === mine?.reaction)
      ? (mine?.reaction as ReactionType)
      : "";

    setCounts(result);
    setSelected(validSelected);
  }

  const fetchComments = useCallback(async () => {
    setLoadingComments(true);
    setErrorText(null);
    try {
      const { data, error } = await supabase
        .from("project_comments")
        .select("id, project_id, visitor_id, author_name, message, created_at, updated_at, edited")
        .eq("project_id", projectId)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Supabase comments error:", error.message, error.code, error.details);
        throw new Error(error.message || "Gagal memuat komentar");
      }

      const list = Array.isArray(data) ? (data as ProjectComment[]) : [];
      setComments(
        list.map((item) => ({
          ...item,
          author_name: sanitizeBannedWords(item.author_name || "Anonim"),
          message: sanitizeBannedWords(item.message || ""),
        }))
      );
    } catch (err) {
      console.error("Load comments error:", err);
      setErrorText("Gagal memuat komentar.");
    } finally {
      setLoadingComments(false);
    }
  }, [projectId]);

  useEffect(() => {
    const id = getVisitorId();
    setVisitorId(id);
    loadData(id);
  }, [projectId]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  useEffect(() => {
    if (!pickerOpen) return;

    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setPickerOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPickerOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [pickerOpen]);

  useEffect(() => {
    if (!commentOpen) return;
    setNowMs(Date.now());
    const timer = setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      setEditingId((prevEditId) => {
        if (!prevEditId) return null;
        const target = comments.find((c) => c.id === prevEditId);
        if (!target || !canEditComment(target, activeCommentVisitor, current)) {
          setEditMessage("");
          return null;
        }
        return prevEditId;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [commentOpen, comments, activeCommentVisitor]);

  useEffect(() => {
    if (!commentOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCommentOpen(false);
        setEditingId(null);
        setEditMessage("");
        setErrorText(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [commentOpen]);

  async function handleReaction(reaction: ReactionType) {
    if (!visitorId || loading) return;

    setLoading(true);
    setPickerOpen(false);

    try {
      const { data: existingRows, error: findError } = await supabase
        .from("interactions")
        .select("id")
        .eq("project_id", projectId)
        .eq("visitor_id", visitorId)
        .not("reaction", "is", null);

      if (findError) {
        throw new Error(findError.message || "Gagal mencari data reaksi");
      }

      const existing = existingRows?.[0];

      if (selected === reaction) {
        if (existing) {
          const { error: deleteError } = await supabase
            .from("interactions")
            .delete()
            .eq("id", existing.id);

          if (deleteError) {
            throw new Error(deleteError.message || "Gagal menghapus reaksi");
          }
        }
      } else {
        const result = existing
          ? await supabase
              .from("interactions")
              .update({ reaction })
              .eq("id", existing.id)
          : await supabase.from("interactions").insert({
              project_id: projectId,
              visitor_id: visitorId,
              reaction,
              share: null,
            });

        if (result.error) {
          throw new Error(result.error.message || "Gagal menyimpan reaksi");
        }
      }

      await loadData(visitorId);
    } catch (error) {
      console.error(
        "Reaction toggle error:",
        error instanceof Error ? error.message : String(error)
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleShare() {
    if (loading) return;

    setLoading(true);

    try {
      const shareUrl = buildShareUrl(projectId);
      let completed = false;

      if (typeof navigator.share === "function") {
        await navigator.share({
          title,
          url: shareUrl,
        });
        completed = true;
      } else {
        completed = await copyTextFallback(shareUrl);
      }

      if (!completed) return;

      const { error } = await supabase.from("interactions").insert({
        project_id: projectId,
        visitor_id: null,
        reaction: null,
        share: true,
      });

      if (error) {
        throw new Error(error.message || "Gagal menyimpan share");
      }

      await loadData(visitorId);
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") {
        console.error("Share error:", error.message);
      }
    } finally {
      setLoading(false);
    }
  }

  const handleOpenComment = () => {
    setNowMs(Date.now());
    setErrorText(null);
    setCommentOpen(true);
  };

  const handleCloseComment = () => {
    setCommentOpen(false);
    setEditingId(null);
    setEditMessage("");
    setErrorText(null);
  };

  const handleCreateComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAddComment || submitting) return;

    const cleanMessage = message.trim();
    const cleanName = authorName.trim() || "Anonim";
    const activeVisitor = activeCommentVisitor || getOrCreateCommentVisitorId();

    if (!cleanMessage) {
      setErrorText("Komentar tidak boleh kosong.");
      return;
    }

    const foundBanned = findBannedWord(`${cleanName} ${cleanMessage}`);
    if (foundBanned) {
      setErrorText(`Kata "${foundBanned}" tidak diperbolehkan.`);
      return;
    }

    if (!activeVisitor) {
      setErrorText("Visitor ID tidak tersedia.");
      return;
    }

    setSubmitting(true);
    setErrorText(null);

    try {
      const { data, error } = await supabase
        .from("project_comments")
        .insert({
          project_id: projectId,
          visitor_id: activeVisitor,
          author_name: cleanName,
          message: cleanMessage,
          edited: false,
        })
        .select("id, project_id, visitor_id, author_name, message, created_at, updated_at, edited")
        .single();

      if (error) {
        console.error("Supabase insert error:", error.message, error.code, error.details);
        throw new Error(error.message || "Gagal mengirim komentar");
      }

      if (data) {
        const row = data as ProjectComment;
        setComments((prev) => [
          {
            ...row,
            author_name: sanitizeBannedWords(row.author_name || "Anonim"),
            message: sanitizeBannedWords(row.message || ""),
          },
          ...prev,
        ]);
      } else {
        await fetchComments();
      }

      setMessage("");
      setNowMs(Date.now());
    } catch (err) {
      console.error("Insert comment error:", err);
      setErrorText("Gagal mengirim komentar.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEdit = (item: ProjectComment) => {
    const currentNow = Date.now();
    setNowMs(currentNow);
    if (!canEditComment(item, activeCommentVisitor, currentNow)) {
      setErrorText("Waktu edit komentar sudah habis (maksimal 5 menit).");
      return;
    }
    setErrorText(null);
    setEditingId(item.id);
    setEditMessage(item.message);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditMessage("");
  };

  const handleSaveEdit = async (item: ProjectComment) => {
    if (savingEditId) return;
    const currentNow = Date.now();
    setNowMs(currentNow);

    if (!canEditComment(item, activeCommentVisitor, currentNow)) {
      setErrorText("Waktu edit komentar sudah habis (maksimal 5 menit).");
      setEditingId(null);
      setEditMessage("");
      return;
    }

    const nextText = editMessage.trim();
    if (!nextText) {
      setErrorText("Isi komentar tidak boleh kosong.");
      return;
    }

    const foundBanned = findBannedWord(nextText);
    if (foundBanned) {
      setErrorText(`Kata "${foundBanned}" tidak diperbolehkan.`);
      return;
    }

    setSavingEditId(item.id);
    setErrorText(null);

    try {
      const editedIso = new Date().toISOString();
      const { data, error } = await supabase
        .from("project_comments")
        .update({
          message: nextText,
          updated_at: editedIso,
          edited: true,
        })
        .eq("id", item.id)
        .eq("visitor_id", activeCommentVisitor)
        .select("id, project_id, visitor_id, author_name, message, created_at, updated_at, edited");

      if (error) {
        console.error("Supabase update error:", error.message, error.code, error.details);
        throw new Error(error.message || "Gagal menyimpan perubahan");
      }

      const updatedRows = Array.isArray(data) ? (data as ProjectComment[]) : [];
      if (updatedRows.length === 0) {
        setErrorText("Komentar tidak dapat diperbarui.");
        setEditingId(null);
        setEditMessage("");
        return;
      }

      const updatedRow = updatedRows[0];
      setComments((prev) =>
        prev.map((row) =>
          row.id === item.id
            ? {
                ...updatedRow,
                author_name: sanitizeBannedWords(updatedRow.author_name || "Anonim"),
                message: sanitizeBannedWords(updatedRow.message || nextText),
              }
            : row
        )
      );
      setEditingId(null);
      setEditMessage("");
    } catch (err) {
      console.error("Update comment error:", err);
      setErrorText("Gagal menyimpan perubahan komentar.");
    } finally {
      setSavingEditId(null);
    }
  };

  const handleDeleteComment = async (item: ProjectComment) => {
    if (deletingId || !isCommentOwner(item, activeCommentVisitor)) return;

    setDeletingId(item.id);
    setErrorText(null);

    try {
      const { error } = await supabase
        .from("project_comments")
        .delete()
        .eq("id", item.id)
        .eq("visitor_id", activeCommentVisitor);

      if (error) {
        console.error("Supabase delete error:", error.message, error.code, error.details);
        throw new Error(error.message || "Gagal menghapus komentar");
      }

      setComments((prev) => prev.filter((row) => row.id !== item.id));
      if (editingId === item.id) {
        setEditingId(null);
        setEditMessage("");
      }
    } catch (err) {
      console.error("Delete comment error:", err);
      setErrorText("Gagal menghapus komentar.");
    } finally {
      setDeletingId(null);
    }
  };

  const activeReactions = reactions.filter((item) => (counts[item.id] || 0) > 0);
  const shouldShowCommentButton = canAddComment || comments.length > 0;

  const commentOverlay =
    mounted && commentOpen
      ? createPortal(
          <div
            className="comment-fullscreen"
            role="dialog"
            aria-modal="true"
            aria-label={`Komentar ${title}`}
            onClick={handleCloseComment}
          >
            <div
              className="comment-sheet-box"
              onClick={(e) => e.stopPropagation()}
            >
              <header className="comment-top-bar">
                <button
                  type="button"
                  onClick={handleCloseComment}
                  aria-label="Kembali"
                  className="comment-back-btn"
                >
                  ←
                </button>

                <div className="comment-top-titles">
                  <div className="comment-top-title">
                    {comments.length > 0 ? `Komentar ${comments.length}` : "Komentar"}
                  </div>
                  <div className="comment-top-subtitle">{title}</div>
                </div>

                <button
                  type="button"
                  onClick={handleCloseComment}
                  aria-label="Tutup"
                  className="comment-close-icon-btn"
                >
                  ×
                </button>
              </header>

              <div className="comment-scroll-body">
                <div className="comment-inner-column">
                  {errorText && (
                    <div className="comment-error-banner">{errorText}</div>
                  )}

                  {loadingComments ? (
                    <div className="comment-center-msg">Memuat komentar...</div>
                  ) : comments.length === 0 ? (
                    <div className="comment-center-msg">Belum ada komentar.</div>
                  ) : (
                    comments.map((item) => {
                      const owned = isCommentOwner(item, activeCommentVisitor);
                      const editable = canEditComment(item, activeCommentVisitor, nowMs);
                      const isEditing = editingId === item.id && editable;

                      return (
                        <div key={item.id} className="comment-feed-item">
                          <div className="comment-feed-avatar">
                            {(item.author_name || "A").trim().charAt(0).toUpperCase()}
                          </div>

                          <div className="comment-feed-content">
                            <div className="comment-feed-header">
                              <div className="comment-feed-author-group">
                                <span className="comment-feed-author">
                                  {item.author_name || "Anonim"}
                                </span>
                                {item.edited && (
                                  <span className="comment-feed-edited">
                                    telah di edit
                                  </span>
                                )}
                              </div>
                              <span className="comment-feed-date">
                                {formatCommentDate(item.created_at)}
                              </span>
                            </div>

                            {isEditing ? (
                              <div className="comment-inline-edit-card">
                                <div className="comment-inline-edit-top">
                                  <span>Editing comment</span>
                                  <button
                                    type="button"
                                    onClick={handleCancelEdit}
                                    aria-label="Batal edit"
                                    className="comment-inline-cancel-x"
                                  >
                                    ×
                                  </button>
                                </div>
                                <div className="comment-inline-edit-row">
                                  <input
                                    type="text"
                                    maxLength={500}
                                    value={editMessage}
                                    onChange={(e) => setEditMessage(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        handleSaveEdit(item);
                                      }
                                    }}
                                    className="comment-inline-edit-input"
                                  />
                                  <button
                                    type="button"
                                    disabled={savingEditId === item.id || !editMessage.trim()}
                                    onClick={() => handleSaveEdit(item)}
                                    aria-label="Simpan edit"
                                    className="comment-inline-confirm-btn"
                                  >
                                    {savingEditId === item.id ? "…" : "✓"}
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <p className="comment-feed-message">{item.message}</p>

                                {(editable || owned) && (
                                  <div className="comment-feed-actions">
                                    {editable && (
                                      <button
                                        type="button"
                                        onClick={() => handleStartEdit(item)}
                                        className="comment-feed-edit-btn"
                                      >
                                        Edit ({formatRemainingEditTime(item.created_at, nowMs)})
                                      </button>
                                    )}
                                    {owned && (
                                      <button
                                        type="button"
                                        disabled={deletingId === item.id}
                                        onClick={() => handleDeleteComment(item)}
                                        className="comment-feed-delete-btn"
                                      >
                                        {deletingId === item.id ? "Menghapus..." : "Hapus"}
                                      </button>
                                    )}
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {canAddComment && (
                <form onSubmit={handleCreateComment} className="comment-bottom-bar">
                  <div className="comment-bottom-inner">
                    <input
                      type="text"
                      placeholder="Nama (opsional)"
                      maxLength={40}
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      aria-label="Nama"
                      className="comment-bottom-name"
                    />
                    <div className="comment-bottom-input-row">
                      <input
                        type="text"
                        placeholder="Add a comment..."
                        maxLength={500}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        aria-label="Tulis komentar"
                        className="comment-bottom-field"
                      />
                      <button
                        type="submit"
                        disabled={submitting || !message.trim()}
                        className="comment-bottom-send"
                      >
                        {submitting ? "..." : <PiPaperPlaneRight size='1.4rem' />}
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="reaction" ref={containerRef}>
      <div className="reaction-left">
        {activeReactions.length > 0 && (
          <div className="reaction-list">
            {activeReactions.map((item) => {
              const isMine = selected === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  className={`reaction-pill ${isMine ? "active" : ""}`}
                  onClick={() => handleReaction(item.id)}
                  disabled={loading}
                  title={
                    isMine
                      ? `Batalkan ${item.label}`
                      : `Beri reaksi ${item.label}`
                  }
                  aria-pressed={isMine}
                >
                  <ReactionVisual item={item} />
                  <span className="reaction-count">{counts[item.id]}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="reaction-picker-wrap">
          <button
            type="button"
            className={`reaction-add-btn ${pickerOpen ? "open" : ""}`}
            onClick={() => setPickerOpen((prev) => !prev)}
            disabled={loading}
            aria-label="Tambah atau ubah reaksi"
            aria-expanded={pickerOpen}
          >
            <PiSmileySticker size="1.4rem" />
          </button>

          {pickerOpen && (
            <div className="reaction-popover" role="menu">
              {reactions.map((item) => {
                const isMine = selected === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    className={`reaction-option ${isMine ? "active" : ""}`}
                    onClick={() => handleReaction(item.id)}
                    disabled={loading}
                    aria-pressed={isMine}
                  >
                    <ReactionVisual item={item} />
                    <span className="reaction-option-label">
                      {isMine ? "Batal" : item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="reaction-right">
        {shouldShowCommentButton && (
          <button
            type="button"
            className="reaction-comment-btn"
            onClick={handleOpenComment}
            aria-label={
              comments.length > 0 ? `Komentar (${comments.length})` : "Komentar"
            }
          >
            <IoChatbubbleOutline size="1.4rem" />
            {!loadingComments && comments.length > 0 && (
              <span className="reaction-comment-count">{comments.length}</span>
            )}
          </button>
        )}

        <button
          type="button"
          className="reaction-share-btn"
          onClick={handleShare}
          disabled={loading}
          aria-label="Bagikan"
        >
          <IoShareSocialOutline size="1.4rem" />
          {(counts.share || 0) > 0 && (
            <span className="reaction-share-count">{counts.share}</span>
          )}
        </button>
      </div>

      {commentOverlay}
    </div>
  );
}
