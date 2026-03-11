import { Router, Request, Response } from 'express';
import { streamChat } from '../services/anthropic.js';

export const chatRouter = Router();

chatRouter.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', provider: 'openrouter' });
});

// Available free models on OpenRouter
chatRouter.get('/models', (_req: Request, res: Response) => {
  res.json({
    data: [
      { id: 'openai/gpt-4o-mini',         name: 'GPT-4o Mini (Free)'     },
      { id: 'meta-llama/llama-3.1-8b-instruct:free', name: 'Llama 3.1 8B (Free)'   },
      { id: 'google/gemma-2-9b-it:free',   name: 'Gemma 2 9B (Free)'     },
      { id: 'mistralai/mistral-7b-instruct:free', name: 'Mistral 7B (Free)'   },
      { id: 'openai/gpt-4o',               name: 'GPT-4o (Paid)'         },
    ],
  });
});

chatRouter.post('/chat', async (req: Request, res: Response) => {
  try {
    const {
      messages,
      systemPrompt,
      model = 'openai/gpt-4o-mini',
      temperature = 0.7,
      maxTokens = 4096,
    } = req.body;

    if (!messages || !Array.isArray(messages)) {
      res.status(400).json({ error: 'messages array is required' });
      return;
    }

    const formattedMessages = messages.map((m: { role: string; content: string }) => ({
      role: m.role as 'user' | 'assistant',
      content: String(m.content ?? ''),
    }));

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    const stream = streamChat({
      messages: formattedMessages,
      systemPrompt,
      model,
      temperature,
      maxTokens,
    });

    for await (const chunk of stream) {
      res.write(`data: ${JSON.stringify(chunk)}\n\n`);
    }

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (error) {
    console.error('Chat error:', error);
    if (!res.headersSent) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Internal server error',
      });
    } else {
      res.write(`data: ${JSON.stringify({ error: String(error) })}\n\n`);
      res.end();
    }
  }
});
