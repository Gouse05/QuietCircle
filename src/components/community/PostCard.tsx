'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { formatDistanceToNow } from 'date-fns'
import { MessageCircle, Trash2, Heart } from 'lucide-react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { useCommunityStore, Post, ReactionKind, PostCategory } from '@/lib/communityStore'

interface PostCardProps {
  post: Post
  onDelete?: (postId: string) => void
}

const reactionEmojis: Record<ReactionKind, string> = {
  like: '👍',
  support: '🤝',
  hug: '🤗',
  insight: '💡'
}

const reactionLabels: Record<ReactionKind, string> = {
  like: 'Like',
  support: 'Support',
  hug: 'Hug',
  insight: 'Insight'
}

const categoryLabels: Record<PostCategory, { label: string; emoji: string; color: string }> = {
  motivation: { label: 'Motivation', emoji: '💪', color: 'bg-green-100 text-green-800' },
  vent: { label: 'Vent', emoji: '😤', color: 'bg-red-100 text-red-800' },
  'daily-wins': { label: 'Daily Wins', emoji: '🎉', color: 'bg-yellow-100 text-yellow-800' },
  advice: { label: 'Advice', emoji: '💡', color: 'bg-blue-100 text-blue-800' },
  general: { label: 'General', emoji: '💬', color: 'bg-gray-100 text-gray-800' },
  study: { label: 'Study', emoji: '📚', color: 'bg-purple-100 text-purple-800' },
  'mental-health': { label: 'Mental Health', emoji: '🧠', color: 'bg-pink-100 text-pink-800' },
  creative: { label: 'Creative', emoji: '🎨', color: 'bg-indigo-100 text-indigo-800' }
}

export default function PostCard({ post, onDelete }: PostCardProps) {
  const [isCommentDialogOpen, setIsCommentDialogOpen] = useState(false)
  const [newComment, setNewComment] = useState('')
  const { comments, userReactions, toggleReaction, toggleLike, addComment, deleteComment, likeComment } = useCommunityStore()
  
  const postComments = comments.filter(comment => comment.postId === post.id)
  const isReacted = (kind: ReactionKind) => userReactions.has(`${post.id}:${kind}`)
  
  const handleReaction = (kind: ReactionKind) => {
    toggleReaction(post.id, kind)
  }
  
  const handleAddComment = () => {
    if (newComment.trim()) {
      addComment(post.id, newComment.trim())
      setNewComment('')
    }
  }
  
  const handleDeleteComment = (commentId: string) => {
    deleteComment(commentId)
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        layout
      >
        <Card className="group hover:shadow-lg transition-all duration-200 border-gray-200 hover:border-blue-300">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center text-lg">
                  {post.avatar || '🙂'}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{post.author}</h3>
                  <p className="text-sm text-gray-500">
                    {formatDistanceToNow(post.createdAt, { addSuffix: true })}
                  </p>
                </div>
              </div>
              {onDelete && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity text-red-600 hover:text-red-700 hover:bg-red-50"
                  onClick={() => onDelete(post.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </CardHeader>
          
          <CardContent className="space-y-4">
            {/* Category Badge */}
            <div className="flex items-center gap-2">
              <Badge className={`text-xs ${categoryLabels[post.category]?.color || 'bg-gray-100 text-gray-800'}`}>
                <span className="mr-1">{categoryLabels[post.category]?.emoji || '💬'}</span>
                {categoryLabels[post.category]?.label || 'General'}
              </Badge>
            </div>
            
            <div className="whitespace-pre-wrap break-words text-gray-800 leading-relaxed">
              {post.content}
            </div>
            
            {post.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {post.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-xs">
                    #{tag}
                  </Badge>
                ))}
              </div>
            )}
            
            <div className="flex items-center justify-between pt-2 border-t border-gray-100">
              <div className="flex items-center gap-1">
                {/* Like Button */}
                <Button
                  size="sm"
                  variant="ghost"
                  className={`h-8 px-2 text-sm transition-all duration-200 ${
                    post.isLiked
                      ? 'bg-red-100 text-red-700 scale-110'
                      : 'hover:bg-gray-100'
                  }`}
                  onClick={() => toggleLike(post.id)}
                  aria-label={`Like (${post.likes})`}
                >
                  <span className="mr-1">❤️</span>
                  <span>{post.likes}</span>
                </Button>
                
                {/* Other Reactions */}
                {Object.entries(reactionEmojis).map(([kind, emoji]) => (
                  <Button
                    key={kind}
                    size="sm"
                    variant="ghost"
                    className={`h-8 px-2 text-sm transition-all duration-200 ${
                      isReacted(kind as ReactionKind)
                        ? 'bg-blue-100 text-blue-700 scale-110'
                        : 'hover:bg-gray-100'
                    }`}
                    onClick={() => handleReaction(kind as ReactionKind)}
                    aria-label={`${reactionLabels[kind as ReactionKind]} (${post.reactions[kind as ReactionKind]})`}
                  >
                    <span className="mr-1">{emoji}</span>
                    <span>{post.reactions[kind as ReactionKind]}</span>
                  </Button>
                ))}
              </div>
              
              <Button
                size="sm"
                variant="ghost"
                className="h-8 px-3 text-sm hover:bg-gray-100"
                onClick={() => setIsCommentDialogOpen(true)}
              >
                <MessageCircle className="h-4 w-4 mr-1" />
                {post.commentCount}
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Comments Dialog */}
      <Dialog open={isCommentDialogOpen} onOpenChange={setIsCommentDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader className="flex-shrink-0">
            <DialogTitle>Comments</DialogTitle>
          </DialogHeader>
          
          <div className="flex-1 overflow-y-auto space-y-4 py-4">
            {postComments.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <MessageCircle className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <p>No comments yet. Be the first to share your thoughts!</p>
              </div>
            ) : (
              postComments.map((comment) => (
                <div key={comment.id} className="flex gap-3 p-3 bg-gray-50 rounded-lg group">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-100 to-blue-100 flex items-center justify-center text-sm">
                    {comment.avatar || '🙂'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm text-gray-900">{comment.author}</span>
                      <span className="text-xs text-gray-500">
                        {formatDistanceToNow(comment.createdAt, { addSuffix: true })}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">
                      {comment.content}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 px-2 text-xs text-gray-500 hover:text-red-600"
                        onClick={() => likeComment(comment.id)}
                      >
                        <Heart className="h-3 w-3 mr-1" />
                        {comment.likes}
                      </Button>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 text-red-600 hover:text-red-700 hover:bg-red-50"
                    onClick={() => handleDeleteComment(comment.id)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              ))
            )}
          </div>
          
          <div className="flex-shrink-0 pt-4 border-t">
            <div className="flex gap-2">
              <Textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 min-h-[80px] resize-none"
              />
              <Button
                onClick={handleAddComment}
                disabled={!newComment.trim()}
                className="self-end"
              >
                Send
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
