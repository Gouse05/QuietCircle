# QuietCircle - A Safe Space for Introverts

A comprehensive platform designed specifically for introverts to connect, reflect, and grow in a supportive environment.

## 🌟 Features

### Core Functionality
- **AI Companion**: Empathetic AI chat with Gemini integration
- **Personal Journal**: Mood tracking and reflection with AI insights
- **Community Platform**: Anonymous posts with reactions and categories
- **Peer Chat**: Real-time anonymous peer-to-peer matching
- **Assessment System**: Comprehensive psychological evaluation
- **Dashboard**: Personalized overview and quick actions

### Technical Features
- **Real-time Communication**: WebSocket-based peer chat
- **Database Integration**: PostgreSQL with SQLModel ORM
- **AI Integration**: Gemini AI for empathetic responses
- **Responsive Design**: Mobile-first with dark mode support
- **State Management**: Zustand for client-side state
- **Type Safety**: Full TypeScript implementation

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Python 3.11+
- PostgreSQL (optional, SQLite for development)

### Development Setup

1. **Clone and Install**
   ```bash
   git clone <repository>
   cd startup-app
   npm install
   ```

2. **Backend Setup**
   ```bash
   cd backend
   pip install -r requirements.txt
   cp env.example .env
   # Edit .env with your configuration
   ```

3. **Start Development Servers**
   ```bash
   # Terminal 1: Backend
   cd backend
   uvicorn app.main:app --reload --port 8000

   # Terminal 2: Frontend
   npm run dev
   ```

4. **Access the Application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - API Docs: http://localhost:8000/docs

### Production Deployment

#### Using Docker Compose
```bash
# Set environment variables
export GEMINI_API_KEY=your_api_key_here

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f
```

#### Manual Deployment
1. **Build Frontend**
   ```bash
   npm run build
   ```

2. **Setup Database**
   ```bash
   # Create PostgreSQL database
   createdb quietcircle
   ```

3. **Run Backend**
   ```bash
   cd backend
   uvicorn app.main:app --host 0.0.0.0 --port 8000
   ```

## 🏗️ Architecture

### Frontend (Next.js 15)
- **Framework**: Next.js with App Router
- **Styling**: Tailwind CSS with custom components
- **State**: Zustand for global state management
- **UI**: Radix UI components with custom styling
- **Animations**: Framer Motion for smooth transitions

### Backend (FastAPI)
- **Framework**: FastAPI with async support
- **Database**: SQLModel with PostgreSQL/SQLite
- **WebSockets**: Real-time peer-to-peer chat
- **AI**: Gemini AI integration with fallbacks
- **Authentication**: JWT-based (planned)

### Database Schema
- **Users**: Anonymous user profiles
- **Posts**: Community posts with reactions
- **Journal**: Personal journal entries
- **Assessments**: Psychological evaluation data
- **Chat**: Real-time messaging system

## 🔧 Configuration

### Environment Variables

#### Backend (.env)
```env
DATABASE_URL=postgresql://user:pass@localhost:5432/quietcircle
GEMINI_API_KEY=your_gemini_api_key
DEBUG=false
HOST=0.0.0.0
PORT=8000
```

#### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## 📊 API Endpoints

### Core Endpoints
- `GET /` - Health check
- `GET /health` - Detailed health status
- `POST /users` - Create user
- `GET /users/{id}` - Get user

### AI & Chat
- `POST /ai/chat` - Chat with AI companion
- `POST /ai/journal-summary` - AI journal analysis
- `WebSocket /ws/{user_id}` - Real-time peer chat

### Journal
- `GET /journal/{user_id}` - Get user's journal
- `POST /journal/{user_id}` - Create journal entry
- `PUT /journal/{user_id}/{entry_id}` - Update entry
- `DELETE /journal/{user_id}/{entry_id}` - Delete entry

### Community
- `GET /posts` - Get community posts
- `GET /posts/trending` - Get trending posts
- `POST /posts/{user_id}` - Create post
- `POST /posts/{post_id}/react/{user_id}` - React to post

### Assessment
- `POST /assessment/{user_id}` - Save assessment
- `GET /assessment/{user_id}` - Get assessment results

## 🛡️ Security Features

- **CORS Protection**: Configured for specific origins
- **Rate Limiting**: API and WebSocket rate limiting
- **Input Validation**: Pydantic models for all inputs
- **SQL Injection Protection**: SQLModel ORM
- **XSS Protection**: Content sanitization
- **CSRF Protection**: SameSite cookies

## 📈 Performance

- **Database Indexing**: Optimized queries with proper indexes
- **Caching**: Redis for session and data caching
- **CDN Ready**: Static asset optimization
- **Lazy Loading**: Component-based code splitting
- **WebSocket Optimization**: Efficient real-time communication

## 🧪 Testing

```bash
# Backend tests
cd backend
pytest

# Frontend tests
npm test

# E2E tests
npm run test:e2e
```

## 📱 Mobile Support

- **Responsive Design**: Works on all screen sizes
- **Touch Optimized**: Mobile-friendly interactions
- **PWA Ready**: Service worker implementation
- **Offline Support**: Local storage fallbacks

## 🔮 Future Roadmap

### Phase 2
- [ ] User authentication and profiles
- [ ] Advanced matching algorithms
- [ ] Push notifications
- [ ] Mobile app (React Native)

### Phase 3
- [ ] Group chat rooms
- [ ] Video calling
- [ ] Advanced analytics
- [ ] Admin dashboard

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue on GitHub
- Contact: support@quietcircle.app
- Documentation: https://docs.quietcircle.app

---

**QuietCircle** - Where introverts find their voice and community.