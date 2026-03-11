import { useState, useCallback } from 'react';
import type { Message } from '../types';

function parseMarkdown(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  let remaining = text;
  let key = 0;

  while (remaining.length > 0) {
    const codeBlockMatch = remaining.match(/^```(\w*)\n([\s\S]*?)```/);
    const boldMatch = remaining.match(/^\*\*(.+?)\*\*/);
    const inlineCodeMatch = remaining.match(/^`([^`]+)`/);
    const bulletMatch = remaining.match(/^[-*] (.+?)(?=\n|$)/m);
    const numberedMatch = remaining.match(/^\d+\. (.+?)(?=\n|$)/m);
    const newlineMatch = remaining.match(/^\n/);

    if (codeBlockMatch) {
      parts.push(
        <pre
          key={key++}
          className="my-2 overflow-x-auto rounded bg-[#0f0f0f] p-3 font-mono text-sm"
        >
          <code>{codeBlockMatch[2]}</code>
        </pre>
      );
      remaining = remaining.slice(codeBlockMatch[0].length);
    } else if (boldMatch) {
      parts.push(
        <strong key={key++} className="font-semibold">
          {boldMatch[1]}
        </strong>
      );
      remaining = remaining.slice(boldMatch[0].length);
    } else if (inlineCodeMatch) {
      parts.push(
        <code
          key={key++}
          className="rounded bg-[#242424] px-1.5 py-0.5 font-mono text-sm"
        >
          {inlineCodeMatch[1]}
        </code>
      );
      remaining = remaining.slice(inlineCodeMatch[0].length);
    } else if (bulletMatch) {
      parts.push(
        <span key={key++}>
          • {bulletMatch[1]}
          <br />
        </span>
      );
      remaining = remaining.slice(bulletMatch[0].length);
    } else if (numberedMatch) {
      parts.push(
        <span key={key++}>
          {numberedMatch[0]}
          <br />
        </span>
      );
      remaining = remaining.slice(numberedMatch[0].length);
    } else if (newlineMatch) {
      parts.push(<br key={key++} />);
      remaining = remaining.slice(1);
    } else {
      const nextSpecial = remaining.search(
        /```|\*\*|`|^[-*] |^\d+\. |\n/m
      );
      const chunk =
        nextSpecial === -1
          ? remaining
          : remaining.slice(0, nextSpecial === 0 ? 1 : nextSpecial);
      if (chunk) parts.push(chunk);
      remaining = remaining.slice(chunk.length);
    }
  }

  return parts;
}

interface MessageBubbleProps {
  message: Message;
  onRetry?: () => void;
}

export function MessageBubble({ message, onRetry }: MessageBubbleProps) {
  const [showCopy, setShowCopy] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [message.content]);

  const isUser = message.role === 'user';
  const timeStr = message.timestamp.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      className={`group flex w-full ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      <div
        className={`relative max-w-[85%] rounded-2xl px-4 py-3 transition-all duration-150 ${
          message.isError
            ? 'border-2 border-red-500 bg-surface'
            : isUser
            ? 'bg-user-bubble text-white'
            : 'bg-surface-raised text-text-primary'
        }`}
      >
        <div className="break-words pr-8">
          {message.content ? (
            <div className="whitespace-pre-wrap">
              {parseMarkdown(message.content)}
            </div>
          ) : message.isError ? (
            <span className="text-red-400">Failed to get response</span>
          ) : null}
        </div>

        <div className="absolute right-2 top-2 flex items-center gap-1">
          {message.content && !message.isError && (
            <button
              onMouseEnter={() => setShowCopy(true)}
              onMouseLeave={() => setShowCopy(false)}
              onClick={handleCopy}
              className={`rounded p-1 transition-opacity ${
                showCopy || copied ? 'opacity-100' : 'opacity-0'
              } ${isUser ? 'hover:bg-white/20' : 'hover:bg-white/10'}`}
              aria-label="Copy to clipboard"
            >
              {copied ? (
                <span className="text-xs">✓</span>
              ) : (
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <rect x="9" y="9" width="13" height="13" rx="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
              )}
            </button>
          )}
          {message.isError && onRetry && (
            <button
              onClick={onRetry}
              className="rounded bg-red-500/20 px-2 py-1 text-xs text-red-400 hover:bg-red-500/30"
            >
              Retry
            </button>
          )}
        </div>

        <div
          className={`mt-1 text-xs ${
            isUser ? 'text-blue-200' : 'text-text-muted'
          }`}
        >
          {timeStr}
        </div>
      </div>
    </div>
  );
}
