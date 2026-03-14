"use client";

import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Sparkles, Sprout } from 'lucide-react';
import axios from 'axios';
import { useLanguage } from "@/context/LanguageContext";

export default function Chat() {
  const { t, language } = useLanguage();
  const [messages, setMessages] = useState([
    { role: 'bot', content: 'Hello! I am your Groq Farming Assistant powered by Llama 3. How can I help you today? You can ask about crop diseases, fertilizers, or planting schedules.' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg = { role: 'user', content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await axios.post('http://localhost:8000/chat', { 
        message: input,
        lang: language
      });
      
      setMessages(prev => [...prev, { role: 'bot', content: res.data.response || res.data.error }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'bot', content: "Error connecting to AI service. Please ensure the backend is running." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full glass overflow-hidden rounded-3xl">
      {/* Chat Header */}
      <div className="p-6 border-b border-white/10 bg-white/5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-secondary rounded-2xl flex items-center justify-center shadow-[0_0_20px_rgba(59,130,246,0.3)]">
            <Bot size={24} className="text-white" />
          </div>
          <div>
            <h2 className="font-bold text-lg leading-tight">Groq AI Assistant</h2>
            <p className="text-xs text-green-400 flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
              {t("AgroExpert")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 glass text-xs font-bold text-primary">
          <Sparkles size={14} />
          {t("PoweredBy")}
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-grow p-6 overflow-y-auto flex flex-col gap-6 custom-scrollbar">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center ${
              msg.role === 'user' ? 'bg-primary' : 'bg-gray-800 border border-white/10'
            }`}>
              {msg.role === 'user' ? <User size={20} /> : <Sprout size={20} className="text-primary" />}
            </div>
            <div className={`max-w-[80%] p-4 rounded-3xl text-sm ${
              msg.role === 'user' 
                ? 'bg-primary text-white rounded-tr-none' 
                : 'glass-card rounded-tl-none leading-relaxed'
            }`}>
              {msg.content}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex gap-4">
            <div className="w-10 h-10 rounded-xl bg-gray-800 flex items-center justify-center animate-pulse">
              <Bot size={20} />
            </div>
            <div className="glass-card p-4 rounded-3xl rounded-tl-none">
              <div className="flex gap-1">
                <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" />
                <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce [animation-delay:0.4s]" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-6 bg-white/5 border-t border-white/10">
        <div className="relative">
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={t("ChatPlaceholder")}
            className="w-full bg-black/40 border border-white/10 rounded-2xl py-4 px-6 pr-16 focus:outline-none focus:border-primary/50 transition-all font-medium text-sm"
          />
          <button 
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-primary text-white rounded-xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
          >
            <Send size={18} />
          </button>
        </div>
        <p className="text-[10px] text-gray-500 mt-3 text-center">
          {t("Disclaim")}
        </p>
      </div>
    </div>
  );
}
