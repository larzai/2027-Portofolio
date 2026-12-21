"use client"

import { useEffect, useRef, useState } from "react"
import { supabase } from "@/lib/supabase"

import "./styles/Reaction.css"

type ReactionType = string

interface ReactionProps {
  projectId: string
  title: string
}

interface Interaction {
  id?: string | number
  visitor_id: string | null
  reaction: string | null
  share: boolean | null
}

interface ReactionOption {
  id: string
  icon?: string
  stickerSrc?: string
  label: string
}

const reactions: ReactionOption[] = [
  { id: "like", icon: "❤️", label: "Like" },
  { id: "fire", icon: "🔥", label: "Fire" },
  { id: "clap", icon: "👏", label: "Clap" },
  {
    id: "akuterdiam",
    stickerSrc: "/image/sticker/akuterdiam.webp",
    label: "Aku Terdiam"
  },
  {
    id: "gokil",
    stickerSrc: "/image/sticker/gokil.jpg",
    label: "Gokil"
  },
  {
    id: "izinkompe",
    stickerSrc: "/image/sticker/izinkompe.jpg",
    label: "Izin Kompe"
  },
  {
    id: "manangry",
    stickerSrc: "/image/sticker/manangry.webp",
    label: "Man Angry"
  }
]

function buildShareUrl(projectId: string) {
  if (typeof window === "undefined") return ""
  const url = new URL(window.location.href)
  url.search = ""
  url.searchParams.set("id", projectId)
  return url.toString()
}

async function copyTextFallback(text: string): Promise<boolean> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Lanjut ke fallback textarea
    }
  }

  try {
    const textarea = document.createElement("textarea")
    textarea.value = text
    textarea.setAttribute("readonly", "")
    textarea.style.position = "fixed"
    textarea.style.opacity = "0"
    document.body.appendChild(textarea)
    textarea.select()
    const copied = document.execCommand("copy")
    document.body.removeChild(textarea)
    return copied
  } catch {
    return false
  }
}

function getVisitorId() {
  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith("visitor_id="))

  if (cookie) {
    return cookie.split("=")[1]
  }

  const id = crypto.randomUUID()

  document.cookie = [
    `visitor_id=${id}`,
    "Path=/",
    "Max-Age=31536000",
    "SameSite=Lax",
    ...(location.protocol === "https:" ? ["Secure"] : [])
  ].join("; ")

  return id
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
    )
  }

  return <span className="reaction-icon">{item.icon || "✨"}</span>
}

export default function Reaction({
  projectId,
  title
}: ReactionProps) {
  const [visitorId, setVisitorId] = useState("")
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [selected, setSelected] = useState<ReactionType>("")
  const [loading, setLoading] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  async function loadData(id: string) {
    const { data, error } = await supabase
      .from("interactions")
      .select("id, visitor_id, reaction, share")
      .eq("project_id", projectId)

    if (error || !data) {
      console.error("Load reaction error:", error?.message || error)
      return
    }

    const rows = data as Interaction[]
    const result: Record<string, number> = {}

    reactions.forEach((item) => {
      result[item.id] = rows.filter(
        (row) => row.reaction === item.id
      ).length
    })

    result.share = rows.filter(
      (row) => row.share === true
    ).length

    const mine = rows.find(
      (row) => row.visitor_id === id && row.reaction
    )

    const validSelected = reactions.some((r) => r.id === mine?.reaction)
      ? (mine?.reaction as ReactionType)
      : ""

    setCounts(result)
    setSelected(validSelected)
  }

  useEffect(() => {
    const id = getVisitorId()

    setVisitorId(id)
    loadData(id)
  }, [projectId])

  useEffect(() => {
    if (!pickerOpen) return

    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setPickerOpen(false)
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPickerOpen(false)
      }
    }

    document.addEventListener("mousedown", handleOutsideClick)
    document.addEventListener("keydown", handleEscape)

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick)
      document.removeEventListener("keydown", handleEscape)
    }
  }, [pickerOpen])

  async function handleReaction(reaction: ReactionType) {
    if (!visitorId || loading) return

    setLoading(true)
    setPickerOpen(false)

    try {
      const { data: existingRows, error: findError } = await supabase
        .from("interactions")
        .select("id")
        .eq("project_id", projectId)
        .eq("visitor_id", visitorId)
        .not("reaction", "is", null)

      if (findError) {
        throw new Error(findError.message || "Gagal mencari data reaksi")
      }

      const existing = existingRows?.[0]

      if (selected === reaction) {
        if (existing) {
          const { error: deleteError } = await supabase
            .from("interactions")
            .delete()
            .eq("id", existing.id)

          if (deleteError) {
            throw new Error(
              deleteError.message || "Gagal menghapus reaksi"
            )
          }
        }
      } else {
        const result = existing
          ? await supabase
              .from("interactions")
              .update({ reaction })
              .eq("id", existing.id)
          : await supabase
              .from("interactions")
              .insert({
                project_id: projectId,
                visitor_id: visitorId,
                reaction,
                share: null
              })

        if (result.error) {
          throw new Error(result.error.message || "Gagal menyimpan reaksi")
        }
      }

      await loadData(visitorId)
    } catch (error) {
      console.error(
        "Reaction toggle error:",
        error instanceof Error ? error.message : String(error)
      )
    } finally {
      setLoading(false)
    }
  }

  async function handleShare() {
    if (loading) return

    setLoading(true)

    try {
      const shareUrl = buildShareUrl(projectId)
      let completed = false

      if (typeof navigator.share === "function") {
        await navigator.share({
          title,
          url: shareUrl
        })
        completed = true
      } else {
        completed = await copyTextFallback(shareUrl)
      }

      if (!completed) return

      const { error } = await supabase
        .from("interactions")
        .insert({
          project_id: projectId,
          visitor_id: null,
          reaction: null,
          share: true
        })

      if (error) {
        throw new Error(error.message || "Gagal menyimpan share")
      }

      await loadData(visitorId)
    } catch (error) {
      if (
        error instanceof Error &&
        error.name !== "AbortError"
      ) {
        console.error("Share error:", error.message)
      }
    } finally {
      setLoading(false)
    }
  }

  const activeReactions = reactions.filter(
    (item) => (counts[item.id] || 0) > 0
  )

  return (
    <div className="reaction" ref={containerRef}>
      <div className="reaction-left">
        {activeReactions.length > 0 && (
          <div className="reaction-list">
            {activeReactions.map((item) => {
              const isMine = selected === item.id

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
              )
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
            +
          </button>

          {pickerOpen && (
            <div className="reaction-popover" role="menu">
              {reactions.map((item) => {
                const isMine = selected === item.id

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
                )
              })}
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        className="reaction-share-btn"
        onClick={handleShare}
        disabled={loading}
      >
        <span>Share</span>
        {(counts.share || 0) > 0 && (
          <span className="reaction-share-count">{counts.share}</span>
        )}
      </button>
    </div>
  )
}
