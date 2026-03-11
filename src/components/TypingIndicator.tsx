export function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="flex items-center gap-1 rounded-2xl bg-surface-raised px-4 py-3">
        <span className="typing-dot h-2 w-2 rounded-full bg-text-muted" />
        <span className="typing-dot h-2 w-2 rounded-full bg-text-muted" />
        <span className="typing-dot h-2 w-2 rounded-full bg-text-muted" />
      </div>
    </div>
  );
}
