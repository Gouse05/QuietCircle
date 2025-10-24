from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Optional
import os
from dotenv import load_dotenv
import httpx

# Load environment variables
load_dotenv()

router = APIRouter()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str

class ChatRequest(BaseModel):
    message: str
    history: List[ChatMessage] = []

class ChatResponse(BaseModel):
    reply: str

@router.post("/chat", response_model=ChatResponse)
async def chat_with_ai(request: ChatRequest):
    try:
        # Prepare the conversation history
        messages = []
        
        # Add system message for empathetic AI behavior
        messages.append({
            "role": "system",
            "content": """You are an empathetic AI companion for QuietCircle, a safe space for introverts. 
            Your role is to provide emotional support, active listening, and gentle guidance. 
            Be warm, understanding, and non-judgmental. Keep responses concise but meaningful. 
            Focus on validating feelings and encouraging self-reflection. Avoid giving medical advice."""
        })
        
        # Add conversation history
        for msg in request.history:
            messages.append({
                "role": msg.role,
                "content": msg.content
            })
        
        # Add the new user message
        messages.append({
            "role": "user",
            "content": request.message
        })
        
        # Placeholder: forward to Gemini or another LLM if desired
        reply = "Thanks for sharing. I'm here to listen. How are you feeling right now?"
        
        return ChatResponse(reply=reply)
        
    except openai.error.AuthenticationError:
        raise HTTPException(status_code=401, detail="LLM API key is invalid or missing")
    except openai.error.RateLimitError:
        raise HTTPException(status_code=429, detail="LLM API rate limit exceeded")
    except openai.error.APIError as e:
        raise HTTPException(status_code=500, detail=f"LLM API error: {str(e)}")
    except Exception as e:
        raise HTTPException(
            status_code=500, 
            detail=f"Internal server error: {str(e)}"
        )


class JournalEntry(BaseModel):
    id: str
    title: str
    content: str
    date: str
    mood: Optional[str] = None

class JournalSummaryRequest(BaseModel):
    entries: List[JournalEntry]

class JournalSummaryResponse(BaseModel):
    summary: str

@router.post("/journal-summary", response_model=JournalSummaryResponse)
async def journal_summary(req: JournalSummaryRequest):
    if not GEMINI_API_KEY:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY not configured")

    # Construct prompt
    prompt = (
        "You are an empathetic journaling assistant. Given a user's recent journal entries, "
        "write a brief reflective summary (5-10 sentences) capturing themes, emotions (from mood tags), "
        "and gentle affirmations. Be supportive, non-judgmental, and concise.\n\n"
    )
    for e in req.entries[:100]:
        prompt += f"- {e.date} [{e.mood or 'mood: n/a'}] {e.title}: {e.content[:800]}\n"

    # Call Gemini API (Generative Language API)
    # Minimal HTTP call; projects can swap client libs later
    url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent"
    headers = {"Content-Type": "application/json"}
    params = {"key": GEMINI_API_KEY}
    payload = {
        "contents": [
            {"parts": [{"text": prompt}]}
        ]
    }
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            r = await client.post(url, headers=headers, params=params, json=payload)
            if r.status_code != 200:
                raise HTTPException(status_code=500, detail=f"Gemini error: {r.text}")
            data = r.json()
            # Extract text
            text = data.get("candidates", [{}])[0].get("content", {}).get("parts", [{}])[0].get("text", "")
            if not text:
                text = "Unable to generate a summary right now. Please try again later."
            return JournalSummaryResponse(summary=text)
    except httpx.HTTPError as e:
        raise HTTPException(status_code=500, detail=f"Network error: {str(e)}")

