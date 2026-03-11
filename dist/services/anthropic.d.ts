export interface StreamChatOptions {
    messages: Array<{
        role: 'user' | 'assistant';
        content: string;
    }>;
    systemPrompt?: string;
    model?: string;
    temperature?: number;
    maxTokens?: number;
}
export declare function streamChat(options: StreamChatOptions): AsyncGenerator<string>;
//# sourceMappingURL=anthropic.d.ts.map