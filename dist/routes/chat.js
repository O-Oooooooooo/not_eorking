import { Router } from 'express';
import { streamChat } from '../services/anthropic.js';
export const chatRouter = Router();
chatRouter.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
});
chatRouter.post('/chat', async (req, res) => {
    try {
        const { messages, systemPrompt, model = 'Claude-Sonnet-4.5', temperature = 0.7, maxTokens = 4096, } = req.body;
        if (!messages || !Array.isArray(messages)) {
            res.status(400).json({ error: 'messages array is required' });
            return;
        }
        const formattedMessages = messages.map((m) => ({
            role: m.role,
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
    }
    catch (error) {
        console.error('Chat error:', error);
        if (!res.headersSent) {
            res.status(500).json({ error: error instanceof Error ? error.message : 'Internal server error' });
        }
        else {
            res.write(`data: ${JSON.stringify({ error: String(error) })}\n\n`);
            res.end();
        }
    }
});
