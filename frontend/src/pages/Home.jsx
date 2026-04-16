import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import PostCard from '../components/PostCard.jsx'
import { API_URL } from '../lib/supabaseClient'
import { motion } from 'framer-motion'
import { HiOutlineFire, HiOutlineTrendingUp, HiOutlineClock, HiOutlineSparkles } from 'react-icons/hi'

const SORT_OPTIONS = [
    { key: 'hot', label: 'Hot', icon: <HiOutlineFire /> },
    { key: 'new', label: 'New', icon: <HiOutlineClock /> },
    { key: 'top', label: 'Top', icon: <HiOutlineTrendingUp /> },
]

export default function Home() {
    const { user, signInWithGoogle } = useAuth()
    const [posts, setPosts] = useState([])
    const [sort, setSort] = useState('hot')
    const [loading, setLoading] = useState(true)

    const fetchPosts = useCallback(async () => {
        setLoading(true)
        try {
            const res = await fetch(`${API_URL}/api/posts?sort=${sort}&limit=30`)
            if (!res.ok) throw new Error('Failed to fetch')
            const data = await res.json()
            setPosts(data.posts || [])
        } catch (err) {
            console.error('Failed to load posts:', err)
            setPosts([])
        } finally {
            setLoading(false)
        }
    }, [sort])

    useEffect(() => {
        fetchPosts()
    }, [fetchPosts])

    const handleVoteChange = (postId, newVote) => {
        setPosts(prev =>
            prev.map(p => {
                if (p.id !== postId) return p
                const oldVote = p.user_vote || 0
                let upDelta = 0, downDelta = 0
                // Remove old vote effect
                if (oldVote === 1) upDelta--
                if (oldVote === -1) downDelta--
                // Add new vote effect
                if (newVote === 1) upDelta++
                if (newVote === -1) downDelta++
                return {
                    ...p,
                    user_vote: newVote,
                    upvotes: (p.upvotes || 0) + upDelta,
                    downvotes: (p.downvotes || 0) + downDelta,
                }
            })
        )
    }

    return (
        <div className="feed-layout">
            <div className="feed-main">
                {/* Sort Tabs */}
                <div className="sort-tabs">
                    {SORT_OPTIONS.map(opt => (
                        <button
                            key={opt.key}
                            className={`sort-tab ${sort === opt.key ? 'active' : ''}`}
                            onClick={() => setSort(opt.key)}
                        >
                            {opt.icon}
                            {opt.label}
                        </button>
                    ))}
                </div>

                {/* Posts */}
                {loading ? (
                    <div className="loading-spinner">
                        <div className="spinner" />
                    </div>
                ) : posts.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-state-icon">
                            <HiOutlineSparkles />
                        </div>
                        <h3>No posts yet</h3>
                        <p>Be the first to start a conversation!</p>
                        {!user && (
                            <button className="btn btn-primary" onClick={signInWithGoogle}>
                                Sign in to Post
                            </button>
                        )}
                    </div>
                ) : (
                    posts.map((post, i) => (
                        <PostCard
                            key={post.id}
                            post={post}
                            index={i}
                            onVoteChange={handleVoteChange}
                        />
                    ))
                )}
            </div>

            {/* Sidebar */}
            <aside className="feed-sidebar">
                <div className="sidebar-widget">
                    <div className="sidebar-widget-header">
                        🎬 About this Community
                    </div>
                    <div className="sidebar-widget-body">
                        <p>
                            Welcome to our community forum! Share posts, memes, photos, and
                            discuss everything about the channel.
                        </p>
                        <div className="sidebar-stat">
                            <span className="sidebar-stat-label">Members</span>
                            <span className="sidebar-stat-value">🔥 Growing</span>
                        </div>
                        <div className="sidebar-stat">
                            <span className="sidebar-stat-label">Created</span>
                            <span className="sidebar-stat-value">Feb 2026</span>
                        </div>
                        {!user && (
                            <button
                                className="btn btn-primary"
                                style={{ width: '100%', marginTop: 12, justifyContent: 'center' }}
                                onClick={signInWithGoogle}
                            >
                                Join Community
                            </button>
                        )}
                    </div>
                </div>

                <div className="sidebar-widget">
                    <div className="sidebar-widget-header">
                        📋 Community Rules
                    </div>
                    <div className="sidebar-widget-body">
                        <ol className="sidebar-rules">
                            <li>Be respectful to all members</li>
                            <li>No spam or self-promotion</li>
                            <li>Use appropriate flairs for your posts</li>
                            <li>No NSFW content</li>
                            <li>Have fun and share the love! ❤️</li>
                        </ol>
                    </div>
                </div>
            </aside>
        </div>
    )
}
