import { useState, useEffect, useCallback } from 'react';
import { ChatWindow } from './components/ChatWindow';
import { Sidebar } from './components/Sidebar';
import { useChat } from './hooks/useChat';
import type { Conversation, Message } from './types';

const STORAGE_KEY = 'ai-chatbot-conversations';
const THEME_KEY = 'ai-chatbot-theme';
const SETTINGS_KEY = 'ai-chatbot-settings';

const MODELS: Array<{ id: string; label: string }> = [
  { id: 'openai/gpt-4o-mini', label: 'GPT-4o Mini (Free)' },
  { id: 'meta-llama/llama-3.1-8b-instruct:free', label: 'Llama 3.1 8B (Free)' },
  { id: 'google/gemma-2-9b-it:free', label: 'Gemma 2 9B (Free)' },
  { id: 'mistralai/mistral-7b-instruct:free', label: 'Mistral 7B (Free)' },
];

function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.map((c: Conversation) => ({
          ...c,
          createdAt: new Date(c.createdAt),
          updatedAt: new Date(c.updatedAt),
          messages: (c.messages || []).map((m: Message) => ({
            ...m,
            timestamp: new Date(m.timestamp),
          })),
        }))
      : [];
  } catch {
    return [];
  }
}

function saveConversations(conversations: Conversation[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveSettings(settings: { systemPrompt: string; temperature: number; maxTokens: number; model: string }) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export default function App() {
  const [conversations, setConversations] = useState<Conversation[]>(loadConversations);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored) return stored === 'dark';
    return true;
  });
  const [systemPrompt, setSystemPrompt] = useState('');
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(4096);
  const [model, setModel] = useState('openai/gpt-4o-mini');

  useEffect(() => {
    const s = loadSettings();
    if (s) {
      setSystemPrompt(s.systemPrompt ?? '');
      setTemperature(s.temperature ?? 0.7);
      setMaxTokens(s.maxTokens ?? 4096);
      setModel(s.model ?? 'openai/gpt-4o-mini');
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(darkMode ? 'dark' : 'light');
    localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  const { messages, isLoading, sendMessage, clearChat, retryLast, loadMessages } = useChat({
    systemPrompt,
    model,
    temperature,
    maxTokens,
  });

  const handleNewChat = useCallback(() => {
    setCurrentId(null);
    clearChat();
    setSidebarOpen(false);
  }, [clearChat]);

  const handleSelectConversation = useCallback((conv: Conversation) => {
    setCurrentId(conv.id);
    loadMessages(conv.messages);
    setSidebarOpen(false);
  }, [loadMessages]);

  const handleDeleteConversation = useCallback((id: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (currentId === id) {
      setCurrentId(null);
      clearChat();
    }
  }, [currentId, clearChat]);

  const handleSend = useCallback(
    (content: string) => {
      if (!currentId) {
        const newConv: Conversation = {
          id: crypto.randomUUID(),
          title: content.slice(0, 30) + (content.length > 30 ? '…' : ''),
          messages: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        setConversations((prev) => [newConv, ...prev].slice(0, 50));
        setCurrentId(newConv.id);
      }
      sendMessage(content);
    },
    [currentId, sendMessage]
  );

  useEffect(() => {
    if (!currentId) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === currentId ? { ...c, messages, updatedAt: new Date() } : c
      )
    );
  }, [currentId, messages]);

  const handleSaveSettings = useCallback(() => {
    saveSettings({ systemPrompt, temperature, maxTokens, model });
    setSettingsOpen(false);
  }, [systemPrompt, temperature, maxTokens, model]);

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <div className="flex h-screen">
        <Sidebar
          conversations={conversations}
          currentConversationId={currentId}
          onNewChat={handleNewChat}
          onSelectConversation={handleSelectConversation}
          onDeleteConversation={handleDeleteConversation}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <div className="flex flex-1 flex-col min-w-0">
          <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-surface px-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="rounded p-2 lg:hidden hover:bg-surface-raised"
                aria-label="Open sidebar"
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              </button>
              <h1 className="text-lg font-semibold">AI Chatbot</h1>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="rounded-lg border border-border bg-surface-raised px-3 py-1.5 text-sm focus:outline-none"
              >
                {MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
              <button
                onClick={() => setSettingsOpen(true)}
                className="rounded p-2 hover:bg-surface-raised"
                aria-label="Settings"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
              </button>
              <button
                onClick={() => setDarkMode((d) => !d)}
                className="rounded p-2 hover:bg-surface-raised"
                aria-label="Toggle theme"
              >
                {darkMode ? (
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="12" r="5" />
                    <line x1="12" y1="1" x2="12" y2="3" />
                    <line x1="12" y1="21" x2="12" y2="23" />
                    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                    <line x1="1" y1="12" x2="3" y2="12" />
                    <line x1="21" y1="12" x2="23" y2="12" />
                    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                  </svg>
                ) : (
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                  </svg>
                )}
              </button>
            </div>
          </header>

          <ChatWindow
            messages={messages}
            isLoading={isLoading}
            onSend={handleSend}
            onRetry={retryLast}
          />
        </div>
      </div>

      {settingsOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/50"
            onClick={() => setSettingsOpen(false)}
          />
          <div className="fixed right-0 top-0 z-50 h-full w-80 border-l border-border bg-surface p-6 shadow-xl">
            <h2 className="mb-4 text-lg font-semibold">Settings</h2>
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm text-text-muted">
                  System prompt
                </label>
                <textarea
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  rows={4}
                  className="w-full rounded-lg border border-border bg-surface-raised px-3 py-2 text-sm focus:outline-none"
                  placeholder="Optional instructions for the AI..."
                />
              </div>
              <div>
                <label className="mb-1 block text-sm text-text-muted">
                  Temperature: {temperature.toFixed(1)}
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={temperature}
                  onChange={(e) => setTemperature(Number(e.target.value))}
                  className="w-full"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm text-text-muted">
                  Max tokens
                </label>
                <input
                  type="number"
                  min="256"
                  max="8192"
                  value={maxTokens}
                  onChange={(e) => setMaxTokens(Number(e.target.value))}
                  className="w-full rounded-lg border border-border bg-surface-raised px-3 py-2 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm text-text-muted">
                  Model
                </label>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full rounded-lg border border-border bg-surface-raised px-3 py-2 focus:outline-none"
                >
                  {MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-6 flex gap-2">
              <button
                onClick={handleSaveSettings}
                className="rounded-lg bg-accent px-4 py-2 text-sm text-white hover:bg-accent/90"
              >
                Save
              </button>
              <button
                onClick={() => setSettingsOpen(false)}
                className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-surface-raised"
              >
                Cancel
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
