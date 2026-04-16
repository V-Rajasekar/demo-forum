import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { API_URL } from '../lib/supabaseClient'
import PostCard from '../components/PostCard.jsx'
import { motion } from 'framer-motion'
import { HiOutlineArrowLeft } from 'react-icons/hi'

export default function Profile() {
    const { id } = useParams()
    const [profile, setProfile] = useState(null)
    const [posts, setPosts] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetchProfile = async () => {
            setLoading(true)
            try {
                const [profileRes, postsRes] = await Promise.all([
                    fetch(`${API_URL}/api/profiles/${id}`),
                    fetch(`${API_URL}/api/posts?author_id=${id}&limit=50`),
                ])

                if (profileRes.ok) {
                    setProfile(await profileRes.json())
                }
                if (postsRes.ok) {
                    const data = await postsRes.json()
                    setPosts(data.posts || [])
                }
            } catch (err) {
                console.error(err)
            } finally {
                setLoading(false)
            }
        }
        fetchProfile()
    }, [id])

    const handleVoteChange = (postId, newVote) => {
        setPosts(prev =>
            prev.map(p => {
                if (p.id !== postId) return p
                const oldVote = p.user_vote || 0
                let upDelta = 0, downDelta = 0
                if (oldVote === 1) upDelta--
                if (oldVote === -1) downDelta--
                if (newVote === 1) upDelta++
                if (newVote === -1) downDelta++
                return { ...p, user_vote: newVote, upvotes: (p.upvotes || 0) + upDelta, downvotes: (p.downvotes || 0) + downDelta }
            })
        )
    }

    if (loading) {
        return (
            <div className="profile-page">
                <div className="loading-spinner"><div className="spinner" /></div>
            </div>
        )
    }

    if (!profile) {
        return (
            <div className="profile-page">
                <div className="empty-state">
                    <h3>User not found</h3>
                    <Link to="/" className="btn btn-primary" style={{ marginTop: 12 }}>
                        <HiOutlineArrowLeft /> Back to Feed
                    </Link>
                </div>
            </div>
        )
    }

    const totalKarma = posts.reduce((sum, p) => sum + (p.upvotes || 0) - (p.downvotes || 0), 0)

    return (
        <motion.div
            className="profile-page"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
        >
            <Link to="/" className="btn btn-ghost" style={{ marginBottom: 12 }}>
                <HiOutlineArrowLeft /> Back
            </Link>

            <div className="profile-header">
                <img
                    src={profile.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${profile.display_name || 'U'}`}
                    alt={profile.display_name}
                    className="profile-avatar"
                    referrerPolicy="no-referrer"
                />
                <div className="profile-info">
                    <h1>{profile.display_name || profile.username || 'Anonymous'}</h1>
                    {profile.username && (
                        <div className="username">@{profile.username}</div>
                    )}
                    <div className="profile-stats">
                        <div className="profile-stat">
                            <div className="profile-stat-value">{posts.length}</div>
                            <div className="profile-stat-label">Posts</div>
                        </div>
                        <div className="profile-stat">
                            <div className="profile-stat-value">{totalKarma}</div>
                            <div className="profile-stat-label">Karma</div>
                        </div>
                    </div>
                </div>
            </div>

            <h2 style={{ fontSize: '1.1rem', marginBottom: 16, color: 'var(--text-secondary)' }}>
                Posts by {profile.display_name || 'user'}
            </h2>

            {posts.length === 0 ? (
                <div className="empty-state">
                    <h3>No posts yet</h3>
                </div>
            ) : (
                posts.map((post, i) => (
                    <PostCard key={post.id} post={post} index={i} onVoteChange={handleVoteChange} />
                ))
            )}
        </motion.div>
    )
}
