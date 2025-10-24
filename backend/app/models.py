from sqlmodel import SQLModel, Field, Relationship
from typing import Optional, List
from datetime import datetime
from enum import Enum

class UserRole(str, Enum):
    USER = "user"
    ADMIN = "admin"
    MODERATOR = "moderator"

class PostCategory(str, Enum):
    GENERAL = "general"
    MOTIVATION = "motivation"
    VENT = "vent"
    DAILY_WINS = "daily-wins"
    ADVICE = "advice"
    STUDY = "study"
    MENTAL_HEALTH = "mental-health"
    CREATIVE = "creative"

class ReactionKind(str, Enum):
    LIKE = "like"
    LOVE = "love"
    SUPPORT = "support"
    UNDERSTAND = "understand"

# User Model
class User(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    alias: str = Field(index=True, unique=True)
    avatar: str
    email: Optional[str] = Field(default=None, unique=True)
    password_hash: Optional[str] = Field(default=None)
    role: UserRole = Field(default=UserRole.USER)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    last_active: Optional[datetime] = Field(default=None)
    is_active: bool = Field(default=True)
    email_verified: bool = Field(default=False)
    
    # Relationships
    posts: List["Post"] = Relationship(back_populates="author")
    journal_entries: List["JournalEntry"] = Relationship(back_populates="author")
    chat_messages: List["ChatMessage"] = Relationship(back_populates="author")
    reactions: List["PostReaction"] = Relationship(back_populates="user")

# Post Model
class Post(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    content: str
    category: PostCategory = Field(default=PostCategory.GENERAL)
    tags: str = Field(default="[]")
    likes: int = Field(default=0)
    reactions: str = Field(default="{}")
    author_id: int = Field(foreign_key="user.id")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: Optional[datetime] = Field(default=None)
    is_deleted: bool = Field(default=False)
    
    # Relationships
    author: Optional[User] = Relationship(back_populates="posts")
    reactions_list: List["PostReaction"] = Relationship(back_populates="post")

# Post Reactions
class PostReaction(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    post_id: int = Field(foreign_key="post.id")
    user_id: int = Field(foreign_key="user.id")
    reaction_type: ReactionKind
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    # Relationships
    post: Post = Relationship(back_populates="reactions_list")
    user: User = Relationship(back_populates="reactions")

# Journal Entry Model
class JournalEntry(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    title: str
    content: str
    mood: Optional[str] = Field(default=None)
    author_id: int = Field(foreign_key="user.id")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: Optional[datetime] = Field(default=None)
    is_deleted: bool = Field(default=False)
    
    # Relationships
    author: Optional[User] = Relationship(back_populates="journal_entries")

# Chat Message Model
class ChatMessage(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    content: str
    sender: str  # "user" or "ai"
    author_id: Optional[int] = Field(default=None, foreign_key="user.id")
    room_id: Optional[str] = Field(default=None, index=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    is_deleted: bool = Field(default=False)
    
    # Relationships
    author: Optional[User] = Relationship(back_populates="chat_messages")

# Assessment Model
class Assessment(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    
    # Introversion scores (1-5 scale)
    drained_after_social: int = Field(ge=1, le=5)
    prefer_one_on_one: int = Field(ge=1, le=5)
    think_before_speaking: int = Field(ge=1, le=5)
    enjoy_alone_time: int = Field(ge=1, le=5)
    avoid_center_attention: int = Field(ge=1, le=5)
    need_time_to_process: int = Field(ge=1, le=5)
    
    # Mood/Anxiety scores (0-3 scale)
    nervous_anxious: int = Field(ge=0, le=3)
    hard_to_control_worry: int = Field(ge=0, le=3)
    little_interest: int = Field(ge=0, le=3)
    down_depressed: int = Field(ge=0, le=3)
    
    # Additional data
    interests: str = Field(default="[]")
    current_mood: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    # Relationships
    user: Optional[User] = Relationship()

# Chat Room Model
class ChatRoom(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    room_id: str = Field(unique=True, index=True)
    user1_id: int = Field(foreign_key="user.id")
    user2_id: int = Field(foreign_key="user.id")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    last_activity: datetime = Field(default_factory=datetime.utcnow)
    is_active: bool = Field(default=True)
    
    # Relationships
    user1: Optional[User] = Relationship()
    user2: Optional[User] = Relationship()
