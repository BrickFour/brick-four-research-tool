import React, { useState, useRef, useEffect } from "react";
import { Send, Bot, User, X, Sparkles, MessageSquare } from "lucide-react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface ChatMessage {
  role: "user" | "model";
  content: string;
}

interface ReportChatPanelProps {
  report: any;
  onClose: () => void;
}

export default function ReportChatPanel({ report, onClose }: ReportChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to the bottom of the chat list
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend !== undefined ? textToSend : input.trim();
    if (!text) return;

    if (textToSend === undefined) {
      setInput("");
    }

    const newUserMessage: ChatMessage = { role: "user", content: text };
    const updatedMessages = [...messages, newUserMessage];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      const response = await fetch("/api/research/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          report,
          history: messages,
          user_message: text,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to get response from AI");
      }

      const data = await response.json();
      setMessages([...updatedMessages, { role: "model", content: data.response }]);
    } catch (error: any) {
      console.error("Chat error:", error);
      setMessages([
        ...updatedMessages,
        {
          role: "model",
          content: "Sorry, I encountered an error while processing your request. Please try again.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const suggestedQueries = [
    "Show the complete project/competitor table",
    "Explain the pricing benchmarking in detail",
    "What are all the risks mentioned in the report?",
    "Why does the report recommend this strategy?"
  ];

  return (
    <div className="fixed bottom-24 right-6 z-50 w-[420px] h-[600px] max-w-[calc(100vw-2rem)] max-h-[calc(100vh-8rem)] rounded-2xl shadow-2xl border border-zinc-200 flex flex-col bg-white overflow-hidden animate-in fade-in zoom-in duration-200">
      {/* Header */}
      <div className="p-4 bg-zinc-100 border-b border-zinc-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-emerald-100 text-emerald-800 rounded-lg">
            <Sparkles size={18} />
          </div>
          <div>
            <h4 className="text-sm font-extrabold text-zinc-900 uppercase tracking-wider">
              AI Report Assistant
            </h4>
            <span className="text-xs text-zinc-500 font-medium">
              Contextual chat on active report
            </span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 hover:bg-zinc-200 rounded-lg text-zinc-500 hover:text-zinc-900 transition-colors"
          title="Close chat panel"
        >
          <X size={18} />
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-zinc-50/40">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center p-6 text-center space-y-4 my-auto">
            <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-800">
              <MessageSquare size={24} />
            </div>
            <div>
              <h5 className="text-sm font-bold text-zinc-850">No Messages Yet</h5>
              <p className="text-xs text-zinc-500 max-w-[280px] mt-1 leading-relaxed">
                Ask any questions about the project list, micro-market pricing, or strategic recommendations.
              </p>
            </div>
            
            {/* Suggestions Pills */}
            <div className="w-full pt-4 space-y-2 text-left">
              <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest block mb-2 px-1">
                Suggested Queries
              </span>
              <div className="flex flex-col gap-2">
                {suggestedQueries.map((query, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(query)}
                    className="text-xs text-left px-3 py-2.5 bg-white hover:bg-emerald-50 text-zinc-700 hover:text-emerald-900 border border-zinc-200 hover:border-emerald-200 rounded-xl font-medium transition-all shadow-sm active:scale-[0.98]"
                  >
                    {query}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex gap-2.5 items-start ${
              msg.role === "user" ? "flex-row-reverse" : "flex-row"
            }`}
          >
            {/* Avatar */}
            <div
              className={`p-1.5 rounded-lg shrink-0 ${
                msg.role === "user"
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-zinc-200 text-zinc-700"
              }`}
            >
              {msg.role === "user" ? <User size={14} /> : <Bot size={14} />}
            </div>

            {/* Bubble */}
            <div
              className={`max-w-[85%] rounded-2xl p-3.5 text-xs leading-relaxed shadow-sm border ${
                msg.role === "user"
                  ? "bg-emerald-50 text-emerald-950 border-emerald-100"
                  : "bg-white text-zinc-800 border-zinc-200 overflow-hidden"
              }`}
            >
              {msg.role === "user" ? (
                <p className="whitespace-pre-wrap font-sans font-medium">{msg.content}</p>
              ) : (
                <div className="markdown-chat text-xs leading-relaxed font-sans text-zinc-800 overflow-x-auto">
                  <Markdown remarkPlugins={[remarkGfm]}>{msg.content}</Markdown>
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Loading Bubble */}
        {isLoading && (
          <div className="flex gap-2.5 items-start flex-row">
            <div className="p-1.5 rounded-lg shrink-0 bg-zinc-250 text-zinc-650">
              <Bot size={14} />
            </div>
            <div className="max-w-[85%] rounded-2xl p-3.5 bg-white text-zinc-600 border border-zinc-200 shadow-sm flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: "0ms" }} />
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: "150ms" }} />
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: "300ms" }} />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form Footer */}
      <div className="p-3.5 border-t border-zinc-200 bg-white">
        <div className="flex gap-2 items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyPress}
            disabled={isLoading}
            placeholder="Type your question..."
            className="flex-1 bg-zinc-100 focus:bg-white text-xs text-zinc-800 placeholder-zinc-400 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-1 focus:ring-emerald-500 border border-transparent focus:border-emerald-500 transition-all font-medium"
          />
          <button
            onClick={() => handleSendMessage()}
            disabled={isLoading || !input.trim()}
            className="p-2.5 bg-emerald-800 hover:bg-emerald-900 active:bg-emerald-950 disabled:bg-zinc-200 text-white disabled:text-zinc-400 rounded-xl shadow-md transition-all shrink-0 cursor-pointer"
            title="Send message"
          >
            <Send size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
