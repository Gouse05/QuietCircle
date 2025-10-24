import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ReactionKind = "like" | "support" | "hug" | "insight"
export type PostCategory = "motivation" | "vent" | "daily-wins" | "advice" | "general" | "study" | "mental-health" | "creative"

export interface Comment {
  id: string
  postId: string
  author: string
  avatar?: string
  content: string
  createdAt: Date
  likes: number
}

export interface Post {
  id: string
  author: string
  avatar?: string
  content: string
  category: PostCategory
  tags: string[]
  createdAt: Date
  reactions: Record<ReactionKind, number>
  commentCount: number
  likes: number
  isLiked: boolean
}

interface CommunityStore {
  posts: Post[]
  comments: Comment[]
  userReactions: Set<string> // Format: `${postId}:${kind}`
  userLikes: Set<string> // Format: `${postId}` for likes
  
  addPost: (content: string, category: PostCategory, tags?: string[]) => void
  toggleReaction: (postId: string, kind: ReactionKind) => void
  toggleLike: (postId: string) => void
  addComment: (postId: string, content: string) => void
  likeComment: (commentId: string) => void
  deletePost: (postId: string) => void
  deleteComment: (commentId: string) => void
  getTrendingPosts: () => Post[]
  getPostsByCategory: (category: PostCategory) => Post[]
  seedDemo: () => void
}

