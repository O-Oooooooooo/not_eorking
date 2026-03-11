// Uses OpenRouter - free ChatGPT / GPT-4o-mini access
// Get your free API key at: https://openrouter.ai

export interface StreamChatOptions {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  systemPrompt?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export async function* streamChat(options: StreamChatOptions): AsyncGenerator<string> {
  const {
    messages,
    systemPrompt = '',
    model = 'openai/gpt-4o-mini',
    temperature = 0.7,
    maxTokens = 4096,
  } = options;

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error(
      'Missing OPENROUTER_API_KEY in .env — get a free key at https://openrouter.ai'
    );
  }

  const payload = {
    model,
    stream: true,
    temperature,
    max_tokens: maxTokens,
    messages: [
      ...(systemPrompt.trim()
        ? [{ role: 'system' as const, content: systemPrompt.trim() }]
        : []),
      ...messages,
    ],
  };

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'http://localhost:5173',
      'X-Title': 'AI Chatbot',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(
      `OpenRouter API error (${response.status}): ${text || response.statusText}`
    );
  }

  if (!response.body) {
    throw new Error('No response body received from OpenRouter');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    const chunk = decoder.decode(value, { stream: !done });
    buffer += chunk;

    const events = buffer.split(/\r?\n\r?\n/);
    buffer = events.pop() ?? '';

    for (const evt of events) {
      for (const line of evt.split(/\r?\n/)) {
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (!data || data === '[DONE]') return;

        try {
          const parsed = JSON.parse(data) as {
            choices?: Array<{
              delta?: { content?: string | null };
              message?: { content?: string | null };
              finish_reason?: string | null;
            }>;
            error?: { message?: string };
          };

          if (parsed.error?.message) {
            throw new Error(`OpenRouter error: ${parsed.error.message}`);
          }

          const content =
            parsed.choices?.[0]?.delta?.content ??
            parsed.choices?.[0]?.message?.content;

          if (typeof content === 'string' && content.length > 0) {
            yield content;
          }
        } catch (e) {
          if (e instanceof Error && e.message.startsWith('OpenRouter error:')) {
            throw e;
          }
          // Skip other malformed chunks silently
        }
      }
    }

    if (done) break;
  }
}
