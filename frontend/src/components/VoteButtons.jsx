import { motion } from 'framer-motion'
import { HiOutlineChevronUp, HiOutlineChevronDown } from 'react-icons/hi'
import { useAuth } from '../context/AuthContext'
import { API_URL } from '../lib/supabaseClient'
import toast from 'react-hot-toast'

export default function VoteButtons({ postId, upvotes, downvotes, userVote, onVoteChange, size = 'normal' }) {
    const { user, session } = useAuth()

    const score = (upvotes || 0) - (downvotes || 0)

    const handleVote = async (value) => {
        if (!user) {
            toast.error('Sign in to vote!')
            return
        }

        try {
            const res = await fetch(`${API_URL}/api/posts/${postId}/vote`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify({ value }),
            })

            if (!res.ok) throw new Error('Vote failed')
            const data = await res.json()

            if (onVoteChange) {
                onVoteChange(data.user_vote)
            }
        } catch (err) {
            toast.error('Failed to vote')
            console.error(err)
        }
    }

    return (
        <div className="post-vote-sidebar">
            <motion.button
                className={`vote-btn ${userVote === 1 ? 'upvoted' : ''}`}
                onClick={(e) => { e.stopPropagation(); handleVote(1) }}
                whileTap={{ scale: 1.3 }}
                transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                aria-label="Upvote"
            >
                <HiOutlineChevronUp />
            </motion.button>

            <motion.span
                className="vote-count"
                key={score}
                initial={{ scale: 1.2, color: userVote === 1 ? '#ff6b35' : userVote === -1 ? '#7b68ee' : '#e6edf3' }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 300 }}
            >
                {formatScore(score)}
            </motion.span>

            <motion.button
                className={`vote-btn ${userVote === -1 ? 'downvoted' : ''}`}
                onClick={(e) => { e.stopPropagation(); handleVote(-1) }}
                whileTap={{ scale: 1.3 }}
                transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                aria-label="Downvote"
            >
                <HiOutlineChevronDown />
            </motion.button>
        </div>
    )
}

function formatScore(n) {
    if (Math.abs(n) >= 1000) {
        return (n / 1000).toFixed(1) + 'k'
    }
    return n.toString()
}
