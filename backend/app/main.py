# app/main.py
from fastapi import FastAPI, HTTPException, Depends, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
from pathlib import Path
import os
import json
import uuid
import random
import asyncio

# ---- Load .env (backend/.env) ----
try:
    from dotenv import load_dotenv
    load_dotenv(dotenv_path=Path(__file__).resolve().parent.parent / ".env")
except Exception:
    # dotenv is optional; we still allow manual $env:... export
    pass

# ---- Import our modules ----
from app.database import create_db_and_tables, get_session
from app.models import User, Post, JournalEntry, ChatMessage, Assessment, PostCategory, ReactionKind
from app.services import UserService, PostService, JournalService, ChatService, AssessmentService
from app.auth import AuthService, get_current_user, get_current_user_optional
from sqlmodel import Session

# ---- Gemini setup (optional) ----
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
gemini_available = False
model = None
if GEMINI_API_KEY:
    try:
        import google.generativeai as genai
        genai.configure(api_key=GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")
        gemini_available = True
    except Exception as e:
        # If the package is missing or init fails, keep running in mock mode
        print("Gemini init error -> running in mock mode:", str(e))

# ---- FastAPI app ----
app = FastAPI(
    title="QuietCircle API",
    description="Backend API for QuietCircle - A safe space for introverts",
    version="1.0.0",
)

# CORS (Next.js local dev)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---- Initialize database ----
@app.on_event("startup")
async def startup_event():
    create_db_and_tables()
    print("Database initialized successfully!")

# ---- WebSocket Connection Manager ----
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
        self.user_info: Dict[str, dict] = {}
        self.user_rooms: Dict[str, str] = {}
        self.room_members: Dict[str, set] = {}
        self.waiting_users: set = set()

    async def connect(self, websocket: WebSocket, user_id: str, alias: str, avatar: str):
        await websocket.accept()
        self.active_connections[user_id] = websocket
        self.user_info[user_id] = {
            "alias": alias,
            "avatar": avatar,
            "connected_at": datetime.now().isoformat()
        }
        
        # Update user activity in database
        try:
            UserService.update_user_activity(int(user_id))
        except:
            pass  # User might not exist in DB yet
        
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
        self.waiting_users.discard(user_id)
        
        if user_id in self.user_rooms:
            room_id = self.user_rooms[user_id]
            self.room_members[room_id].discard(user_id)
            del self.user_rooms[user_id]
            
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
                self.disconnect(user_id)

    async def broadcast_to_room(self, message: dict, room_id: str, exclude_user: str = None):
        if room_id in self.room_members:
            for user_id in self.room_members[room_id]:
                if user_id != exclude_user:
                    await self.send_personal_message(message, user_id)

    async def find_random_peer(self, user_id: str):
        if user_id in self.waiting_users:
            return {"type": "error", "message": "You're already waiting for a peer"}
        
        self.waiting_users.add(user_id)
        waiting_list = list(self.waiting_users - {user_id})
        
        if waiting_list:
            peer_id = random.choice(waiting_list)
            room_id = str(uuid.uuid4())
            
            self.waiting_users.discard(user_id)
            self.waiting_users.discard(peer_id)
            
            self.room_members[room_id] = {user_id, peer_id}
            self.user_rooms[user_id] = room_id
            self.user_rooms[peer_id] = room_id
            
            # Create room in database
            try:
                ChatService.create_chat_room(int(user_id), int(peer_id))
            except:
                pass  # Continue even if DB fails
            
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
        
        # Save to database
        try:
            ChatService.save_message(content, "user", int(user_id), room_id)
        except:
            pass  # Continue even if DB fails
        
        await self.broadcast_to_room(message, room_id)
        return {"type": "success", "message": "Message sent"}

    async def leave_room(self, user_id: str):
        if user_id not in self.user_rooms:
            return {"type": "error", "message": "You're not in a room"}
        
        room_id = self.user_rooms[user_id]
        user_info = self.user_info[user_id]
        
        self.room_members[room_id].discard(user_id)
        del self.user_rooms[user_id]
        
        await self.broadcast_to_room({
            "type": "user_left",
            "user_id": user_id,
            "message": f"{user_info['alias']} left the chat"
        }, room_id, exclude_user=user_id)
        
        if not self.room_members[room_id]:
            del self.room_members[room_id]
        
        await self.send_personal_message({
            "type": "left_room",
            "message": "You've left the chat room"
        }, user_id)
        
        return {"type": "success", "message": "Left room"}

manager = ConnectionManager()

# ---------- Pydantic Models ----------
class ChatMessageRequest(BaseModel):
    role: str            # "user" | "assistant"
    content: str

class ChatRequest(BaseModel):
    message: str
    history: List[ChatMessageRequest] = []

class ChatResponse(BaseModel):
    reply: str
    model: str

class JournalEntryIn(BaseModel):
    title: str
    content: str
    mood: Optional[str] = None

class JournalEntryOut(BaseModel):
    id: int
    title: str
    content: str
    mood: Optional[str]
    created_at: str
    updated_at: Optional[str]

class PostCreate(BaseModel):
    content: str
    category: PostCategory = PostCategory.GENERAL
    tags: List[str] = []

class PostOut(BaseModel):
    id: int
    content: str
    category: PostCategory
    tags: List[str]
    likes: int
    reactions: Dict[str, int]
    author_id: int
    created_at: str

class AssessmentData(BaseModel):
    # Introversion scores (1-5)
    drained_after_social: int
    prefer_one_on_one: int
    think_before_speaking: int
    enjoy_alone_time: int
    avoid_center_attention: int
    need_time_to_process: int
    
    # Mood/Anxiety scores (0-3)
    nervous_anxious: int
    hard_to_control_worry: int
    little_interest: int
    down_depressed: int
    
    # Additional data
    interests: List[str] = []
    current_mood: str

class UserCreate(BaseModel):
    alias: str
    avatar: str
    email: Optional[str] = None

class UserRegister(BaseModel):
    email: str
    password: str
    alias: str
    avatar: str

class UserLogin(BaseModel):
    email: str
    password: str

class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"

class TokenRefresh(BaseModel):
    refresh_token: str

class PasswordChange(BaseModel):
    old_password: str
    new_password: str

# ---------- Routes ----------
@app.get("/")
async def root():
    return {"message": "QuietCircle API is running", "gemini": gemini_available}

@app.get("/health")
async def health():
    return {
        "status": "healthy", 
        "gemini": gemini_available,
        "active_connections": len(manager.active_connections),
        "waiting_users": len(manager.waiting_users),
        "active_rooms": len(manager.room_members)
    }

# ---- Authentication ----
@app.post("/auth/register", response_model=Token)
async def register(user_data: UserRegister, session: Session = Depends(get_session)):
    """Register a new user"""
    try:
        user = AuthService.create_user(
            session, 
            user_data.email, 
            user_data.password, 
            user_data.alias, 
            user_data.avatar
        )
        
        # Create tokens
        access_token = AuthService.create_access_token(data={"sub": str(user.id)})
        refresh_token = AuthService.create_refresh_token(data={"sub": str(user.id)})
        
        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/auth/login", response_model=Token)
async def login(login_data: UserLogin, session: Session = Depends(get_session)):
    """Login user"""
    user = AuthService.authenticate_user(session, login_data.email, login_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Update last active
    user.last_active = datetime.utcnow()
    session.commit()
    
    # Create tokens
    access_token = AuthService.create_access_token(data={"sub": str(user.id)})
    refresh_token = AuthService.create_refresh_token(data={"sub": str(user.id)})
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer"
    }

@app.post("/auth/refresh", response_model=Token)
async def refresh_token(token_data: TokenRefresh):
    """Refresh access token"""
    try:
        payload = AuthService.verify_token(token_data.refresh_token)
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        # Create new tokens
        access_token = AuthService.create_access_token(data={"sub": user_id})
        refresh_token = AuthService.create_refresh_token(data={"sub": user_id})
        
        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer"
        }
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