export const useCommunityStore = create<CommunityStore>()(
  persist(
    (set, get) => ({
      posts: [],
      comments: [],
      userReactions: new Set(),
      userLikes: new Set(),
      
      addPost: (content: string, category: PostCategory, tags: string[] = []) => {
        const newPost: Post = {
          id: crypto.randomUUID(),
          author: "Anonymous", // TODO: Get from user context
          avatar: "🙂", // TODO: Get from user context
          content,
          category,
          tags,
          createdAt: new Date(),
          reactions: {
            like: 0,
            support: 0,
            hug: 0,
            insight: 0
          },
          commentCount: 0,
          likes: 0,
          isLiked: false
        }
        
        set((state) => ({
          posts: [newPost, ...state.posts]
        }))
      },
      
      toggleReaction: (postId: string, kind: ReactionKind) => {
        const reactionKey = `${postId}:${kind}`
        const { userReactions, posts } = get()
        
        set((state) => {
          const newUserReactions = new Set(userReactions)
          const isReacted = newUserReactions.has(reactionKey)
          
          if (isReacted) {
            newUserReactions.delete(reactionKey)
          } else {
            newUserReactions.add(reactionKey)
          }
          
          const newPosts = posts.map(post => {
            if (post.id === postId) {
              const currentCount = post.reactions[kind]
              return {
                ...post,
                reactions: {
                  ...post.reactions,
                  [kind]: isReacted ? currentCount - 1 : currentCount + 1
                }
              }
            }
            return post
          })
          
          return {
            posts: newPosts,
            userReactions: newUserReactions
          }
        })
      },
      
      addComment: (postId: string, content: string) => {
        const newComment: Comment = {
          id: crypto.randomUUID(),
          postId,
          author: "Anonymous", // TODO: Get from user context
          content,
          createdAt: new Date(),
          likes: 0
        }
        
        set((state) => {
          const newComments = [newComment, ...state.comments]
          const newPosts = state.posts.map(post => 
            post.id === postId 
              ? { ...post, commentCount: post.commentCount + 1 }
              : post
          )
          
          return {
            comments: newComments,
            posts: newPosts
          }
        })
      },
      
      deletePost: (postId: string) => {
        set((state) => ({
          posts: state.posts.filter(post => post.id !== postId),
          comments: state.comments.filter(comment => comment.postId !== postId)
        }))
      },
      
      deleteComment: (commentId: string) => {
        set((state) => {
          const commentToDelete = state.comments.find(c => c.id === commentId)
          if (!commentToDelete) return state
          
          const newComments = state.comments.filter(comment => comment.id !== commentId)
          const newPosts = state.posts.map(post => 
            post.id === commentToDelete.postId 
              ? { ...post, commentCount: Math.max(0, post.commentCount - 1) }
              : post
          )
          
          return {
            comments: newComments,
            posts: newPosts
          }
        })
      },
      
      toggleLike: (postId: string) => {
        const { userLikes, posts } = get()
        const isLiked = userLikes.has(postId)
        
        set((state) => {
          const newUserLikes = new Set(userLikes)
          if (isLiked) {
            newUserLikes.delete(postId)
          } else {
            newUserLikes.add(postId)
          }
          
          const newPosts = posts.map(post => {
            if (post.id === postId) {
              return {
                ...post,
                likes: isLiked ? post.likes - 1 : post.likes + 1,
                isLiked: !isLiked
              }
            }
            return post
          })
          
          return {
            posts: newPosts,
            userLikes: newUserLikes
          }
        })
      },
      
      likeComment: (commentId: string) => {
        set((state) => ({
          comments: state.comments.map(comment =>
            comment.id === commentId
              ? { ...comment, likes: comment.likes + 1 }
              : comment
          )
        }))
      },
      
      getTrendingPosts: () => {
        const { posts } = get()
        return [...posts].sort((a, b) => b.likes - a.likes)
      },
      
      getPostsByCategory: (category: PostCategory) => {
        const { posts } = get()
        return posts.filter(post => post.category === category)
      },
      
      seedDemo: () => {
        const now = new Date()
        const demoPosts: Post[] = [
          {
            id: crypto.randomUUID(),
            author: "Sarah",
            avatar: "🌟",
            content: "Just finished my first meditation session in weeks. Feeling so much more centered and ready to tackle the day! \n\nAnyone else find morning routines really help with anxiety?",
            category: "daily-wins",
            tags: ["meditation", "anxiety", "morning-routine"],
            createdAt: new Date(now.getTime() - 2 * 60 * 60 * 1000), // 2 hours ago
            reactions: { like: 12, support: 8, hug: 3, insight: 2 },
            commentCount: 5,
            likes: 12,
            isLiked: false
          },
          {
            id: crypto.randomUUID(),
            author: "Alex",
            avatar: "🎓",
            content: "Study tip that changed everything: 25-minute focused sessions with 5-minute breaks. My productivity has doubled! \n\nWhat study techniques work best for you?",
            category: "advice",
            tags: ["study", "productivity", "tips"],
            createdAt: new Date(now.getTime() - 6 * 60 * 60 * 1000), // 6 hours ago
            reactions: { like: 18, support: 15, hug: 2, insight: 7 },
            commentCount: 8,
            likes: 18,
            isLiked: false
          },
          {
            id: crypto.randomUUID(),
            author: "Maya",
            avatar: "🌱",
            content: "Grateful for this community. Sometimes it feels like we're all struggling alone, but here we are, supporting each other through it all. 💚",
            category: "motivation",
            tags: ["gratitude", "community", "support"],
            createdAt: new Date(now.getTime() - 24 * 60 * 60 * 1000), // 1 day ago
            reactions: { like: 25, support: 20, hug: 15, insight: 3 },
            commentCount: 12,
            likes: 25,
            isLiked: false
          },
          {
            id: crypto.randomUUID(),
            author: "Jordan",
            avatar: "💪",
            content: "Had a really tough day at work, but instead of spiraling, I took a walk and called a friend. Small wins matter. \n\nRemember: progress isn't always linear.",
            category: "vent",
            tags: ["work", "mental-health", "progress"],
            createdAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
            reactions: { like: 14, support: 18, hug: 12, insight: 4 },
            commentCount: 6,
            likes: 14,
            isLiked: false
          },
          {
            id: crypto.randomUUID(),
            author: "Riley",
            avatar: "🎨",
            content: "Started a new creative project today! Sometimes the best therapy is just creating something with your hands. \n\nWhat creative outlets do you enjoy?",
            category: "creative",
            tags: ["creativity", "art", "therapy"],
            createdAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000), // 4 days ago
            reactions: { like: 9, support: 6, hug: 4, insight: 5 },
            commentCount: 3,
            likes: 9,
            isLiked: false
          }
        ]
        
        const demoComments: Comment[] = [
          {
            id: crypto.randomUUID(),
            postId: demoPosts[0].id,
            author: "Chris",
            avatar: "🌞",
            content: "Morning routines are everything! I do 10 minutes of stretching and journaling before anything else.",
            createdAt: new Date(now.getTime() - 1 * 60 * 60 * 1000),
            likes: 3
          },
          {
            id: crypto.randomUUID(),
            postId: demoPosts[0].id,
            author: "Taylor",
            avatar: "🌸",
            content: "Same here! Meditation has been a game changer for my anxiety too.",
            createdAt: new Date(now.getTime() - 30 * 60 * 1000),
            likes: 1
          },
          {
            id: crypto.randomUUID(),
            postId: demoPosts[1].id,
            author: "Sam",
            avatar: "📚",
            content: "The Pomodoro technique! I use 25/5 too, it's so effective.",
            createdAt: new Date(now.getTime() - 4 * 60 * 60 * 1000),
            likes: 2
          }
        ]
        
        set({
          posts: demoPosts,
          comments: demoComments,
          userReactions: new Set(),
          userLikes: new Set()
        })
      }
    }),
    {
      name: 'community-storage',
      partialize: (state) => ({ 
        posts: state.posts, 
        comments: state.comments,
        userReactions: Array.from(state.userReactions), // Convert Set to Array for serialization
        userLikes: Array.from(state.userLikes) // Convert Set to Array for serialization
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          // Convert dates back to Date objects
          state.posts = state.posts.map(post => ({
            ...post,
            createdAt: new Date(post.createdAt)
          }))
          
          state.comments = state.comments.map(comment => ({
            ...comment,
            createdAt: new Date(comment.createdAt)
          }))
          
          // Convert userReactions and userLikes arrays back to Sets
          state.userReactions = new Set(state.userReactions as string[])
          state.userLikes = new Set(state.userLikes as string[])
        }
      }
    }
  )
)
