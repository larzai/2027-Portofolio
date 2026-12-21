"use client"

import { useState, useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react"
import "./styles/Navigation.css"

import { useLang } from "@/contexts/Language"
import { useTransition } from "@/components/Transition"

interface FloatingPos {
  x: number
  y: number
}

interface NavItem {
  label: string
  path: string
}

const BUTTON_SIZE = 46
const MARGIN = 12
const DRAG_THRESHOLD = 6

function RollText({ text }: { text: string }) {
  const chars = Array.from(text)

  return (
    <span className="rollText" aria-label={text}>
      {chars.map((char, idx) => {
        const displayChar = char === " " ? "\u00A0" : char
        const delay = `${idx * 42}ms`

        return (
          <span
            key={`${idx}-${char}`}
            className="rollChar"
            aria-hidden="true"
          >
            <span
              className="rollSlot"
              style={{ transitionDelay: delay }}
            >
              <span className="rollGlyph rollGlyph--top">{displayChar}</span>
              <span className="rollGlyph rollGlyph--bottom">{displayChar}</span>
            </span>
          </span>
        )
      })}
    </span>
  )
}

export default function Navigation() {
  const { go } = useTransition()
  const { t } = useLang()

  const [showNav, setShowNav] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [pos, setPos] = useState<FloatingPos | null>(null)

  const dragStateRef = useRef<{
    active: boolean
    moved: boolean
    startX: number
    startY: number
    originX: number
    originY: number
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  })

  const clampPosition = (x: number, y: number): FloatingPos => {
    if (typeof window === "undefined") return { x, y }
    const maxX = Math.max(MARGIN, window.innerWidth - BUTTON_SIZE - MARGIN)
    const maxY = Math.max(MARGIN, window.innerHeight - BUTTON_SIZE - MARGIN)
    return {
      x: Math.min(Math.max(x, MARGIN), maxX),
      y: Math.min(Math.max(y, MARGIN), maxY),
    }
  }

  useEffect(() => {
    const initPos = () => {
      setPos((prev) => {
        if (prev) return clampPosition(prev.x, prev.y)
        return clampPosition(
          window.innerWidth - BUTTON_SIZE - 16,
          16
        )
      })
    }

    initPos()
    window.addEventListener("resize", initPos, { passive: true })
    return () => window.removeEventListener("resize", initPos)
  }, [])

  const handleNavigate = (path: string) => {
    setMenuOpen(false)
    go(path)
  }

  const navItems: NavItem[] = [
    { label: t.navigation.home, path: "/" },
    { label: t.navigation.about, path: "/about" },
    { label: t.navigation.works, path: "/works" },
    { label: t.navigation.contact, path: "/contact" },
  ]

  const navButtons = (
    <>
      {navItems.map((item) => (
        <button
          key={item.path}
          type="button"
          onClick={() => handleNavigate(item.path)}
        >
          {item.label}
        </button>
      ))}
    </>
  )

  const navDexButtons = (
    <>
      {navItems.map((item) => (
        <button
          key={item.path}
          type="button"
          className="navDexItemBtn"
          onClick={() => handleNavigate(item.path)}
        >
          <RollText text={item.label} />
        </button>
      ))}
    </>
  )

  const mobileSidebarButtons = (
    <>
      {navItems.map((item) => (
        <button
          key={item.path}
          type="button"
          className="navMobileItemBtn"
          onClick={() => handleNavigate(item.path)}
        >
          <RollText text={item.label} />
        </button>
      ))}
    </>
  )

  useEffect(() => {
    const handleScroll = () => {
      setShowNav(window.scrollY >= window.innerHeight * 0.1)
    }

    handleScroll()
    window.addEventListener("scroll", handleScroll, { passive: true })

    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  useEffect(() => {
    if (!menuOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false)
      }
    }

    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", handleKeyDown)

    return () => {
      document.body.style.overflow = ""
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [menuOpen])

  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!pos) return
    e.currentTarget.setPointerCapture(e.pointerId)

    dragStateRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      originX: pos.x,
      originY: pos.y,
    }
  }

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const state = dragStateRef.current
    if (!state.active) return

    const dx = e.clientX - state.startX
    const dy = e.clientY - state.startY

    if (!state.moved && Math.hypot(dx, dy) >= DRAG_THRESHOLD) {
      state.moved = true
      setIsDragging(true)
    }

    if (state.moved) {
      setPos(clampPosition(state.originX + dx, state.originY + dy))
    }
  }

  const handlePointerUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const state = dragStateRef.current
    if (!state.active) return

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }

    const wasMoved = state.moved
    state.active = false
    state.moved = false
    setIsDragging(false)

    if (!wasMoved) {
      setMenuOpen((prev) => !prev)
    }
  }

  return (
    <nav className="nav">
      <div
        className={`navDefault ${showNav ? "scrolled" : ""}`}
        style={{
          width: showNav ? "0vw" : undefined,
          pointerEvents: showNav ? "none" : "auto",
        }}
      >
        {navButtons}
      </div>

      {/* Desktop Navigation */}
      <div className={`navDex ${showNav ? "scrolled" : ""}`}>
        <div
          className="icon"
          style={{
            width: showNav ? "40px" : undefined,
            height: showNav ? "40px" : undefined,
          }}
        >
          <img src="/image/logo.png" alt="Logo" />
        </div>
        <div
          className="container"
          style={{
            width: showNav ? "450px" : undefined,
            opacity: showNav ? 1 : 0,
            pointerEvents: showNav ? "auto" : "none",
          }}
        >
          {navDexButtons}
        </div>
      </div>

      {/* Mobile Navigation */}
      <aside className={`navMobile ${menuOpen ? "is-open" : ""}`}>
        <button
          type="button"
          className={`navMobileButton ${isDragging ? "is-dragging" : ""}`}
          style={
            pos
              ? {
                  left: `${pos.x}px`,
                  top: `${pos.y}px`,
                  transform: isDragging ? "scale(1.18)" : "scale(1)",
                }
              : undefined
          }
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          aria-expanded={menuOpen}
          aria-controls="mobile-sidebar"
          aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
        >
          {menuOpen ? "✕" : "☰"}
        </button>

        {/* Layer kotak solid di belakang yang naik dari bawah ke atas */}
        <div
          className={`navMobileLayers ${menuOpen ? "open" : ""}`}
          aria-hidden="true"
        >
          <span className="navLayerBox navLayerBox--1" />
          <span className="navLayerBox navLayerBox--2" />
          <span className="navLayerBox navLayerBox--3" />
        </div>

        {/* Panel sidebar solid paling depan */}
        <div
          id="mobile-sidebar"
          className={`navMobileSidebar ${menuOpen ? "open" : ""}`}
          role="dialog"
          aria-modal="true"
          aria-label="Navigasi mobile"
        >
          <div className="navMobileHeader">
            <div className="navMobileBrand">
              <img src="/image/logo.png" alt="Logo" />
              <span>Menu</span>
            </div>
          </div>

          <div className="navMobileLinks">
            {mobileSidebarButtons}
          </div>
        </div>
      </aside>
    </nav>
  )
}
