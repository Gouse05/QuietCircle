import { create } from 'zustand';

interface ChatMessage {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  timestamp: Date;
}

interface OnboardingState {
  alias: string;
  avatar: string;
  consent: boolean;
  setAlias: (alias: string) => void;
  setAvatar: (avatar: string) => void;
  setConsent: (consent: boolean) => void;
  reset: () => void;
}

interface AssessmentState {
  // Section 1: Introversion (1-5 scale)
  introversion: {
    drainedAfterSocial: number;
    preferOneOnOne: number;
    thinkBeforeSpeaking: number;
    enjoyAloneTime: number;
    avoidCenterAttention: number;
    needTimeToProcess: number;
  };
  
  // Section 2: Mood/Anxiety (0-3 scale)
  moodAnxiety: {
    nervousAnxious: number;
    hardToControlWorry: number;
    littleInterest: number;
    downDepressed: number;
  };
  
  // Section 3: Interests (multi-select)
  interests: string[];
  
  // Section 4: Current Mood
  currentMood: string;
  
  // Chat messages
  chatMessages: ChatMessage[];
  
  // Setters
  setIntroversionResponse: (question: keyof AssessmentState['introversion'], value: number) => void;
  setMoodAnxietyResponse: (question: keyof AssessmentState['moodAnxiety'], value: number) => void;
  setInterests: (interests: string[]) => void;
  setCurrentMood: (mood: string) => void;
  resetAssessment: () => void;
  
  // Chat setters
  addChatMessage: (message: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  clearChat: () => void;
  
  // Calculated scores
  getIntroversionScore: () => number;
  getMoodCategory: () => string;
}

export const useOnboardingStore = create<OnboardingState>((set) => ({
  alias: '',
  avatar: '',
  consent: false,
  setAlias: (alias) => set({ alias }),
  setAvatar: (avatar) => set({ avatar }),
  setConsent: (consent) => set({ consent }),
  reset: () => set({ alias: '', avatar: '', consent: false }),
}));

export const useAssessmentStore = create<AssessmentState>((set, get) => ({
  introversion: {
    drainedAfterSocial: 0,
    preferOneOnOne: 0,
    thinkBeforeSpeaking: 0,
    enjoyAloneTime: 0,
    avoidCenterAttention: 0,
    needTimeToProcess: 0,
  },
  moodAnxiety: {
    nervousAnxious: 0,
    hardToControlWorry: 0,
    littleInterest: 0,
    downDepressed: 0,
  },
  interests: [],
  currentMood: '',
  chatMessages: [],
  
  setIntroversionResponse: (question, value) => 
    set((state) => ({
      introversion: { ...state.introversion, [question]: value }
    })),
    
  setMoodAnxietyResponse: (question, value) => 
    set((state) => ({
      moodAnxiety: { ...state.moodAnxiety, [question]: value }
    })),
    
  setInterests: (interests) => set({ interests }),
  setCurrentMood: (mood) => set({ currentMood: mood }),
  
  addChatMessage: (message) => 
    set((state) => ({
      chatMessages: [...state.chatMessages, {
        ...message,
        id: Date.now().toString(),
        timestamp: new Date()
      }]
    })),
    
  clearChat: () => set((state) => {
    if (state.chatMessages.length === 0) return state;
    return { chatMessages: [] };
  }),
  
  resetAssessment: () => set({
    introversion: {
      drainedAfterSocial: 0,
      preferOneOnOne: 0,
      thinkBeforeSpeaking: 0,
      enjoyAloneTime: 0,
      avoidCenterAttention: 0,
      needTimeToProcess: 0,
    },
    moodAnxiety: {
      nervousAnxious: 0,
      hardToControlWorry: 0,
      littleInterest: 0,
      downDepressed: 0,
    },
    interests: [],
    currentMood: '',
    chatMessages: [],
  }),
  
  getIntroversionScore: () => {
    const state = get();
    const responses = Object.values(state.introversion);
    const total = responses.reduce((sum, value) => sum + value, 0);
    
    // Real scoring: (total - 6) / (30 - 6) * 100
    // Min = 6 (6 questions × 1), Max = 30 (6 questions × 5)
    const minScore = 6;
    const maxScore = 30;
    const normalizedScore = ((total - minScore) / (maxScore - minScore)) * 100;
    
    return Math.round(Math.max(0, Math.min(100, normalizedScore)));
  },
  
  getMoodCategory: () => {
    const state = get();
    const responses = Object.values(state.moodAnxiety);
    const total = responses.reduce((sum, value) => sum + value, 0);
    
    // Real scoring categories:
    if (total >= 0 && total <= 2) return "Stable";
    if (total >= 3 && total <= 5) return "Mild Stress";
    if (total >= 6 && total <= 8) return "Anxious/Low Mood";
    if (total >= 9 && total <= 12) return "High Distress";
    
    return "Stable"; // fallback
  },
  
  getMoodScore: () => {
    const state = get();
    const responses = Object.values(state.moodAnxiety);
    return responses.reduce((sum, value) => sum + value, 0);
  },
}));
