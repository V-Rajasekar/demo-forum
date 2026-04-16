import { useState } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { useAuth } from '../context/AuthContext'
import { API_URL } from '../lib/supabaseClient'
import toast from 'react-hot-toast'
import { motion, AnimatePresence } from 'framer-motion'

export default function CommentThread({ comments, postId, onCommentAdded }) {
    const { user, session } = useAuth()
    const [newComment, setNewComment] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [replyingTo, setReplyingTo] = useState(null)
    const [replyText, setReplyText] = useState('')

    const handleSubmitComment = async (e, parentId = null) => {
        e.preventDefault()
        const text = parentId ? replyText : newComment
        if (!text.trim()) return

        if (!user) {
            toast.error('Sign in to comment!')
            return
        }

        setSubmitting(true)
        try {
            const res = await fetch(`${API_URL}/api/posts/${postId}/comments`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify({
                    body: text.trim(),
                    parent_id: parentId,
                }),
            })

            if (!res.ok) throw new Error('Failed to post comment')

            if (parentId) {
                setReplyText('')
                setReplyingTo(null)
            } else {
                setNewComment('')
            }
            toast.success('Comment posted!')
            if (onCommentAdded) onCommentAdded()
        } catch (err) {
            toast.error('Failed to post comment')
            console.error(err)
        } finally {
            setSubmitting(false)
        }
    }

    // Build threaded comments
    const topLevel = comments.filter(c => !c.parent_id)
    const replies = comments.filter(c => c.parent_id)
    const replyMap = {}
    replies.forEach(r => {
        if (!replyMap[r.parent_id]) replyMap[r.parent_id] = []
        replyMap[r.parent_id].push(r)
    })

    return (
        <div className="comments-section">
            <div className="comments-header">
                💬 {comments.length} Comment{comments.length !== 1 ? 's' : ''}
            </div>

            {user ? (
                <form className="comment-form" onSubmit={(e) => handleSubmitComment(e)}>
                    <textarea
                        placeholder="What are your thoughts?"
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                    />
                    <div className="comment-form-actions">
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={!newComment.trim() || submitting}
                        >
                            {submitting ? 'Posting...' : 'Comment'}
                        </button>
                    </div>
                </form>
            ) : (
                <div className="login-prompt">
                    <p>Sign in to join the conversation</p>
                </div>
            )}

            {topLevel.length === 0 ? (
                <div className="no-comments">No comments yet. Be the first!</div>
            ) : (
                <AnimatePresence>
                    {topLevel.map((comment, i) => (
                        <CommentItem
                            key={comment.id}
                            comment={comment}
                            replies={replyMap[comment.id] || []}
                            replyMap={replyMap}
                            index={i}
                            replyingTo={replyingTo}
                            setReplyingTo={setReplyingTo}
                            replyText={replyText}
                            setReplyText={setReplyText}
                            onReplySubmit={handleSubmitComment}
                            submitting={submitting}
                        />
                    ))}
                </AnimatePresence>
            )}
        </div>
    )
}

function CommentItem({ comment, replies, replyMap, index, replyingTo, setReplyingTo, replyText, setReplyText, onReplySubmit, submitting, depth = 0 }) {
    const profile = comment.profiles || {}
    const timeAgo = formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })

    return (
        <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.03 }}
            style={{ marginLeft: depth * 24 }}
        >
            <div className="comment">
                <img
                    src={profile.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${profile.display_name || 'A'}`}
                    alt=""
                    className="comment-avatar"
                    referrerPolicy="no-referrer"
                />
                <div className="comment-content">
                    <div className="comment-meta">
                        <span className="author">{profile.display_name || profile.username || 'Anonymous'}</span>
                        <span>•</span>
                        <span>{timeAgo}</span>
                    </div>
                    <div className="comment-body">{comment.body}</div>
                    <div className="comment-actions">
                        <button
                            className="post-action-btn"
                            onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}
                        >
                            Reply
                        </button>
                    </div>

                    {replyingTo === comment.id && (
                        <form className="comment-form" style={{ marginTop: 8 }} onSubmit={(e) => onReplySubmit(e, comment.id)}>
                            <textarea
                                placeholder={`Reply to ${profile.display_name || 'user'}...`}
                                value={replyText}
                                onChange={(e) => setReplyText(e.target.value)}
                                autoFocus
                                style={{ minHeight: 60 }}
                            />
                            <div className="comment-form-actions">
                                <button className="btn btn-ghost" type="button" onClick={() => setReplyingTo(null)}>
                                    Cancel
                                </button>
                                <button
                                    className="btn btn-primary"
                                    type="submit"
                                    disabled={!replyText.trim() || submitting}
                                >
                                    Reply
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>

            {replies.map((reply, i) => (
                <CommentItem
                    key={reply.id}
                    comment={reply}
                    replies={replyMap[reply.id] || []}
                    replyMap={replyMap}
                    index={i}
                    replyingTo={replyingTo}
                    setReplyingTo={setReplyingTo}
                    replyText={replyText}
                    setReplyText={setReplyText}
                    onReplySubmit={onReplySubmit}
                    submitting={submitting}
                    depth={depth + 1}
                />
            ))}
        </motion.div>
    )
}
