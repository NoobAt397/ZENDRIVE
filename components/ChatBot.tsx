"use client";

import { useState, useRef, useEffect, FormEvent, KeyboardEvent } from "react";
import type { ChatMessage } from "@/lib/gemini";
import styles from "./ChatBot.module.css";

type UIMessage = {
  id: string;
  role: "user" | "bot";
  text: string;
  error?: boolean;
};

const SUGGESTED_QUESTIONS = [
  "What does ZENDRIVE do?",
  "How does your business model work?",
  "How do I sign up as a driver?",
  "What are your pricing plans?",
  "Tell me about your marketing strategy",
  "What stage of funding are you at?",
];

function TypingIndicator() {
  return (
    <div className={styles.typingBubble}>
      <span />
      <span />
      <span />
    </div>
  );
}

function BotIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M8 10.5C8 9.67 8.67 9 9.5 9s1.5.67 1.5 1.5S10.33 12 9.5 12 8 11.33 8 10.5ZM14.5 9c.83 0 1.5.67 1.5 1.5S15.33 12 14.5 12 13 11.33 13 10.5 13.67 9 14.5 9ZM8.5 15s.75 1.5 3.5 1.5 3.5-1.5 3.5-1.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M22 2 11 13M22 2 15 22l-4-9-9-4 20-7Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function ChatBot() {
  const [messages, setMessages] = useState<UIMessage[]>([
    {
      id: "welcome",
      role: "bot",
      text: "Hi! I'm ZenBot, your ZENDRIVE assistant. Ask me anything about our business — model, pricing, marketing, funding, or how to get started.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<ChatMessage[]>([]);

  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 140) + "px";
  }, [input]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: UIMessage = {
      id: Date.now().toString(),
      role: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, history }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now().toString(),
            role: "bot",
            text: data.error ?? "Something went wrong. Please try again.",
            error: true,
          },
        ]);
        return;
      }

      const botMsg: UIMessage = {
        id: Date.now().toString(),
        role: "bot",
        text: data.reply,
      };
      setMessages((prev) => [...prev, botMsg]);

      // Update conversation history for multi-turn context
      setHistory((prev) => [
        ...prev,
        { role: "user", parts: [{ text: trimmed }] },
        { role: "model", parts: [{ text: data.reply }] },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: "bot",
          text: "Network error — please check your connection and try again.",
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
      textareaRef.current?.focus();
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const showSuggestions = messages.length === 1; // only the welcome message

  return (
    <div className={styles.container}>
      {/* ── Header ── */}
      <header className={styles.header}>
        <div className={styles.headerIcon}>
          <BotIcon />
        </div>
        <div>
          <h1 className={styles.headerTitle}>ZenBot</h1>
          <p className={styles.headerSub}>ZENDRIVE Business Assistant</p>
        </div>
        <span className={styles.onlineBadge}>Online</span>
      </header>

      {/* ── Messages ── */}
      <main className={styles.messages}>
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`${styles.messageRow} ${msg.role === "user" ? styles.userRow : styles.botRow}`}
          >
            {msg.role === "bot" && (
              <div className={styles.avatar}>
                <BotIcon />
              </div>
            )}
            <div
              className={`${styles.bubble} ${
                msg.role === "user" ? styles.userBubble : styles.botBubble
              } ${msg.error ? styles.errorBubble : ""}`}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {loading && (
          <div className={`${styles.messageRow} ${styles.botRow}`}>
            <div className={styles.avatar}>
              <BotIcon />
            </div>
            <TypingIndicator />
          </div>
        )}

        {/* Suggested questions shown only at the start */}
        {showSuggestions && (
          <div className={styles.suggestions}>
            <p className={styles.suggestionsLabel}>Try asking:</p>
            <div className={styles.suggestionChips}>
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  className={styles.chip}
                  onClick={() => sendMessage(q)}
                  disabled={loading}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </main>

      {/* ── Input ── */}
      <form className={styles.inputArea} onSubmit={handleSubmit}>
        <textarea
          ref={textareaRef}
          className={styles.textarea}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about ZENDRIVE..."
          rows={1}
          disabled={loading}
          aria-label="Your message"
        />
        <button
          type="submit"
          className={styles.sendBtn}
          disabled={loading || !input.trim()}
          aria-label="Send message"
        >
          <SendIcon />
        </button>
      </form>
      <p className={styles.hint}>Press Enter to send · Shift+Enter for new line</p>
    </div>
  );
}
