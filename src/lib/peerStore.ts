import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface Message {
  id: string
  roomId: string
  sender: string
  content: string
  timestamp: Date
  isTyping?: boolean
}

export interface Room {
  id: string
  name: string
  description?: string
  createdAt: Date
  memberCount: number
  isActive: boolean
}

export type PeerStatus = 'disconnected' | 'lobby' | 'matching' | 'in_room'

export interface PeerInfo {
  userId: string
  alias: string
  avatar: string
}

interface PeerStore {
  rooms: Room[]
  messages: Message[]
  currentRoomId: string | null
  typingUsers: Set<string>
  status: PeerStatus
  self?: PeerInfo
  peer?: PeerInfo
  ws?: WebSocket | null
  interest?: string | null
  
  // Room management
  createRoom: (name: string, description?: string) => void
  joinRoom: (roomId: string) => void
  leaveRoom: () => void
  deleteRoom: (roomId: string) => void
  
  // Message management
  sendMessage: (content: string) => void
  deleteMessage: (messageId: string) => void
  
  // Typing indicators
  startTyping: () => void
  stopTyping: () => void
  
  // Demo data
  seedDemoRooms: () => void

  // WebSocket peer chat
  initSession: () => void
  connect: () => void
  findPeer: () => void
  sendPeerMessage: (content: string) => void
  leavePeerRoom: () => void
  disconnect: () => void
  setInterest: (interest: string | null) => void
}

