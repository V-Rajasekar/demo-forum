import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { API_URL } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import VoteButtons from '../components/VoteButtons.jsx'
import CommentThread from '../components/CommentThread.jsx'
import { formatDistanceToNow } from 'date-fns'
import { motion } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import { HiOutlineArrowLeft, HiOutlineShare, HiOutlineTrash } from 'react-icons/hi'
import toast from 'react-hot-toast'

export default function PostDetail() {
    const { id } = useParams()
    const { user, session } = useAuth()
    const [post, setPost] = useState(null)
    const [comments, setComments] = useState([])
    const [loading, setLoading] = useState(true)
    const [userVote, setUserVote] = useState(null)

    const fetchPost = useCallback(async () => {
        try {
            const res = await fetch(`${API_URL}/api/posts/${id}`)
            if (!res.ok) throw new Error('Post not found')
            const data = await res.json()
            setPost(data)
        } catch (err) {
            console.error(err)
        }
    }, [id])

    const fetchComments = useCallback(async () => {
        try {
            const res = await fetch(`${API_URL}/api/posts/${id}/comments`)
            if (!res.ok) throw new Error('Failed to fetch comments')
            const data = await res.json()
            setComments(data.comments || [])
        } catch (err) {
            console.error(err)
        }
    }, [id])

    const fetchVote = useCallback(async () => {
        if (!session) return
        try {
            const res = await fetch(`${API_URL}/api/posts/${id}/votes`, {
                headers: { Authorization: `Bearer ${session.access_token}` },
            })
            if (res.ok) {
                const data = await res.json()
                setUserVote(data.user_vote)
            }
        } catch (err) {
            // silent
        }
    }, [id, session])

    useEffect(() => {
        const load = async () => {
            setLoading(true)
            await Promise.all([fetchPost(), fetchComments(), fetchVote()])
            setLoading(false)
        }
        load()
    }, [fetchPost, fetchComments, fetchVote])

    const handleVoteChange = (newVote) => {
        if (!post) return
        const oldVote = userVote || 0
        let upDelta = 0, downDelta = 0
        if (oldVote === 1) upDelta--
        if (oldVote === -1) downDelta--
        if (newVote === 1) upDelta++
        if (newVote === -1) downDelta++
        setPost(p => ({
            ...p,
            upvotes: (p.upvotes || 0) + upDelta,
            downvotes: (p.downvotes || 0) + downDelta,
        }))
        setUserVote(newVote)
    }

    const handleDelete = async () => {
        if (!confirm('Delete this post?')) return
        try {
            const res = await fetch(`${API_URL}/api/posts/${id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${session.access_token}` },
            })
            if (!res.ok) throw new Error('Delete failed')
            toast.success('Post deleted')
            window.location.href = '/'
        } catch (err) {
            toast.error('Failed to delete post')
        }
    }

    const handleShare = () => {
        navigator.clipboard.writeText(window.location.href)
        toast.success('Link copied!')
    }

    if (loading) {
        return (
            <div className="post-detail">
                <div className="loading-spinner"><div className="spinner" /></div>
            </div>
        )
    }

    if (!post) {
        return (
            <div className="post-detail">
                <div className="empty-state">
                    <h3>Post not found</h3>
                    <Link to="/" className="btn btn-primary" style={{ marginTop: 12 }}>
                        <HiOutlineArrowLeft /> Back to Feed
                    </Link>
                </div>
            </div>
        )
    }

    const profile = post.profiles || {}
    const timeAgo = formatDistanceToNow(new Date(post.created_at), { addSuffix: true })
    const flairClass = `flair-${(post.flair || 'discussion').toLowerCase()}`
    const isAuthor = user && user.id === post.author_id

    return (
        <motion.div
            className="post-detail"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
        >
            <Link to="/" className="btn btn-ghost" style={{ marginBottom: 12 }}>
                <HiOutlineArrowLeft /> Back
            </Link>

            <div className="post-detail-card">
                <div className="post-meta">
                    {post.flair && <span className={`post-flair ${flairClass}`}>{post.flair}</span>}
                    <span>Posted by</span>
                    <Link to={`/profile/${post.author_id}`} className="author">
                        {profile.display_name || profile.username || 'Anonymous'}
                    </Link>
                    <span>•</span>
                    <span>{timeAgo}</span>
                </div>

                <h1 className="post-title">{post.title}</h1>

                {post.image_url && (
                    <img src={post.image_url} alt={post.title} className="post-detail-image" />
                )}

                {post.body && (
                    <div className="post-detail-body">
                        <ReactMarkdown>{post.body}</ReactMarkdown>
                    </div>
                )}

                <div className="post-detail-footer">
                    <VoteButtons
                        postId={post.id}
                        upvotes={post.upvotes}
                        downvotes={post.downvotes}
                        userVote={userVote}
                        onVoteChange={handleVoteChange}
                    />
                    <button className="post-action-btn" onClick={handleShare}>
                        <HiOutlineShare /> Share
                    </button>
                    {isAuthor && (
                        <button className="post-action-btn" onClick={handleDelete} style={{ color: '#f85149' }}>
                            <HiOutlineTrash /> Delete
                        </button>
                    )}
                </div>
            </div>

            <CommentThread
                comments={comments}
                postId={post.id}
                onCommentAdded={fetchComments}
            />
        </motion.div>
    )
}