@app.get("/auth/me", response_model=dict)
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    """Get current user information"""
    return {
        "id": current_user.id,
        "alias": current_user.alias,
        "avatar": current_user.avatar,
        "email": current_user.email,
        "role": current_user.role,
        "created_at": current_user.created_at.isoformat(),
        "last_active": current_user.last_active.isoformat() if current_user.last_active else None,
        "email_verified": current_user.email_verified
    }

@app.put("/auth/change-password")
async def change_password(
    password_data: PasswordChange,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Change user password"""
    success = AuthService.update_user_password(
        session, 
        current_user.id, 
        password_data.old_password, 
        password_data.new_password
    )
    
    if not success:
        raise HTTPException(status_code=400, detail="Invalid old password")
    
    return {"message": "Password changed successfully"}

# ---- User Management ----
@app.post("/users", response_model=dict)
async def create_user(user_data: UserCreate):
    """Create a new user (anonymous)"""
    try:
        user = UserService.create_user(user_data.alias, user_data.avatar, user_data.email)
        return {"id": user.id, "alias": user.alias, "avatar": user.avatar}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/users/{user_id}", response_model=dict)
async def get_user(user_id: int):
    """Get user by ID"""
    user = UserService.get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {"id": user.id, "alias": user.alias, "avatar": user.avatar}

# ---- AI Chat ----
@app.post("/ai/chat", response_model=ChatResponse)
async def ai_chat(req: ChatRequest):
    """Chat with AI companion"""
    # Convert history to Gemini format
    history = [{"role": m.role, "parts": [m.content]} for m in req.history]

    # If Gemini is available, use it
    if gemini_available and model is not None:
        try:
            resp = model.generate_content(
                contents=history + [{"role": "user", "parts": [req.message]}]
            )
            text = (resp.text or "").strip()
            if not text:
                text = "I'm here with you. Tell me a bit more about what's on your mind."
            return ChatResponse(reply=text, model="gemini-1.5-flash")
        except Exception as e:
            print("Gemini error:", str(e))
            return ChatResponse(
                reply="I'm sorry, I'm having trouble connecting right now. Please try again in a moment.",
                model="fallback",
            )

    # Mock / fallback responses
    fallback_lines = [
        "I hear you. Tell me more about how you're feeling.",
        "You're not alone in this. What would feel supportive right now?",
        "That sounds tough. What happened?",
        "Thanks for opening up. I'm here to listen.",
        "I understand that can be really difficult. How are you coping with it?",
        "Your feelings are valid. What would help you feel better right now?",
        "It takes courage to share that. I'm here to support you.",
        "That sounds really challenging. What's been the hardest part?"
    ]
    idx = abs(hash(req.message)) % len(fallback_lines)
    return ChatResponse(reply=fallback_lines[idx], model="mock")

# ---- Journal Management ----
@app.get("/journal/{user_id}", response_model=List[JournalEntryOut])
async def get_user_journal(user_id: int, limit: int = 50, offset: int = 0):
    """Get user's journal entries"""
    entries = JournalService.get_user_entries(user_id, limit, offset)
    return [
        JournalEntryOut(
            id=entry.id,
            title=entry.title,
            content=entry.content,
            mood=entry.mood,
            created_at=entry.created_at.isoformat(),
            updated_at=entry.updated_at.isoformat() if entry.updated_at else None
        )
        for entry in entries
    ]

@app.post("/journal/{user_id}", response_model=JournalEntryOut, status_code=201)
async def create_journal_entry(user_id: int, entry_data: JournalEntryIn):
    """Create a new journal entry"""
    entry = JournalService.create_entry(
        entry_data.title, 
        entry_data.content, 
        user_id, 
        entry_data.mood
    )
    return JournalEntryOut(
        id=entry.id,
        title=entry.title,
        content=entry.content,
        mood=entry.mood,
        created_at=entry.created_at.isoformat(),
        updated_at=entry.updated_at.isoformat() if entry.updated_at else None
    )

@app.put("/journal/{user_id}/{entry_id}", response_model=JournalEntryOut)
async def update_journal_entry(user_id: int, entry_id: int, entry_data: JournalEntryIn):
    """Update a journal entry"""
    success = JournalService.update_entry(
        entry_id, user_id, entry_data.title, entry_data.content, entry_data.mood
    )
    if not success:
        raise HTTPException(status_code=404, detail="Entry not found")

    # Return updated entry
    entry = JournalService.get_user_entries(user_id, 1, 0)[0]
    return JournalEntryOut(
        id=entry.id,
        title=entry.title,
        content=entry.content,
        mood=entry.mood,
        created_at=entry.created_at.isoformat(),
        updated_at=entry.updated_at.isoformat() if entry.updated_at else None
    )

@app.delete("/journal/{user_id}/{entry_id}", status_code=204)
async def delete_journal_entry(user_id: int, entry_id: int):
    """Delete a journal entry"""
    success = JournalService.delete_entry(entry_id, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Entry not found")

# ---- Community Posts ----
@app.get("/posts", response_model=List[PostOut])
async def get_posts(category: Optional[PostCategory] = None, limit: int = 50, offset: int = 0):
    """Get community posts"""
    posts = PostService.get_posts(limit, offset, category)
    return [
        PostOut(
            id=post.id,
            content=post.content,
            category=post.category,
            tags=post.tags,
            likes=post.likes,
            reactions=post.reactions,
            author_id=post.author_id,
            created_at=post.created_at.isoformat()
        )
        for post in posts
    ]

@app.get("/posts/trending", response_model=List[PostOut])
async def get_trending_posts(limit: int = 20):
    """Get trending posts"""
    posts = PostService.get_trending_posts(limit)
    return [
        PostOut(
            id=post.id,
            content=post.content,
            category=post.category,
            tags=post.tags,
            likes=post.likes,
            reactions=post.reactions,
            author_id=post.author_id,
            created_at=post.created_at.isoformat()
        )
        for post in posts
    ]

@app.post("/posts/{user_id}", response_model=PostOut, status_code=201)
async def create_post(user_id: int, post_data: PostCreate):
    """Create a new post"""
    post = PostService.create_post(
        post_data.content, 
        user_id, 
        post_data.category, 
        post_data.tags
    )
    return PostOut(
        id=post.id,
        content=post.content,
        category=post.category,
        tags=post.tags,
        likes=post.likes,
        reactions=post.reactions,
        author_id=post.author_id,
        created_at=post.created_at.isoformat()
    )

@app.post("/posts/{post_id}/react/{user_id}")
async def react_to_post(post_id: int, user_id: int, reaction_type: ReactionKind):
    """Add reaction to a post"""
    PostService.add_reaction(post_id, user_id, reaction_type)
    return {"message": "Reaction added"}

@app.delete("/posts/{post_id}/{user_id}", status_code=204)
async def delete_post(post_id: int, user_id: int):
    """Delete a post"""
    success = PostService.delete_post(post_id, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Post not found")

# ---- Assessment ----
@app.post("/assessment/{user_id}", response_model=dict)
async def save_assessment(user_id: int, assessment_data: AssessmentData):
    """Save user assessment"""
    assessment = AssessmentService.save_assessment(user_id, assessment_data.dict())
    return {
        "id": assessment.id,
        "introversion_score": AssessmentService.calculate_introversion_score(assessment),
        "mood_category": AssessmentService.calculate_mood_category(assessment)
    }

@app.get("/assessment/{user_id}", response_model=dict)
async def get_assessment(user_id: int):
    """Get user's latest assessment"""
    assessment = AssessmentService.get_user_assessment(user_id)
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")
    
    return {
        "id": assessment.id,
        "introversion_score": AssessmentService.calculate_introversion_score(assessment),
        "mood_category": AssessmentService.calculate_mood_category(assessment),
        "interests": assessment.interests,
        "current_mood": assessment.current_mood,
        "created_at": assessment.created_at.isoformat()
    }

# ---- AI Journal Summary ----
@app.post("/ai/journal-summary")
async def journal_summary(request: dict):
    """Generate AI summary of journal entries"""
    entries = request.get("entries", [])
    
    if not entries:
        return {"summary": "No entries to summarize."}
    
    # If Gemini is available, use it for journal analysis
    if gemini_available and model is not None:
        try:
            # Create a prompt for journal analysis
            journal_text = "\n\n".join([
                f"Entry {i+1} ({entry.get('date', 'Unknown date')}): {entry.get('content', '')}"
                for i, entry in enumerate(entries[:10])  # Limit to last 10 entries
            ])
            
            prompt = f"""
            Please analyze these journal entries and provide a compassionate, supportive summary. 
            Focus on patterns, emotional themes, and positive insights. Be encouraging and empathetic.
            
            Journal entries:
            {journal_text}
            
            Please provide:
            1. A brief emotional summary
            2. Notable patterns or themes
            3. Positive insights or growth
            4. Gentle encouragement
            """
            
            response = model.generate_content(prompt)
            return {"summary": response.text.strip()}
        except Exception as e:
            print("Gemini journal analysis error:", str(e))
    
    # Fallback summary
    total_entries = len(entries)
    recent_entries = entries[:5]
    
    # Simple pattern analysis
    mood_counts = {}
    for entry in recent_entries:
        mood = entry.get('mood', 'neutral')
        mood_counts[mood] = mood_counts.get(mood, 0) + 1
    
    most_common_mood = max(mood_counts.items(), key=lambda x: x[1])[0] if mood_counts else "neutral"
    
    summary = f"""
    You've written {total_entries} journal entries. Your recent entries show a {most_common_mood} mood pattern.
    
    Journaling is a powerful tool for self-reflection and emotional processing. 
    Your commitment to writing shows self-awareness and a desire for growth.
    
    Keep up the great work! Your thoughts and feelings are valid and important.
    """
    
    return {"summary": summary.strip()}

# ---- WebSocket for Peer Chat ----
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
                    # Get messages from database
                    try:
                        messages = ChatService.get_room_messages(room_id)
                        await manager.send_personal_message({
                            "type": "room_messages",
                            "messages": [
                                {
                                    "id": msg.id,
                                    "content": msg.content,
                                    "sender": msg.sender,
                                    "timestamp": msg.created_at.isoformat()
                                }
                                for msg in messages
                            ]
                        }, user_id)
                    except:
                        await manager.send_personal_message({
                            "type": "room_messages",
                            "messages": []
                        }, user_id)
    
    except WebSocketDisconnect:
        manager.disconnect(user_id)