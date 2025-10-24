
from sqlmodel import Session, select, and_, or_
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
from app.models import (
    User, Post, JournalEntry, ChatMessage, Assessment, 
    ChatRoom, PostReaction, UserRole, PostCategory, ReactionKind
)
from app.database import get_session_sync
import uuid

class UserService:
    @staticmethod
    def create_user(alias: str, avatar: str, email: Optional[str] = None) -> User:
        """Create a new user"""
        with get_session_sync() as session:
            user = User(alias=alias, avatar=avatar, email=email)
            session.add(user)
            session.commit()
            session.refresh(user)
            return user
    
    @staticmethod
    def get_user_by_id(user_id: int) -> Optional[User]:
        """Get user by ID"""
        with get_session_sync() as session:
            return session.get(User, user_id)
    
    @staticmethod
    def get_user_by_alias(alias: str) -> Optional[User]:
        """Get user by alias"""
        with get_session_sync() as session:
            statement = select(User).where(User.alias == alias)
            return session.exec(statement).first()
    
    @staticmethod
    def update_user_activity(user_id: int):
        """Update user's last active timestamp"""
        with get_session_sync() as session:
            user = session.get(User, user_id)
            if user:
                user.last_active = datetime.utcnow()
                session.commit()

class PostService:
    @staticmethod
    def create_post(content: str, author_id: int, category: PostCategory = PostCategory.GENERAL, tags: List[str] = None) -> Post:
        """Create a new post"""
        with get_session_sync() as session:
            post = Post(
                content=content,
                author_id=author_id,
                category=category,
                tags=tags or []
            )
            session.add(post)
            session.commit()
            session.refresh(post)
            return post
    
    @staticmethod
    def get_posts(limit: int = 50, offset: int = 0, category: Optional[PostCategory] = None) -> List[Post]:
        """Get posts with pagination and filtering"""
        with get_session_sync() as session:
            statement = select(Post).where(Post.is_deleted == False)
            
            if category:
                statement = statement.where(Post.category == category)
            
            statement = statement.order_by(Post.created_at.desc()).offset(offset).limit(limit)
            return session.exec(statement).all()
    
    @staticmethod
    def get_trending_posts(limit: int = 20) -> List[Post]:
        """Get trending posts (most liked)"""
        with get_session_sync() as session:
            statement = select(Post).where(Post.is_deleted == False).order_by(Post.likes.desc()).limit(limit)
            return session.exec(statement).all()
    
    @staticmethod
    def add_reaction(post_id: int, user_id: int, reaction_type: ReactionKind):
        """Add or update reaction to a post"""
        with get_session_sync() as session:
            # Check if user already reacted
            existing = session.exec(
                select(PostReaction).where(
                    and_(PostReaction.post_id == post_id, PostReaction.user_id == user_id)
                )
            ).first()
            
            if existing:
                existing.reaction_type = reaction_type
            else:
                reaction = PostReaction(
                    post_id=post_id,
                    user_id=user_id,
                    reaction_type=reaction_type
                )
                session.add(reaction)
            
            session.commit()
    
    @staticmethod
    def delete_post(post_id: int, user_id: int) -> bool:
        """Delete a post (soft delete)"""
        with get_session_sync() as session:
            post = session.get(Post, post_id)
            if post and post.author_id == user_id:
                post.is_deleted = True
                session.commit()
                return True
            return False

class JournalService:
    @staticmethod
    def create_entry(title: str, content: str, author_id: int, mood: Optional[str] = None) -> JournalEntry:
        """Create a new journal entry"""
        with get_session_sync() as session:
            entry = JournalEntry(
                title=title,
                content=content,
                author_id=author_id,
                mood=mood
            )
            session.add(entry)
            session.commit()
            session.refresh(entry)
            return entry
    
    @staticmethod
    def get_user_entries(user_id: int, limit: int = 50, offset: int = 0) -> List[JournalEntry]:
        """Get user's journal entries"""
        with get_session_sync() as session:
            statement = select(JournalEntry).where(
                and_(JournalEntry.author_id == user_id, JournalEntry.is_deleted == False)
            ).order_by(JournalEntry.created_at.desc()).offset(offset).limit(limit)
            return session.exec(statement).all()
    
    @staticmethod
    def update_entry(entry_id: int, user_id: int, title: Optional[str] = None, 
                    content: Optional[str] = None, mood: Optional[str] = None) -> bool:
        """Update a journal entry"""
        with get_session_sync() as session:
            entry = session.get(JournalEntry, entry_id)
            if entry and entry.author_id == user_id:
                if title is not None:
                    entry.title = title
                if content is not None:
                    entry.content = content
                if mood is not None:
                    entry.mood = mood
                entry.updated_at = datetime.utcnow()
                session.commit()
                return True
            return False
    
    @staticmethod
    def delete_entry(entry_id: int, user_id: int) -> bool:
        """Delete a journal entry (soft delete)"""
        with get_session_sync() as session:
            entry = session.get(JournalEntry, entry_id)
            if entry and entry.author_id == user_id:
                entry.is_deleted = True
                session.commit()
                return True
            return False

