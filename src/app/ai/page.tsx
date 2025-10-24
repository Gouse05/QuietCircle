"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useAssessmentStore, useOnboardingStore } from "@/lib/store";
import GlobalLayout from "@/components/GlobalLayout";

export default function AIPage() {
  const { chatMessages, addChatMessage, clearChat } = useAssessmentStore();
  const { alias, avatar } = useOnboardingStore();
  const [inputMessage, setInputMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const hasLoadedHistory = useRef(false);

  // Fallback values for direct access
  const displayAlias = alias || "Guest";
  const displayAvatar = avatar || "🧑";

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Load chat history from localStorage on component mount (only once)
  useEffect(() => {
    if (hasLoadedHistory.current) return;
    hasLoadedHistory.current = true;

    const savedChatHistory = localStorage.getItem('quietCircle-chatHistory');
    if (savedChatHistory) {
      try {
        const parsedHistory = JSON.parse(savedChatHistory);
        // Convert timestamp strings back to Date objects
        const historyWithDates = parsedHistory.map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        }));
        // Clear existing messages and load saved ones
        clearChat();
        historyWithDates.forEach((msg: any) => {
          addChatMessage({
            text: msg.text,
            sender: msg.sender,
            // timestamp: msg.timestamp
          });
        });
      } catch (error) {
        console.error('Error loading chat history from localStorage:', error);
        // If there's an error parsing, clear the corrupted data
        localStorage.removeItem('quietCircle-chatHistory');
      }
    }
  }, []); // Empty dependency array - only run once

  // Save chat history to localStorage whenever chatMessages change
  useEffect(() => {
    if (chatMessages.length > 0) {
      try {
        localStorage.setItem('quietCircle-chatHistory', JSON.stringify(chatMessages));
      } catch (error) {
        console.error('Error saving chat history to localStorage:', error);
      }
    }
  }, [chatMessages]);

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages]);

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    // Add user message
    addChatMessage({
      text: inputMessage.trim(),
      sender: 'user'
    });

    const userMessage = inputMessage.trim();
    setInputMessage("");
    setIsTyping(true);

    try {
      // Call FastAPI backend
      const response = await fetch(`http://127.0.0.1:8000/ai/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json"},
            body: JSON.stringify({
            message: userMessage,
            history: chatMessages.map((m) => ({
            role: m.sender === "user" ? "user" : "assistant",
            content: m.text,
          })),
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      // Add AI response
      addChatMessage({
        text: data.reply,
        sender: 'ai'
      });
    } catch (error) {
      console.error('Error calling AI backend:', error);
      // Fallback to a simple response if backend is unavailable
      addChatMessage({
        text: "I'm sorry, I'm having trouble connecting right now. Please try again in a moment.",
        sender: 'ai'
      });
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <GlobalLayout>
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50 dark:from-gray-900 dark:via-purple-900 dark:to-blue-900 p-6">
        <div className="max-w-4xl mx-auto">
          {/* Chat Container */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="h-[calc(100vh-12rem)] flex flex-col rounded-2xl shadow-xl bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border border-gray-200/50 dark:border-gray-700/50"
          >
            {/* Chat Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                  <span className="text-white text-xl">🤖</span>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">AI Companion</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Always here to listen</p>
                </div>
              </div>
              <button
                onClick={() => {
                  clearChat();
                  localStorage.removeItem('quietCircle-chatHistory');
                }}
                className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 px-4 py-2 rounded-lg transition-colors"
              >
                Clear Chat
              </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {chatMessages.length === 0 ? (
                <motion.div
                  className="flex flex-col items-center justify-center h-full text-gray-600 dark:text-gray-400"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                >
                  <div className="text-8xl mb-6">🤖</div>
                  <h3 className="text-2xl font-medium mb-4 text-gray-900 dark:text-gray-100">Start a conversation</h3>
                  <p className="text-lg text-center max-w-md">
                    I'm here to listen and support you. Share what's on your mind, and I'll respond with empathy and understanding.
                  </p>
                </motion.div>
              ) : (
                <AnimatePresence>
                  {chatMessages.map((message, index) => (
                    <motion.div
                      key={`${message.timestamp}-${index}`}
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className="flex items-end space-x-3 max-w-[75%]">
                        {message.sender === 'ai' && (
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center flex-shrink-0 mb-1">
                            <span className="text-white text-lg">🤖</span>
                          </div>
                        )}
                        <div
                          className={`relative rounded-xl px-6 py-4 shadow-sm ${
                            message.sender === 'user'
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100'
                          }`}
                        >
                          <p className="text-base leading-relaxed break-words whitespace-pre-wrap">{message.text}</p>
                          <p className={`text-xs mt-2 ${
                            message.sender === 'user' 
                              ? 'text-blue-100' 
                              : 'text-gray-500 dark:text-gray-400'
                          }`}>
                            {message.timestamp.toLocaleTimeString([], { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                          </p>
                        </div>
                        {message.sender === 'user' && (
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center flex-shrink-0 mb-1">
                            <span className="text-white text-lg">🧑</span>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}

              {/* Typing Indicator */}
              {isTyping && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-start"
                >
                  <div className="flex items-end space-x-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center flex-shrink-0 mb-1">
                      <span className="text-white text-lg">🤖</span>
                    </div>
                    <div className="bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-xl px-6 py-4 shadow-sm">
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-gray-500 dark:bg-gray-400 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-gray-500 dark:bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-2 h-2 bg-gray-500 dark:bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="border-t border-gray-200 dark:border-gray-700 p-6">
              <div className="flex gap-4 items-end">
                <div className="flex-1 relative">
                  <input
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Type your message..."
                    className="w-full bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-xl px-6 py-4 pr-14 focus:ring-2 focus:ring-blue-500 focus:outline-none placeholder-gray-500 dark:placeholder-gray-400 border border-gray-200 dark:border-gray-600 focus:border-blue-500 transition-all text-base"
                    disabled={isTyping}
                  />
                  {inputMessage.trim() && (
                    <button
                      onClick={handleSendMessage}
                      disabled={isTyping}
                      className="absolute right-3 top-1/2 -translate-y-1/2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-full p-3 transition-colors"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </GlobalLayout>
  );
}