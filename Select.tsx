import { useState, useRef, useLayoutEffect, useId } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Check, Orbit } from "lucide-react";

type Props = { items: string[]; v: number; set: (i: number) => void };
export default function Select({ items, v, set }: Props) {
  const id = useId(),
    ref = useRef<HTMLButtonElement>(null),
    list = useRef<HTMLDivElement>(null);
  const [open, toggle] = useState(false),
    [cursor, move] = useState(v);
  const query = useRef({ term: "", at: 0 });
  const universe = items[0] === "All universes";
  function expand() {
    move(v);
    toggle(true);
  }
  function choose(i: number) {
    set(i);
    toggle(false);
    ref.current?.focus();
  }
  useLayoutEffect(() => {
    if (!open) return;
    const panel = list.current!,
      anchor = ref.current!;
    function place() {
      const rect = anchor.getBoundingClientRect();
      const width = Math.min(
        innerWidth - 24,
        Math.max(rect.width, items.some((x) => x.length > 21) ? 260 : 202),
      );
      const bottom = innerHeight - rect.bottom - 18,
        above = rect.top - 18;
      const flip =
        bottom < Math.min(320, items.length * 40 + 14) && above > bottom;
      Object.assign(panel.style, {
        width: width + "px",
        maxHeight: Math.min(336, Math.max(60, flip ? above : bottom)) + "px",
        left: Math.max(12, Math.min(rect.left, innerWidth - 12 - width)) + "px",
        top: flip ? "auto" : rect.bottom + 7 + "px",
        bottom: flip ? innerHeight - rect.top + 7 + "px" : "auto",
      });
    }
    function outside(e: Event) {
      if (
        !panel.contains(e.target as Node) &&
        !anchor.contains(e.target as Node)
      )
        toggle(false);
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside, true);
    };
  }, [open]);
  useLayoutEffect(() => {
    if (open)
      list.current?.children[cursor]?.scrollIntoView({ block: "nearest" });
  }, [cursor, open]);
  return (
    <>
      <button
        type="button"
        className="picker"
        ref={ref}
        role="combobox"
        aria-label={items[v]}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-activedescendant={open ? id + "-" + cursor : undefined}
        onClick={() => (open ? toggle(false) : expand())}
        onKeyDown={(e) => {
          const k = e.key;
          if (k === "Tab") {
            toggle(false);
            return;
          }
          if (k === "Escape") {
            if (open) {
              e.stopPropagation();
              toggle(false);
            }
            return;
          }
          if (k === "Enter" || k === " ") {
            e.preventDefault();
            open ? choose(cursor) : expand();
            return;
          }
          if (["ArrowUp", "ArrowDown", "Home", "End"].includes(k)) {
            e.preventDefault();
            toggle(true);
            move(
              k === "Home"
                ? 0
                : k === "End"
                  ? items.length - 1
                  : !open
                    ? v
                    : (cursor + (k === "ArrowUp" ? -1 : 1) + items.length) %
                      items.length,
            );
            return;
          }
          if (k.length === 1 && !e.ctrlKey && !e.metaKey) {
            const now = Date.now(),
              term =
                (now - query.current.at < 650 ? query.current.term : "") +
                k.toLowerCase();
            query.current = { term, at: now };
            const found = items.findIndex((x) =>
              x.toLowerCase().startsWith(term),
            );
            if (found >= 0) {
              toggle(true);
              move(found);
            }
          }
        }}
      >
        {universe && <Orbit />}
        <span>{items[v]}</span>
        <ChevronDown />
      </button>
      {open &&
        createPortal(
          <div
            id={id}
            ref={list}
            role="listbox"
            aria-label={items[0]}
            className="options"
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.preventDefault()}
          >
            {items.map((x, i) => (
              <div
                key={i}
                id={id + "-" + i}
                role="option"
                aria-selected={i === v}
                data-hover={cursor === i}
                onPointerMove={() => move(i)}
                onClick={() => choose(i)}
              >
                {universe && i > 0 && (
                  <small>{String(i).padStart(2, "0")}</small>
                )}
                {x}
                {v === i && <Check />}
              </div>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