class ChatService:
    @staticmethod
    def save_message(content: str, sender: str, author_id: Optional[int] = None, room_id: Optional[str] = None) -> ChatMessage:
        """Save a chat message"""
        with get_session_sync() as session:
            message = ChatMessage(
                content=content,
                sender=sender,
                author_id=author_id,
                room_id=room_id
            )
            session.add(message)
            session.commit()
            session.refresh(message)
            return message
    
    @staticmethod
    def get_room_messages(room_id: str, limit: int = 100) -> List[ChatMessage]:
        """Get messages for a room"""
        with get_session_sync() as session:
            statement = select(ChatMessage).where(
                and_(ChatMessage.room_id == room_id, ChatMessage.is_deleted == False)
            ).order_by(ChatMessage.created_at.desc()).limit(limit)
            return session.exec(statement).all()
    
    @staticmethod
    def create_chat_room(user1_id: int, user2_id: int) -> ChatRoom:
        """Create a new chat room"""
        with get_session_sync() as session:
            room_id = str(uuid.uuid4())
            room = ChatRoom(
                room_id=room_id,
                user1_id=user1_id,
                user2_id=user2_id
            )
            session.add(room)
            session.commit()
            session.refresh(room)
            return room
    
    @staticmethod
    def get_active_room(user_id: int) -> Optional[ChatRoom]:
        """Get user's active chat room"""
        with get_session_sync() as session:
            statement = select(ChatRoom).where(
                and_(
                    or_(ChatRoom.user1_id == user_id, ChatRoom.user2_id == user_id),
                    ChatRoom.is_active == True
                )
            )
            return session.exec(statement).first()

class AssessmentService:
    @staticmethod
    def save_assessment(user_id: int, assessment_data: Dict[str, Any]) -> Assessment:
        """Save user assessment"""
        with get_session_sync() as session:
            assessment = Assessment(
                user_id=user_id,
                **assessment_data
            )
            session.add(assessment)
            session.commit()
            session.refresh(assessment)
            return assessment
    
    @staticmethod
    def get_user_assessment(user_id: int) -> Optional[Assessment]:
        """Get user's latest assessment"""
        with get_session_sync() as session:
            statement = select(Assessment).where(Assessment.user_id == user_id).order_by(Assessment.created_at.desc())
            return session.exec(statement).first()
    
    @staticmethod
    def calculate_introversion_score(assessment: Assessment) -> int:
        """Calculate introversion score (0-100)"""
        scores = [
            assessment.drained_after_social,
            assessment.prefer_one_on_one,
            assessment.think_before_speaking,
            assessment.enjoy_alone_time,
            assessment.avoid_center_attention,
            assessment.need_time_to_process
        ]
        total = sum(scores)
        # Normalize to 0-100 scale: (total - 6) / (30 - 6) * 100
        return max(0, min(100, int(((total - 6) / 24) * 100)))
    
    @staticmethod
    def calculate_mood_category(assessment: Assessment) -> str:
        """Calculate mood category based on anxiety scores"""
        anxiety_scores = [
            assessment.nervous_anxious,
            assessment.hard_to_control_worry,
            assessment.little_interest,
            assessment.down_depressed
        ]
        total = sum(anxiety_scores)
        
        if total <= 2:
            return "Stable"
        elif total <= 5:
            return "Mild Stress"
        elif total <= 8:
            return "Anxious/Low Mood"
        else:
            return "High Distress"
