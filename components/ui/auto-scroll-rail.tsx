"use client"

import { Children, type ReactNode, useEffect, useRef } from "react"

interface AutoScrollRailProps {
  children: ReactNode
  className?: string
  itemClassName?: string
  ariaLabel: string
}

export default function AutoScrollRail({
  children,
  className = "",
  itemClassName = "",
  ariaLabel
}: AutoScrollRailProps) {
  const railRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const rail = railRef.current
    if (!rail) return

    let pauseUntil = 0
    const pauseOnInteraction = () => {
      pauseUntil = Date.now() + 5000
    }
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const interval = window.setInterval(() => {
      if (
        reducedMotion.matches ||
        window.innerWidth >= 768 ||
        Date.now() < pauseUntil ||
        rail.scrollWidth <= rail.clientWidth + 1
      ) {
        return
      }

      const firstItem = rail.firstElementChild as HTMLElement | null
      if (!firstItem) return

      const gap = Number.parseFloat(window.getComputedStyle(rail).columnGap) || 0
      const step = firstItem.getBoundingClientRect().width + gap
      const atEnd = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - step / 2

      rail.scrollTo({
        left: atEnd ? 0 : rail.scrollLeft + step,
        behavior: "smooth"
      })
    }, 3800)

    rail.addEventListener("pointerdown", pauseOnInteraction, { passive: true })
    rail.addEventListener("touchstart", pauseOnInteraction, { passive: true })
    rail.addEventListener("wheel", pauseOnInteraction, { passive: true })
    rail.addEventListener("focusin", pauseOnInteraction)

    return () => {
      window.clearInterval(interval)
      rail.removeEventListener("pointerdown", pauseOnInteraction)
      rail.removeEventListener("touchstart", pauseOnInteraction)
      rail.removeEventListener("wheel", pauseOnInteraction)
      rail.removeEventListener("focusin", pauseOnInteraction)
    }
  }, [])

  return (
    <div
      ref={railRef}
      className={`auto-scroll-rail ${className}`}
      role="region"
      aria-label={ariaLabel}
      tabIndex={0}
    >
      {Children.map(children, (child, index) => (
        <div className={`auto-scroll-rail-item ${itemClassName}`} key={index}>
          {child}
        </div>
      ))}
    </div>
  )
}
