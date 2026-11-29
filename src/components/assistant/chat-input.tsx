"use client";

import {
  forwardRef,
  useCallback,
  useLayoutEffect,
  useRef,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { ArrowUp, Square } from "lucide-react";

import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Composer (spec 7.44)
//
// Auto-growing textarea (1 to 4 lines, then it scrolls), a 36px action button
// (Send with text, Stop while answering) and a footer with the disclaimer and
// a character counter from 1.800 characters. Max 2.000.
// ---------------------------------------------------------------------------

const MAX_LENGTH = 2000;
const COUNTER_THRESHOLD = 1800;
// 4 lines of 24px plus the textarea's 6px vertical padding on both sides.
const MAX_HEIGHT_PX = 108;

const countFormat = new Intl.NumberFormat("de-DE");

export interface ChatInputProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly onSend: () => void;
  /** Stops the running answer; keeps what has arrived. */
  readonly onStop: () => void;
  /** True while an answer is on its way: textarea disabled, Stop shown. */
  readonly busy: boolean;
}

export const ChatInput = forwardRef<HTMLTextAreaElement, ChatInputProps>(
  function ChatInput({ value, onChange, onSend, onStop, busy }, forwardedRef) {
    const localRef = useRef<HTMLTextAreaElement | null>(null);

    const setRefs = useCallback(
      (node: HTMLTextAreaElement | null): void => {
        localRef.current = node;
        if (typeof forwardedRef === "function") {
          forwardedRef(node);
        } else if (forwardedRef) {
          forwardedRef.current = node;
        }
      },
      [forwardedRef]
    );

    // Auto-grow: one line minimum, capped at four lines.
    useLayoutEffect(() => {
      const el = localRef.current;
      if (!el) return;
      el.style.height = "auto";
      el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT_PX)}px`;
    }, [value]);

    const handleChange = (event: ChangeEvent<HTMLTextAreaElement>): void => {
      const next = event.target.value;
      onChange(next.length > MAX_LENGTH ? next.slice(0, MAX_LENGTH) : next);
    };

    const isEmpty = value.trim() === "";

    const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        if (!isEmpty && !busy) onSend();
      }
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
      event.preventDefault();
      if (!isEmpty && !busy) onSend();
    };

    const showCounter = value.length >= COUNTER_THRESHOLD;

    return (
      <form className="bk-composer" onSubmit={handleSubmit}>
        <div className="bk-composer-box">
          <textarea
            ref={setRefs}
            className="bk-composer-input"
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={busy ? "Answering…" : "Ask about your finances"}
            rows={1}
            maxLength={MAX_LENGTH}
            disabled={busy}
            aria-label="Message"
            aria-describedby="composer-hint"
          />
          {busy ? (
            <button
              type="button"
              className="bk-composer-btn bk-composer-btn--stop"
              aria-label="Stop answering"
              onClick={onStop}
            >
              <Square
                aria-hidden="true"
                fill="currentColor"
                strokeWidth={0}
                className="size-3.5"
              />
            </button>
          ) : (
            <button
              type="submit"
              className="bk-composer-btn"
              aria-label="Send"
              disabled={isEmpty}
            >
              <ArrowUp aria-hidden="true" className="size-4.5" />
            </button>
          )}
        </div>
        <span className="bk-sr-only" id="composer-hint">
          Press Enter to send, Shift and Enter for a new line.
        </span>
        <div className="bk-composer-foot">
          <span>AI answers can be wrong. Check important figures.</span>
          {showCounter ? (
            <span
              className={cn(
                "bk-composer-count",
                value.length >= MAX_LENGTH && "bk-composer-count--max"
              )}
            >
              {countFormat.format(value.length)} /{" "}
              {countFormat.format(MAX_LENGTH)}
            </span>
          ) : null}
        </div>
      </form>
    );
  }
);
