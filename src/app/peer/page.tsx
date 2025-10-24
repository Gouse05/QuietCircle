'use client'

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { formatDistanceToNow } from 'date-fns'
import { 
  MessageCircle, 
  Plus, 
  Users, 
  Send, 
  ArrowLeft, 
  Hash,
  Trash2,
  MoreVertical
} from 'lucide-react'
import { usePeerStore, Room, Message } from '@/lib/peerStore'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import GlobalLayout from '@/components/GlobalLayout'

export default function PeerPage() {
  const { 
    rooms, 
    messages, 
    currentRoomId, 
    typingUsers,
    createRoom, 
    joinRoom, 
    leaveRoom, 
    deleteRoom,
    sendMessage, 
    deleteMessage,
    startTyping,
    stopTyping,
    seedDemoRooms,
    // peer chat additions
    initSession,
    connect,
    findPeer,
    sendPeerMessage,
    leavePeerRoom,
    status,
    self,
    peer,
    interest,
    setInterest
  } = usePeerStore()
  
  const [isCreateRoomOpen, setIsCreateRoomOpen] = useState(false)
  const [newRoomName, setNewRoomName] = useState('')
  const [newRoomDescription, setNewRoomDescription] = useState('')
  const [newMessage, setNewMessage] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Initialize session and seed demo rooms on first load
  useEffect(() => {
    initSession()
    if (rooms.length === 0) {
      seedDemoRooms()
    }
  }, [rooms.length, seedDemoRooms, initSession])

  // Connect WS on mount
  useEffect(() => {
    connect()
    return () => {
      // cleanup handled inside store disconnect
    }
  }, [connect])

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const currentRoom = rooms.find(room => room.id === currentRoomId)
  const currentRoomMessages = messages.filter(message => message.roomId === currentRoomId)

  const handleCreateRoom = () => {
    if (newRoomName.trim()) {
      createRoom(newRoomName.trim(), newRoomDescription.trim() || undefined)
      setNewRoomName('')
      setNewRoomDescription('')
      setIsCreateRoomOpen(false)
    }
  }

  const handleJoinRoom = (roomId: string) => {
    joinRoom(roomId)
  }

  const handleLeaveRoom = () => {
    leavePeerRoom()
  }

  const handleSendMessage = () => {
    if (newMessage.trim() && currentRoomId) {
      sendPeerMessage(newMessage.trim())
      setNewMessage('')
      stopTyping()
    }
  }

  const handleTyping = (value: string) => {
    setNewMessage(value)
    
    if (value.trim() && !isTyping) {
      setIsTyping(true)
      startTyping()
    } else if (!value.trim() && isTyping) {
      setIsTyping(false)
      stopTyping()
    }
    
    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }
    
    // Set new timeout to stop typing
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false)
      stopTyping()
    }, 1000)
  }

  const formatMessageTime = (timestamp: Date) => {
    return formatDistanceToNow(timestamp, { addSuffix: true })
  }

  const getMessageBubbleClass = (sender: string) => {
    const isOwn = sender === "Anonymous" // TODO: Compare with current user
    return isOwn
      ? "bg-blue-500 text-white ml-auto"
      : "bg-gray-100 text-gray-900"
  }

  return (
    <GlobalLayout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 md:p-6">
        <div className="mx-auto max-w-7xl h-[calc(100vh-2rem)] flex flex-col">
          {/* Header */}
          <div className="mb-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Peer Chat</h1>
                <p className="text-gray-600 mt-1">Connect with a random peer via real-time chat</p>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Users className="h-4 w-4" />
                <span className="hidden sm:inline">Status:</span>
                <span className="font-medium">{status}</span>
              </div>
            </div>
          </div>

          <div className="flex-1 flex gap-6 min-h-0">
            {/* Lobby / Matching Sidebar */}
            <div className="w-80 flex-shrink-0">
              <div className="h-full flex flex-col">
                <div className="mb-4">
                  <h2 className="text-lg font-semibold text-gray-900">Lobby</h2>
                  <p className="text-sm text-gray-600">Alias: <span className="font-medium">{self?.alias || '...'}</span> <span className="ml-1">{self?.avatar}</span></p>
                </div>

                {/* Interest selection (for future) */}
                <div className="mb-4">
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Interest (optional)</h3>
                  <div className="flex flex-wrap gap-2">
                    {['Music','Tech','Books','Games','Study'].map((i) => (
                      <Button key={i} variant={interest === i ? 'default' : 'outline'} size="sm" onClick={() => setInterest(interest === i ? null : i)}>
                        {i}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Button className="w-full bg-blue-600 hover:bg-blue-700" onClick={findPeer} disabled={status === 'matching' || status === 'in_room'}>
                    Find a Peer
                  </Button>
                  <Button className="w-full" variant="outline" onClick={handleLeaveRoom} disabled={status !== 'in_room'}>
                    Leave chat
                  </Button>
                </div>
              </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 flex flex-col min-h-0">
              {currentRoom ? (
                <>
                  {/* Chat Header */}
                  <Card className="mb-4">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center text-xl">
                            {peer?.avatar || '👤'}
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900">Chat with {peer?.alias || 'Peer'}</h3>
                            <p className="text-sm text-gray-500">Room: {currentRoomId?.slice(0, 8)}…</p>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          onClick={handleLeaveRoom}
                          className="flex items-center gap-2"
                        >
                          <ArrowLeft className="h-4 w-4" />
                          Leave Room
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Messages */}
                  <Card className="flex-1 flex flex-col min-h-0">
                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                      {currentRoomMessages.length === 0 ? (
                        <div className="text-center py-12">
                          <MessageCircle className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                          <h3 className="text-lg font-medium text-gray-700 mb-2">
                            No messages yet
                          </h3>
                          <p className="text-gray-500">
                            Start the conversation by sending a message below!
                          </p>
                        </div>
                      ) : (
                        <AnimatePresence>
                          {currentRoomMessages.map((message) => (
                            <motion.div
                              key={message.id}
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -20 }}
                              layout
                              className="flex flex-col"
                            >
                              <div className={`flex ${getMessageBubbleClass(message.sender).includes('ml-auto') ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${getMessageBubbleClass(message.sender)}`}>
                                  <p className="text-sm whitespace-pre-wrap break-words">
                                    {message.content}
                                  </p>
                                </div>
                              </div>
                              <div className={`flex items-center gap-2 mt-1 text-xs text-gray-500 ${getMessageBubbleClass(message.sender).includes('ml-auto') ? 'justify-end' : 'justify-start'}`}>
                                <span className="font-medium">{message.sender}</span>
                                <span>•</span>
                                <span>{formatMessageTime(message.timestamp)}</span>
                                {message.sender === self?.alias && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-4 w-4 p-0 text-red-600 hover:text-red-700"
                                    onClick={() => deleteMessage(message.id)}
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                )}
                              </div>
                            </motion.div>
                          ))}
                        </AnimatePresence>
                      )}
                      
                      {/* Typing Indicator */}
                      {typingUsers.size > 0 && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="flex items-center gap-2 text-sm text-gray-500"
                        >
                          <div className="flex space-x-1">
                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                          </div>
                          <span>{Array.from(typingUsers).join(', ')} typing...</span>
                        </motion.div>
                      )}
                      
                      <div ref={messagesEndRef} />
                    </div>

                    {/* Message Input */}
                    <div className="p-4 border-t border-gray-200">
                      <div className="flex gap-2">
                        <Textarea
                          value={newMessage}
                          onChange={(e) => handleTyping(e.target.value)}
                          placeholder="Type your message..."
                          className="flex-1 min-h-[40px] max-h-32 resize-none"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault()
                              handleSendMessage()
                            }
                          }}
                        />
                        <Button
                          onClick={handleSendMessage}
                          disabled={!newMessage.trim()}
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          <Send className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                </>
              ) : (
                <Card className="flex-1 flex items-center justify-center">
                  <div className="text-center py-12">
                    <MessageCircle className="h-16 w-16 text-gray-300 mx-auto mb-6" />
                    <h3 className="text-xl font-semibold text-gray-700 mb-3">
                      Welcome to Peer Chat
                    </h3>
                    <p className="text-gray-500 mb-6 max-w-md mx-auto">
                      Click Find a Peer to be matched in real time. Your alias and avatar are generated automatically.
                    </p>
                    <Button onClick={findPeer} className="bg-blue-600 hover:bg-blue-700" disabled={status === 'matching'}>
                      Find a Peer
                    </Button>
                  </div>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>
    </GlobalLayout>
  )
}
