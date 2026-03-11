export async function* streamChat(options) {
    const { messages, systemPrompt = '', model = 'Claude-Sonnet-4.5', temperature = 0.7, maxTokens = 4096, } = options;
    const apiKey = process.env.POE_API_KEY;
    if (!apiKey) {
        throw new Error('Missing POE_API_KEY in environment (.env)');
    }
    const payload = {
        model,
        stream: true,
        temperature,
        max_tokens: maxTokens,
        messages: [
            ...(systemPrompt.trim()
                ? [{ role: 'system', content: systemPrompt.trim() }]
                : []),
            ...messages,
        ],
    };
    const response = await fetch('https://api.poe.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
    });
    if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new Error(`Poe API error (${response.status}): ${text || response.statusText}`);
    }
    if (!response.body) {
        throw new Error('Poe API response has no body');
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    while (true) {
        const { done, value } = await reader.read();
        const chunk = decoder.decode(value, { stream: !done });
        buffer += chunk;
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';
        for (const evt of events) {
            const lines = evt.split('\n');
            for (const line of lines) {
                if (!line.startsWith('data: '))
                    continue;
                const data = line.slice(6).trim();
                if (!data)
                    continue;
                if (data === '[DONE]')
                    return;
                const parsed = JSON.parse(data);
                if (typeof parsed === 'object' &&
                    parsed !== null &&
                    'choices' in parsed) {
                    const choices = parsed.choices;
                    const deltaContent = choices?.[0]?.delta?.content;
                    if (typeof deltaContent === 'string' && deltaContent.length > 0) {
                        yield deltaContent;
                    }
                }
            }
        }
        if (done)
            break;
    }
}
