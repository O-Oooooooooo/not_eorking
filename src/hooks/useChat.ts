import { useState, useCallback } from 'react';
import type { Message } from '../types';

const API_BASE = '/api';

export function useChat(settings: {
  systemPrompt?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMessages = useCallback((msgs: Message[]) => {
    setMessages(msgs);
    setError(null);
  }, []);

  const sendMessage = useCallback(
    async (content: string) => {
      if (!content.trim() || isLoading) return;

      const userMessage: Message = {
        id: crypto.randomUUID(),
        role: 'user',
        content: content.trim(),
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, userMessage]);
      setIsLoading(true);
      setError(null);

      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: '',
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);

      const history = [
        ...messages.map((m) => ({ role: m.role, content: m.content })),
        { role: 'user' as const, content: content.trim() },
      ];

      try {
        const response = await fetch(`${API_BASE}/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: history,
            systemPrompt: settings.systemPrompt,
            model: settings.model,
            temperature: settings.temperature,
            maxTokens: settings.maxTokens,
          }),
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.error || `HTTP ${response.status}`);
        }

        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        let accumulated = '';
        let buffer = '';

        if (reader) {
          while (true) {
            const { done, value } = await reader.read();
            const chunk = decoder.decode(value, { stream: !done });
            buffer += chunk;

            const parts = buffer.split('\n\n');
            buffer = parts.pop() ?? '';

            for (const part of parts) {
              const lines = part.split('\n');
              for (const line of lines) {
                if (line.startsWith('data: ')) {
                  const data = line.slice(6);
                  if (data === '[DONE]') continue;

                  try {
                    const parsed = JSON.parse(data);
                    if (typeof parsed === 'string') {
                      accumulated += parsed;
                    } else if (parsed?.error) {
                      throw new Error(parsed.error);
                    }
                  } catch (e) {
                    if (e instanceof SyntaxError) {
                      accumulated += data;
                    } else {
                      throw e;
                    }
                  }
                }
              }
            }

            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMessage.id ? { ...m, content: accumulated } : m
              )
            );

            if (done) break;
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMessage.id
              ? { ...m, content: '', isError: true }
              : m
          )
        );
      } finally {
        setIsLoading(false);
      }
    },
    [messages, isLoading, settings]
  );

  const clearChat = useCallback(() => {
    setMessages([]);
    setError(null);
  }, []);

  const retryLast = useCallback(() => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUser) {
      const lastUserIdx = messages.findIndex((m) => m.id === lastUser.id);
      const toRemove = new Set([
        lastUser.id,
        ...messages.slice(lastUserIdx + 1).map((m) => m.id),
      ]);
      setMessages((prev) => prev.filter((m) => !toRemove.has(m.id)));
      sendMessage(lastUser.content);
    }
  }, [messages, sendMessage]);

  return { messages, isLoading, error, sendMessage, clearChat, retryLast, loadMessages };
}
