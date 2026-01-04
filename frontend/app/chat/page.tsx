"use client";

import { authClient, jwtToken } from "@/lib/auth-client";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AnimatedBackground from "../components/AnimatedBackground";
import Link from "next/link";

type Message = {
    role: "user" | "assistant";
    content: string;
    timestamp: Date;
};

type ChatMessage = {
    conversation_id?: number;
    message: string;
};

type ChatResponse = {
    conversation_id: number;
    response: string;
    tool_calls: any[];
};

// Helper function to get JWT token
const getToken = async (): Promise<string> => {
    try {
        const tokenResponse = await authClient.token();
        if (tokenResponse.data?.token) return tokenResponse.data.token;
    } catch (e) {
        console.log("authClient.token() failed, falling back to jwtToken variable");
    }
    return jwtToken || "";
};

export default function ChatPage() {
    const { data: session, isPending } = authClient.useSession();
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [conversationId, setConversationId] = useState<number | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || !session?.user || isLoading) return;

        const userMessage: Message = {
            role: "user",
            content: input,
            timestamp: new Date(),
        };

        setMessages((prev) => [...prev, userMessage]);
        setInput("");
        setIsLoading(true);

        try {
            const token = await getToken();
            const chatRequest: ChatMessage = {
                message: input,
            };

            if (conversationId) {
                chatRequest.conversation_id = conversationId;
            }

            const res = await fetch(
                `http://localhost:8000/api/${session.user.id}/chat`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify(chatRequest),
                }
            );

            if (res.ok) {
                const data: ChatResponse = await res.json();
                setConversationId(data.conversation_id);

                const assistantMessage: Message = {
                    role: "assistant",
                    content: data.response,
                    timestamp: new Date(),
                };

                setMessages((prev) => [...prev, assistantMessage]);
            } else {
                const errorMessage: Message = {
                    role: "assistant",
                    content: "Sorry, I encountered an error. Please try again.",
                    timestamp: new Date(),
                };
                setMessages((prev) => [...prev, errorMessage]);
            }
        } catch (err) {
            console.error("Failed to send message", err);
            const errorMessage: Message = {
                role: "assistant",
                content: "Sorry, I couldn't connect to the server. Please try again.",
                timestamp: new Date(),
            };
            setMessages((prev) => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    const startNewConversation = () => {
        setMessages([]);
        setConversationId(null);
    };

    // Loading State
    if (isPending) {
        return (
            <div className="relative min-h-screen flex items-center justify-center overflow-hidden">
                <AnimatedBackground />
                <div className="relative z-10 text-center">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="flex flex-col items-center"
                    >
                        <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                            className="w-16 h-16 rounded-full border-4 border-t-purple-500 border-r-indigo-500 border-b-purple-900 border-l-indigo-900 mb-6 shadow-lg shadow-purple-500/20"
                        />
                        <motion.h2
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-indigo-400"
                        >
                            Loading TaskFlow AI...
                        </motion.h2>
                    </motion.div>
                </div>
            </div>
        );
    }

    // Auth Required
    if (!session) {
        return (
            <>
                <AnimatedBackground />
                <div className="min-h-screen flex items-center justify-center p-6 relative z-10">
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-center glass-card p-8"
                    >
                        <h2 className="text-2xl font-bold text-white mb-4">
                            Authentication Required
                        </h2>
                        <p className="text-white/60 mb-6">
                            Please sign in to use the AI chat assistant
                        </p>
                        <Link
                            href="/"
                            className="px-6 py-3 btn-gradient rounded-xl text-white font-medium inline-block"
                        >
                            Go to Sign In
                        </Link>
                    </motion.div>
                </div>
            </>
        );
    }

    return (
        <div className="relative min-h-screen">
            <AnimatedBackground />
            <main className="min-h-screen p-6 md:p-10 relative z-10 flex flex-col">
                {/* Header */}
                <header className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-4">
                        <Link
                            href="/"
                            className="text-white/60 hover:text-white transition-colors"
                        >
                            ← Back to Tasks
                        </Link>
                        <h1 className="text-3xl font-bold text-white">AI Assistant</h1>
                    </div>
                    <div className="flex items-center gap-4">
                        {conversationId && (
                            <button
                                onClick={startNewConversation}
                                className="px-4 py-2 text-sm text-white/60 hover:text-white transition-colors border border-white/20 rounded-lg hover:border-white/40"
                            >
                                New Chat
                            </button>
                        )}
                        <button
                            onClick={() => authClient.signOut()}
                            className="text-white/60 hover:text-red-400 text-sm"
                        >
                            Sign Out
                        </button>
                    </div>
                </header>

                {/* Chat Container */}
                <div className="flex-1 max-w-4xl mx-auto w-full flex flex-col">
                    {/* Welcome Message */}
                    {messages.length === 0 && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-center py-12"
                        >
                            <div className="glass-card p-8 mb-6">
                                <div className="text-6xl mb-4">🤖</div>
                                <h2 className="text-2xl font-bold text-white mb-3">
                                    Hi! I'm your AI task assistant
                                </h2>
                                <p className="text-white/60 mb-6">
                                    I can help you manage your tasks using natural language.
                                </p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-left">
                                    <div className="bg-white/5 p-3 rounded-lg border border-white/10">
                                        <p className="text-sm text-white/80">
                                            "Add a task to buy groceries"
                                        </p>
                                    </div>
                                    <div className="bg-white/5 p-3 rounded-lg border border-white/10">
                                        <p className="text-sm text-white/80">"Show my tasks"</p>
                                    </div>
                                    <div className="bg-white/5 p-3 rounded-lg border border-white/10">
                                        <p className="text-sm text-white/80">"What's pending?"</p>
                                    </div>
                                    <div className="bg-white/5 p-3 rounded-lg border border-white/10">
                                        <p className="text-sm text-white/80">
                                            "Mark task 1 as done"
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto mb-6 space-y-4">
                        <AnimatePresence>
                            {messages.map((message, index) => (
                                <motion.div
                                    key={index}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.9 }}
                                    className={`flex ${message.role === "user" ? "justify-end" : "justify-start"
                                        }`}
                                >
                                    <div
                                        className={`max-w-[80%] px-4 py-3 rounded-2xl ${message.role === "user"
                                            ? "bg-gradient-to-r from-purple-500 to-indigo-600 text-white"
                                            : "glass-card text-white"
                                            }`}
                                    >
                                        <p className="text-sm md:text-base whitespace-pre-wrap">
                                            {message.content}
                                        </p>
                                        <p className="text-xs mt-1 opacity-60">
                                            {message.timestamp.toLocaleTimeString()}
                                        </p>
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>

                        {isLoading && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="flex justify-start"
                            >
                                <div className="glass-card px-4 py-3 rounded-2xl">
                                    <div className="flex gap-2">
                                        <div className="w-2 h-2 bg-white/40 rounded-full animate-bounce" />
                                        <div
                                            className="w-2 h-2 bg-white/40 rounded-full animate-bounce"
                                            style={{ animationDelay: "0.2s" }}
                                        />
                                        <div
                                            className="w-2 h-2 bg-white/40 rounded-full animate-bounce"
                                            style={{ animationDelay: "0.4s" }}
                                        />
                                    </div>
                                </div>
                            </motion.div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input Form */}
                    <div className="glass-card p-4">
                        <form onSubmit={sendMessage} className="flex gap-3">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Type your message..."
                                className="flex-1 px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 focus:outline-none input-glow"
                                disabled={isLoading}
                            />
                            <button
                                type="submit"
                                disabled={isLoading || !input.trim()}
                                className="px-6 py-3 btn-gradient rounded-xl text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Send
                            </button>
                        </form>
                    </div>
                </div>
            </main>
        </div>
    );
}
