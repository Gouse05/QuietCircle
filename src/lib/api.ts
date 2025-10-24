const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

// --- User Management ---
export type User = {
  id: number;
  alias: string;
  avatar: string;
  email?: string;
};

export async function createUser(alias: string, avatar: string, email?: string) {
  const res = await fetch(`${BASE_URL}/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ alias, avatar, email }),
  });
  if (!res.ok) throw new Error(`User creation error: ${res.status}`);
  return (await res.json()) as User;
}

export async function getUser(userId: number) {
  const res = await fetch(`${BASE_URL}/users/${userId}`);
  if (!res.ok) throw new Error(`User fetch error: ${res.status}`);
  return (await res.json()) as User;
}

// --- AI Chat ---
export type ChatMsg = { role: "user" | "assistant"; content: string };

export async function chatWithAI(message: string, history: ChatMsg[]) {
  const res = await fetch(`${BASE_URL}/ai/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, history }),
  });
  if (!res.ok) throw new Error(`AI error: ${res.status}`);
  return (await res.json()) as { reply: string; model: string };
}

// --- Journal ---
export type JournalEntry = {
  id: number;
  title: string;
  content: string;
  mood?: string | null;
  created_at: string;
  updated_at?: string | null;
};

export async function getJournalEntries(userId: number, limit = 50, offset = 0) {
  const res = await fetch(`${BASE_URL}/journal/${userId}?limit=${limit}&offset=${offset}`, { 
    cache: "no-store" 
  });
  if (!res.ok) throw new Error("Failed to load journal");
  return (await res.json()) as JournalEntry[];
}

export async function createJournalEntry(
  userId: number, 
  data: { title: string; content: string; mood?: string }
) {
  const res = await fetch(`${BASE_URL}/journal/${userId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create entry");
  return (await res.json()) as JournalEntry;
}

export async function updateJournalEntry(
  userId: number,
  entryId: number,
  data: { title: string; content: string; mood?: string }
) {
  const res = await fetch(`${BASE_URL}/journal/${userId}/${entryId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update entry");
  return (await res.json()) as JournalEntry;
}

export async function deleteJournalEntry(userId: number, entryId: number) {
  const res = await fetch(`${BASE_URL}/journal/${userId}/${entryId}`, { 
    method: "DELETE" 
  });
  if (!res.ok) throw new Error("Failed to delete entry");
}

// --- Community Posts ---
export type Post = {
  id: number;
  content: string;
  category: string;
  tags: string[];
  likes: number;
  reactions: Record<string, number>;
  author_id: number;
  created_at: string;
};

export async function getPosts(category?: string, limit = 50, offset = 0) {
  const url = new URL(`${BASE_URL}/posts`);
  if (category) url.searchParams.set('category', category);
  url.searchParams.set('limit', limit.toString());
  url.searchParams.set('offset', offset.toString());
  
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error("Failed to load posts");
  return (await res.json()) as Post[];
}

export async function getTrendingPosts(limit = 20) {
  const res = await fetch(`${BASE_URL}/posts/trending?limit=${limit}`);
  if (!res.ok) throw new Error("Failed to load trending posts");
  return (await res.json()) as Post[];
}

export async function createPost(
  userId: number,
  data: { content: string; category: string; tags: string[] }
) {
  const res = await fetch(`${BASE_URL}/posts/${userId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create post");
  return (await res.json()) as Post;
}

export async function reactToPost(postId: number, userId: number, reactionType: string) {
  const res = await fetch(`${BASE_URL}/posts/${postId}/react/${userId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reaction_type: reactionType }),
  });
  if (!res.ok) throw new Error("Failed to react to post");
}

export async function deletePost(postId: number, userId: number) {
  const res = await fetch(`${BASE_URL}/posts/${postId}/${userId}`, { 
    method: "DELETE" 
  });
  if (!res.ok) throw new Error("Failed to delete post");
}

// --- Assessment ---
export type AssessmentData = {
  drained_after_social: number;
  prefer_one_on_one: number;
  think_before_speaking: number;
  enjoy_alone_time: number;
  avoid_center_attention: number;
  need_time_to_process: number;
  nervous_anxious: number;
  hard_to_control_worry: number;
  little_interest: number;
  down_depressed: number;
  interests: string[];
  current_mood: string;
};

export async function saveAssessment(userId: number, data: AssessmentData) {
  const res = await fetch(`${BASE_URL}/assessment/${userId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to save assessment");
  return (await res.json()) as { id: number; introversion_score: number; mood_category: string };
}

export async function getAssessment(userId: number) {
  const res = await fetch(`${BASE_URL}/assessment/${userId}`);
  if (!res.ok) throw new Error("Failed to load assessment");
  return (await res.json()) as {
    id: number;
    introversion_score: number;
    mood_category: string;
    interests: string[];
    current_mood: string;
    created_at: string;
  };
}

// --- AI Journal Summary ---
export async function getJournalSummary(entries: any[]) {
  const res = await fetch(`${BASE_URL}/ai/journal-summary`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ entries }),
  });
  if (!res.ok) throw new Error("Failed to get journal summary");
  return (await res.json()) as { summary: string };
}