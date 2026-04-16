import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { HiOutlineChatAlt2, HiOutlineShare, HiOutlineBookmark } from 'react-icons/hi'
import VoteButtons from './VoteButtons.jsx'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'

export default function PostCard({ post, index = 0, onVoteChange }) {
    const profile = post.profiles || {}
    const timeAgo = formatDistanceToNow(new Date(post.created_at), { addSuffix: true })
    const flairClass = `flair-${(post.flair || 'discussion').toLowerCase()}`

    const handleShare = (e) => {
        e.stopPropagation()
        navigator.clipboard.writeText(`${window.location.origin}/post/${post.id}`)
        toast.success('Link copied!')
    }

    return (
        <motion.div
            className="post-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05, duration: 0.3 }}
        >
            <VoteButtons
                postId={post.id}
                upvotes={post.upvotes}
                downvotes={post.downvotes}
                userVote={post.user_vote}
                onVoteChange={(newVote) => onVoteChange && onVoteChange(post.id, newVote)}
            />

            <div className="post-card-body">
                <div className="post-meta">
                    {post.flair && (
                        <span className={`post-flair ${flairClass}`}>{post.flair}</span>
                    )}
                    <span>Posted by</span>
                    <Link to={`/profile/${post.author_id}`} className="author" onClick={(e) => e.stopPropagation()}>
                        {profile.display_name || profile.username || 'Anonymous'}
                    </Link>
                    <span>•</span>
                    <span>{timeAgo}</span>
                </div>

                <Link to={`/post/${post.id}`} style={{ textDecoration: 'none' }}>
                    <h3 className="post-title">{post.title}</h3>
                </Link>

                {post.body && (
                    <p className="post-preview">{post.body}</p>
                )}

                {post.image_url && (
                    <Link to={`/post/${post.id}`}>
                        <img
                            src={post.image_url}
                            alt={post.title}
                            className="post-image-preview"
                            loading="lazy"
                        />
                    </Link>
                )}

                <div className="post-actions">
                    <Link to={`/post/${post.id}`} className="post-action-btn">
                        <HiOutlineChatAlt2 />
                        {post.comment_count || 0} Comments
                    </Link>
                    <button className="post-action-btn" onClick={handleShare}>
                        <HiOutlineShare />
                        Share
                    </button>
                    <button className="post-action-btn" onClick={(e) => e.stopPropagation()}>
                        <HiOutlineBookmark />
                        Save
                    </button>
                </div>
            </div>
        </motion.div>
    )
}
