from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from typing import Dict, List, Set
import json
import uuid
import random
import asyncio
from datetime import datetime

app = FastAPI()

# Store active connections and rooms
class ConnectionManager:
    def __init__(self):
        # Store WebSocket connections by user_id
        self.active_connections: Dict[str, WebSocket] = {}
        # Store user info by user_id
        self.user_info: Dict[str, dict] = {}
        # Store room assignments by user_id
        self.user_rooms: Dict[str, str] = {}
        # Store room members by room_id
        self.room_members: Dict[str, Set[str]] = {}
        # Store messages by room_id
        self.room_messages: Dict[str, List[dict]] = {}
        # Store waiting users for random matching
        self.waiting_users: Set[str] = set()

    async def connect(self, websocket: WebSocket, user_id: str, alias: str, avatar: str):
        await websocket.accept()
        self.active_connections[user_id] = websocket
        self.user_info[user_id] = {
            "alias": alias,
            "avatar": avatar,
            "connected_at": datetime.now().isoformat()
        }
        
        # Send welcome message
        await self.send_personal_message({
            "type": "connected",
            "message": f"Welcome {alias}! You're now connected to QuietCircle Peer Chat.",
            "user_id": user_id,
            "alias": alias,
            "avatar": avatar
        }, user_id)

    def disconnect(self, user_id: str):
        if user_id in self.active_connections:
            del self.active_connections[user_id]
        
        if user_id in self.user_info:
            del self.user_info[user_id]
        
        # Remove from waiting list
        self.waiting_users.discard(user_id)
        
        # Leave current room
        if user_id in self.user_rooms:
            room_id = self.user_rooms[user_id]
            self.room_members[room_id].discard(user_id)
            del self.user_rooms[user_id]
            
            # Notify room members
            asyncio.create_task(self.broadcast_to_room({
                "type": "user_left",
                "user_id": user_id,
                "message": f"{self.user_info.get(user_id, {}).get('alias', 'Someone')} left the chat"
            }, room_id, exclude_user=user_id))

    async def send_personal_message(self, message: dict, user_id: str):
        if user_id in self.active_connections:
            try:
                await self.active_connections[user_id].send_text(json.dumps(message))
            except:
                # Connection closed, clean up
                self.disconnect(user_id)

    async def broadcast_to_room(self, message: dict, room_id: str, exclude_user: str = None):
        if room_id in self.room_members:
            for user_id in self.room_members[room_id]:
                if user_id != exclude_user:
                    await self.send_personal_message(message, user_id)

    async def find_random_peer(self, user_id: str):
        """Find a random peer or create a new room"""
        if user_id in self.waiting_users:
            return {"type": "error", "message": "You're already waiting for a peer"}
        
        # Add to waiting list
        self.waiting_users.add(user_id)
        
        # Look for another waiting user
        waiting_list = list(self.waiting_users - {user_id})
        
        if waiting_list:
            # Found a peer! Create a room
            peer_id = random.choice(waiting_list)
            room_id = str(uuid.uuid4())
            
            # Remove both from waiting list
            self.waiting_users.discard(user_id)
            self.waiting_users.discard(peer_id)
            
            # Create room
            self.room_members[room_id] = {user_id, peer_id}
            self.user_rooms[user_id] = room_id
            self.user_rooms[peer_id] = room_id
            self.room_messages[room_id] = []
            
            # Notify both users
            user_info = self.user_info[user_id]
            peer_info = self.user_info[peer_id]
            
            await self.send_personal_message({
                "type": "peer_found",
                "room_id": room_id,
                "peer": {
                    "user_id": peer_id,
                    "alias": peer_info["alias"],
                    "avatar": peer_info["avatar"]
                },
                "message": f"You've been matched with {peer_info['alias']}!"
            }, user_id)
            
            await self.send_personal_message({
                "type": "peer_found",
                "room_id": room_id,
                "peer": {
                    "user_id": user_id,
                    "alias": user_info["alias"],
                    "avatar": user_info["avatar"]
                },
                "message": f"You've been matched with {user_info['alias']}!"
            }, peer_id)
            
            return {"type": "success", "message": "Peer found!"}
        else:
            # No peers available, keep waiting
            await self.send_personal_message({
                "type": "waiting",
                "message": "Looking for a peer... You'll be notified when someone joins!"
            }, user_id)
            return {"type": "waiting", "message": "Waiting for a peer"}

    async def send_message(self, user_id: str, content: str):
        if user_id not in self.user_rooms:
            return {"type": "error", "message": "You're not in a room"}
        
        room_id = self.user_rooms[user_id]
        user_info = self.user_info[user_id]
        
        message = {
            "type": "message",
            "message_id": str(uuid.uuid4()),
            "user_id": user_id,
            "alias": user_info["alias"],
            "avatar": user_info["avatar"],
            "content": content,
            "timestamp": datetime.now().isoformat()
        }
        
        # Store message
        self.room_messages[room_id].append(message)
        
        # Broadcast to room
        await self.broadcast_to_room(message, room_id)
        
        return {"type": "success", "message": "Message sent"}

    async def leave_room(self, user_id: str):
        if user_id not in self.user_rooms:
            return {"type": "error", "message": "You're not in a room"}
        
        room_id = self.user_rooms[user_id]
        user_info = self.user_info[user_id]
        
        # Remove from room
        self.room_members[room_id].discard(user_id)
        del self.user_rooms[user_id]
        
        # Notify other users in room
        await self.broadcast_to_room({
            "type": "user_left",
            "user_id": user_id,
            "message": f"{user_info['alias']} left the chat"
        }, room_id, exclude_user=user_id)
        
        # Clean up empty rooms
        if not self.room_members[room_id]:
            del self.room_members[room_id]
            if room_id in self.room_messages:
                del self.room_messages[room_id]
        
        await self.send_personal_message({
            "type": "left_room",
            "message": "You've left the chat room"
        }, user_id)
        
        return {"type": "success", "message": "Left room"}

    def get_room_messages(self, room_id: str):
        return self.room_messages.get(room_id, [])

manager = ConnectionManager()

@app.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str):
    # Generate anonymous alias and avatar
    aliases = ["QuietFox", "SilentOwl", "CalmBear", "PeacefulDeer", "GentleWolf", "SereneCat", "TranquilBird", "MysticFox"]
    avatars = ["🦊", "🦉", "🐻", "🦌", "🐺", "🐱", "🐦", "🦊"]
    
    alias = f"{random.choice(aliases)}{random.randint(100, 999)}"
    avatar = random.choice(avatars)
    
    await manager.connect(websocket, user_id, alias, avatar)
    
    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            
            if message["type"] == "find_peer":
                result = await manager.find_random_peer(user_id)
                await manager.send_personal_message(result, user_id)
            
            elif message["type"] == "send_message":
                result = await manager.send_message(user_id, message["content"])
                await manager.send_personal_message(result, user_id)
            
            elif message["type"] == "leave_room":
                result = await manager.leave_room(user_id)
                await manager.send_personal_message(result, user_id)
            
            elif message["type"] == "get_messages":
                if user_id in manager.user_rooms:
                    room_id = manager.user_rooms[user_id]
                    messages = manager.get_room_messages(room_id)
                    await manager.send_personal_message({
                        "type": "room_messages",
                        "messages": messages
                    }, user_id)
    
    except WebSocketDisconnect:
        manager.disconnect(user_id)

# Health check endpoint
@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "active_connections": len(manager.active_connections),
        "waiting_users": len(manager.waiting_users),
        "active_rooms": len(manager.room_members)
    }




