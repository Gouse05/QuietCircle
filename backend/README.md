# QuietCircle Backend API

FastAPI backend for QuietCircle - A safe space for introverts.

## Setup

1. **Install Dependencies**
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the Server**
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```

## API Endpoints

### Health Check
- `GET /` - Root endpoint
- `GET /health` - Health check

### AI Chat
- `POST /ai/chat` - Chat with AI companion

#### Chat Request Format:
```json
{
  "message": "I'm feeling anxious today",
  "history": [
    {
      "role": "user",
      "content": "Hello"
    },
    {
      "role": "assistant", 
      "content": "Hello! How are you feeling today?"
    }
  ]
}
```

#### Chat Response Format:
```json
{
  "reply": "I understand that anxiety can be overwhelming. You're safe here, and it's okay to feel this way."
}
```

## Features

- **Mock AI Responses**: Returns random empathetic responses from a predefined list
- **CORS Enabled**: Configured for localhost:3000 (frontend)
- **Simple Setup**: No external API keys required
- **Empathetic Responses**: Designed for emotional support and validation

## Development

The server runs with auto-reload enabled for development. API documentation is available at:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc
