'use client'

import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Plus, Users, MessageCircle, Heart } from 'lucide-react'
import { useCommunityStore, Post, ReactionKind, PostCategory } from '@/lib/communityStore'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import PostCard from '@/components/community/PostCard'

type SortOption = 'newest' | 'most-reactions' | 'trending'
type ViewMode = 'feed' | 'trending'

export default function CommunityPage() {
  const { 
    posts, 
    addPost, 
    deletePost, 
    seedDemo, 
    toggleLike, 
    getTrendingPosts,
    getPostsByCategory 
  } = useCommunityStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTags, setSelectedTags] = useState<Set<string>>(new Set())
  const [selectedCategory, setSelectedCategory] = useState<PostCategory | 'all'>('all')
  const [sortBy, setSortBy] = useState<SortOption>('newest')
  const [viewMode, setViewMode] = useState<ViewMode>('feed')
  const [newPostContent, setNewPostContent] = useState('')
  const [newPostTags, setNewPostTags] = useState('')
  const [newPostCategory, setNewPostCategory] = useState<PostCategory>('general')
  const [isPosting, setIsPosting] = useState(false)

  // Seed demo data on first load
  useEffect(() => {
    if (posts.length === 0) {
      seedDemo()
    }
  }, [posts.length, seedDemo])

  // Get all unique tags from posts
  const allTags = useMemo(() => {
    const tagSet = new Set<string>()
    posts.forEach(post => {
      post.tags.forEach(tag => tagSet.add(tag))
    })
    return Array.from(tagSet).sort()
  }, [posts])

  // Category options
  const categoryOptions: { value: PostCategory | 'all'; label: string; emoji: string }[] = [
    { value: 'all', label: 'All Categories', emoji: '🌐' },
    { value: 'motivation', label: 'Motivation', emoji: '💪' },
    { value: 'vent', label: 'Vent', emoji: '😤' },
    { value: 'daily-wins', label: 'Daily Wins', emoji: '🎉' },
    { value: 'advice', label: 'Advice', emoji: '💡' },
    { value: 'general', label: 'General', emoji: '💬' },
    { value: 'study', label: 'Study', emoji: '📚' },
    { value: 'mental-health', label: 'Mental Health', emoji: '🧠' },
    { value: 'creative', label: 'Creative', emoji: '🎨' }
  ]

  // Filter and sort posts
  const filteredAndSortedPosts = useMemo(() => {
    let sourcePosts = posts

    // Get trending posts if in trending view
    if (viewMode === 'trending') {
      sourcePosts = getTrendingPosts()
    }

    let filtered = sourcePosts.filter(post => {
      const matchesSearch = post.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           post.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      
      const matchesTags = selectedTags.size === 0 || 
                         post.tags.some(tag => selectedTags.has(tag))
      
      const matchesCategory = selectedCategory === 'all' || post.category === selectedCategory
      
      return matchesSearch && matchesTags && matchesCategory
    })

    // Sort posts
    const sortedFiltered = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'trending':
          return b.likes - a.likes
        case 'most-reactions':
          const aTotal = Object.values(a.reactions).reduce((sum, count) => sum + (count as number), 0)
          const bTotal = Object.values(b.reactions).reduce((sum, count) => sum + (count as number), 0)
          return bTotal - aTotal
        case 'newest':
        default:
          return b.createdAt.getTime() - a.createdAt.getTime()
      }
    })

    return sortedFiltered
  }, [posts, searchQuery, selectedTags, selectedCategory, sortBy, viewMode, getTrendingPosts])

  const handleCreatePost = async () => {
    if (!newPostContent.trim()) return
    
    setIsPosting(true)
    
    // Parse tags from comma-separated string
    const tags = newPostTags
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0)
      .map(tag => tag.replace(/^#/, '')) // Remove # prefix if present
    
    addPost(newPostContent.trim(), newPostCategory, tags)
    
    // Reset form
    setNewPostContent('')
    setNewPostTags('')
    setNewPostCategory('general')
    setIsPosting(false)
  }

  const toggleTag = (tag: string) => {
    setSelectedTags(prev => {
      const newSet = new Set(prev)
      if (newSet.has(tag)) {
        newSet.delete(tag)
      } else {
        newSet.add(tag)
      }
      return newSet
    })
  }

  const clearFilters = () => {
    setSearchQuery('')
    setSelectedTags(new Set())
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 md:p-6">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Community</h1>
              <p className="text-gray-600 mt-1">Share, connect, and support each other</p>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Users className="h-4 w-4" />
              <span>{posts.length} posts</span>
            </div>
          </div>
        </div>

        {/* View Mode Toggle */}
        <div className="mb-6">
          <div className="flex gap-2">
            <Button
              variant={viewMode === 'feed' ? 'default' : 'outline'}
              onClick={() => setViewMode('feed')}
              className="flex items-center gap-2"
            >
              <MessageCircle className="h-4 w-4" />
              Feed
            </Button>
            <Button
              variant={viewMode === 'trending' ? 'default' : 'outline'}
              onClick={() => setViewMode('trending')}
              className="flex items-center gap-2"
            >
              <Heart className="h-4 w-4" />
              Trending
            </Button>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="mb-6 space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search posts and tags..."
                className="pl-10"
              />
            </div>
            <Select value={selectedCategory} onValueChange={(value: PostCategory | 'all') => setSelectedCategory(value)}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categoryOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    <span className="flex items-center gap-2">
                      <span>{option.emoji}</span>
                      <span>{option.label}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={(value: SortOption) => setSortBy(value)}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest First</SelectItem>
                <SelectItem value="trending">Most Liked</SelectItem>
                <SelectItem value="most-reactions">Most Reactions</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Tags */}
          {allTags.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Filter by tags:</span>
                {selectedTags.size > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearFilters}
                    className="text-xs"
                  >
                    Clear all
                  </Button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {allTags.map((tag) => (
                  <Badge
                    key={tag}
                    variant={selectedTags.has(tag) ? "default" : "outline"}
                    className={`cursor-pointer transition-colors ${
                      selectedTags.has(tag)
                        ? 'bg-blue-600 text-white hover:bg-blue-700'
                        : 'hover:bg-gray-100'
                    }`}
                    onClick={() => toggleTag(tag)}
                  >
                    #{tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* New Post Card */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Share something with the community
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              value={newPostContent}
              onChange={(e) => setNewPostContent(e.target.value)}
              placeholder="What's on your mind? Share your thoughts, experiences, or ask for advice..."
              className="min-h-[100px] resize-none"
            />
            <div className="flex flex-col sm:flex-row gap-3">
              <Select value={newPostCategory} onValueChange={(value: PostCategory) => setNewPostCategory(value)}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categoryOptions.filter(option => option.value !== 'all').map((option) => (
                    <SelectItem key={option.value} value={option.value as PostCategory}>
                      <span className="flex items-center gap-2">
                        <span>{option.emoji}</span>
                        <span>{option.label}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                value={newPostTags}
                onChange={(e) => setNewPostTags(e.target.value)}
                placeholder="Tags (comma separated): anxiety, study, tips..."
                className="flex-1"
              />
              <Button
                onClick={handleCreatePost}
                disabled={!newPostContent.trim() || isPosting}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {isPosting ? 'Posting...' : 'Post'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Posts Grid */}
        <div className="space-y-6">
          <AnimatePresence>
            {filteredAndSortedPosts.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-16"
              >
                {searchQuery || selectedTags.size > 0 ? (
                  <>
                    <Search className="h-16 w-16 text-gray-300 mx-auto mb-6" />
                    <h3 className="text-xl font-semibold text-gray-700 mb-3">
                      No posts found
                    </h3>
                    <p className="text-gray-500 mb-6 max-w-md mx-auto">
                      Try adjusting your search terms or filter criteria to find what you're looking for.
                    </p>
                    <Button
                      variant="outline"
                      onClick={clearFilters}
                      className="flex items-center gap-2"
                    >
                      Clear Filters
                    </Button>
                  </>
                ) : (
                  <>
                    <div className="relative mb-8">
                      <MessageCircle className="h-20 w-20 text-blue-400 mx-auto mb-4" />
                      <div className="absolute -top-2 -right-2 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                        <Plus className="h-4 w-4 text-blue-600" />
                      </div>
                    </div>
                    <h3 className="text-2xl font-bold text-gray-800 mb-3">
                      Welcome to the Community
                    </h3>
                    <p className="text-gray-600 mb-8 max-w-lg mx-auto leading-relaxed">
                      This is a safe space to share your thoughts, experiences, and connect with others. 
                      Start by creating your first post!
                    </p>
                    <Button
                      onClick={() => document.querySelector('textarea')?.focus()}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 text-lg"
                      size="lg"
                    >
                      <Plus className="h-5 w-5 mr-2" />
                      Create Your First Post
                    </Button>
                  </>
                )}
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-6"
              >
                {filteredAndSortedPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    onDelete={deletePost}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