export const usePeerStore = create<PeerStore>()(
  persist(
    (set, get) => ({
      rooms: [],
      messages: [],
      currentRoomId: null,
      typingUsers: new Set(),
      status: 'lobby',
      self: undefined,
      peer: undefined,
      ws: undefined,
      interest: null,
      
      createRoom: (name: string, description?: string) => {
        const newRoom: Room = {
          id: crypto.randomUUID(),
          name,
          description,
          createdAt: new Date(),
          memberCount: 1,
          isActive: true
        }
        
        set((state) => ({
          rooms: [newRoom, ...state.rooms]
        }))
      },
      
      joinRoom: (roomId: string) => {
        set((state) => {
          const updatedRooms = state.rooms.map(room =>
            room.id === roomId
              ? { ...room, memberCount: room.memberCount + 1, isActive: true }
              : room
          )
          
          return {
            rooms: updatedRooms,
            currentRoomId: roomId
          }
        })
      },
      
      leaveRoom: () => {
        set((state) => {
          const updatedRooms = state.rooms.map(room =>
            room.id === state.currentRoomId
              ? { ...room, memberCount: Math.max(0, room.memberCount - 1) }
              : room
          )
          
          return {
            rooms: updatedRooms,
            currentRoomId: null
          }
        })
      },
      
      deleteRoom: (roomId: string) => {
        set((state) => ({
          rooms: state.rooms.filter(room => room.id !== roomId),
          messages: state.messages.filter(message => message.roomId !== roomId),
          currentRoomId: state.currentRoomId === roomId ? null : state.currentRoomId
        }))
      },
      
      sendMessage: (content: string) => {
        const { currentRoomId } = get()
        if (!currentRoomId) return
        
        const newMessage: Message = {
          id: crypto.randomUUID(),
          roomId: currentRoomId,
          sender: "Anonymous", // TODO: Get from user context
          content,
          timestamp: new Date()
        }
        
        set((state) => ({
          messages: [...state.messages, newMessage]
        }))
      },
      
      deleteMessage: (messageId: string) => {
        set((state) => ({
          messages: state.messages.filter(message => message.id !== messageId)
        }))
      },
      
      startTyping: () => {
        // Simulate typing indicator
        const typingUser = "Anonymous" // TODO: Get from user context
        set((state) => {
          const newTypingUsers = new Set(state.typingUsers)
          newTypingUsers.add(typingUser)
          return { typingUsers: newTypingUsers }
        })
        
        // Auto-stop typing after 3 seconds
        setTimeout(() => {
          set((state) => {
            const newTypingUsers = new Set(state.typingUsers)
            newTypingUsers.delete(typingUser)
            return { typingUsers: newTypingUsers }
          })
        }, 3000)
      },
      
      stopTyping: () => {
        const typingUser = "Anonymous" // TODO: Get from user context
        set((state) => {
          const newTypingUsers = new Set(state.typingUsers)
          newTypingUsers.delete(typingUser)
          return { typingUsers: newTypingUsers }
        })
      },
      
      seedDemoRooms: () => {
        const now = new Date()
        const demoRooms: Room[] = [
          {
            id: crypto.randomUUID(),
            name: "General",
            description: "A safe space for general conversations and introductions",
            createdAt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000), // 1 week ago
            memberCount: 12,
            isActive: true
          },
          {
            id: crypto.randomUUID(),
            name: "Study Buddies",
            description: "Connect with fellow introverts for study sessions and academic support",
            createdAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
            memberCount: 8,
            isActive: true
          },
          {
            id: crypto.randomUUID(),
            name: "Mental Health",
            description: "Supportive space for discussing mental health and wellness",
            createdAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
            memberCount: 15,
            isActive: true
          },
          {
            id: crypto.randomUUID(),
            name: "Creative Corner",
            description: "Share your creative projects and get feedback from the community",
            createdAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
            memberCount: 6,
            isActive: true
          }
        ]
        
        const demoMessages: Message[] = [
          {
            id: crypto.randomUUID(),
            roomId: demoRooms[0].id,
            sender: "Sarah",
            content: "Hey everyone! New to the community. Looking forward to connecting with fellow introverts! 😊",
            timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000) // 2 hours ago
          },
          {
            id: crypto.randomUUID(),
            roomId: demoRooms[0].id,
            sender: "Alex",
            content: "Welcome Sarah! This is a really supportive space. Feel free to share anything on your mind.",
            timestamp: new Date(now.getTime() - 1.5 * 60 * 60 * 1000) // 1.5 hours ago
          },
          {
            id: crypto.randomUUID(),
            roomId: demoRooms[1].id,
            sender: "Maya",
            content: "Anyone up for a virtual study session? I'm working on some coding projects and could use some company!",
            timestamp: new Date(now.getTime() - 3 * 60 * 60 * 1000) // 3 hours ago
          },
          {
            id: crypto.randomUUID(),
            roomId: demoRooms[1].id,
            sender: "Jordan",
            content: "I'd love to join! What time works for you?",
            timestamp: new Date(now.getTime() - 2.5 * 60 * 60 * 1000) // 2.5 hours ago
          },
          {
            id: crypto.randomUUID(),
            roomId: demoRooms[2].id,
            sender: "Riley",
            content: "Having a tough day with anxiety. Just wanted to share that it's okay to not be okay sometimes.",
            timestamp: new Date(now.getTime() - 4 * 60 * 60 * 1000) // 4 hours ago
          },
          {
            id: crypto.randomUUID(),
            roomId: demoRooms[2].id,
            sender: "Taylor",
            content: "Thank you for sharing Riley. You're not alone in this. We're here for you 💙",
            timestamp: new Date(now.getTime() - 3.5 * 60 * 60 * 1000) // 3.5 hours ago
          }
        ]
        
        set({
          rooms: demoRooms,
          messages: demoMessages,
          currentRoomId: null,
          typingUsers: new Set()
        })
      },

      // --- WebSocket peer chat ---
      initSession: () => {
        if (typeof window === 'undefined') return
        const existing = get().self
        if (existing) return
        const userId = crypto.randomUUID()
        set({
          self: { userId, alias: 'Anonymous', avatar: '🙂' },
          status: 'lobby'
        })
      },

      connect: () => {
        if (typeof window === 'undefined') return
        const { self } = get()
        if (!self) return
        // Compute WS base from env or location
        const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'
        const wsBase = apiBase.replace(/^http/i, 'ws')
        const wsUrl = `${wsBase}/ws/${self.userId}`
        try {
          const ws = new WebSocket(wsUrl)
          // Store instance (not persisted)
          set({ ws })
          ws.onopen = () => {
            set({ status: 'lobby' })
          }
          ws.onmessage = (event) => {
            const data = JSON.parse(event.data)
            const type = data.type as string
            if (type === 'connected') {
              const alias = data.alias as string
              const avatar = data.avatar as string
              set((state) => ({ self: state.self ? { ...state.self, alias, avatar } : state.self }))
            } else if (type === 'waiting') {
              set({ status: 'matching' })
            } else if (type === 'peer_found') {
              const roomId = data.room_id as string
              const peerInfo = data.peer as { user_id: string; alias: string; avatar: string }
              set({
                currentRoomId: roomId,
                peer: { userId: peerInfo.user_id, alias: peerInfo.alias, avatar: peerInfo.avatar },
                status: 'in_room'
              })
            } else if (type === 'message') {
              const msg: Message = {
                id: data.message_id,
                roomId: get().currentRoomId || data.room_id || 'unknown',
                sender: data.alias,
                content: data.content,
                timestamp: new Date(data.timestamp)
              }
              set((state) => ({ messages: [...state.messages, msg] }))
            } else if (type === 'room_messages') {
              const msgs = (data.messages as any[]).map((m) => ({
                id: m.message_id,
                roomId: m.room_id || get().currentRoomId || 'unknown',
                sender: m.alias,
                content: m.content,
                timestamp: new Date(m.timestamp)
              })) as Message[]
              set((state) => ({ messages: [...state.messages, ...msgs] }))
            } else if (type === 'user_left') {
              set({ peer: undefined, status: 'lobby', currentRoomId: null })
            } else if (type === 'left_room') {
              set({ peer: undefined, status: 'lobby', currentRoomId: null })
            }
          }
          ws.onclose = () => {
            set({ ws: null, status: 'disconnected', peer: undefined, currentRoomId: null })
          }
          ws.onerror = () => {
            // keep state; allow retry
          }
        } catch (e) {
          // noop
        }
      },

      findPeer: () => {
        const { ws } = get()
        if (!ws || ws.readyState !== WebSocket.OPEN) return
        set({ status: 'matching' })
        ws.send(JSON.stringify({ type: 'find_peer' }))
      },

      sendPeerMessage: (content: string) => {
        const { ws, currentRoomId, self } = get()
        if (!ws || ws.readyState !== WebSocket.OPEN || !currentRoomId || !self) return
        ws.send(JSON.stringify({ type: 'send_message', content }))
        // Optimistically append
        const msg: Message = {
          id: crypto.randomUUID(),
          roomId: currentRoomId,
          sender: self.alias,
          content,
          timestamp: new Date()
        }
        set((state) => ({ messages: [...state.messages, msg] }))
      },

      leavePeerRoom: () => {
        const { ws } = get()
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'leave_room' }))
        }
        set({ status: 'lobby', currentRoomId: null, peer: undefined })
      },

      disconnect: () => {
        const { ws } = get()
        try { ws?.close() } catch {}
        set({ ws: null, status: 'disconnected', peer: undefined, currentRoomId: null })
      },

      setInterest: (interest: string | null) => {
        set({ interest })
      }
    }),
    {
      name: 'peer-storage',
      partialize: (state) => ({ 
        rooms: state.rooms, 
        messages: state.messages,
        currentRoomId: state.currentRoomId,
        typingUsers: Array.from(state.typingUsers), // Convert Set to Array for serialization
        status: state.status,
        self: state.self,
        peer: state.peer,
        interest: state.interest
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          // Convert dates back to Date objects
          state.rooms = state.rooms.map(room => ({
            ...room,
            createdAt: new Date(room.createdAt)
          }))
          
          state.messages = state.messages.map(message => ({
            ...message,
            timestamp: new Date(message.timestamp)
          }))
          
          // Convert typingUsers array back to Set
          state.typingUsers = new Set(state.typingUsers as string[])
        }
      }
    }
  )
)

