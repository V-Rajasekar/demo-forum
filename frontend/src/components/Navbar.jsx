import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { motion, AnimatePresence } from 'framer-motion'
import { HiOutlineFire, HiOutlineSearch, HiOutlinePlus, HiOutlineLogout, HiOutlineUser } from 'react-icons/hi'

export default function Navbar() {
    const { user, signInWithGoogle, signOut } = useAuth()
    const [menuOpen, setMenuOpen] = useState(false)
    const [searchQuery, setSearchQuery] = useState('')
    const menuRef = useRef(null)
    const navigate = useNavigate()

    useEffect(() => {
        function handleClickOutside(e) {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setMenuOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    const handleSearch = (e) => {
        e.preventDefault()
        // Search could be implemented later
    }

    const avatarUrl = user?.user_metadata?.avatar_url || user?.user_metadata?.picture || ''
    const displayName = user?.user_metadata?.full_name || user?.user_metadata?.name || 'User'

    return (
        <nav className="navbar">
            <Link to="/" className="navbar-brand">
                <HiOutlineFire className="brand-icon" />
                Community Forum
            </Link>

            <form className="navbar-search" onSubmit={handleSearch}>
                <HiOutlineSearch className="search-icon" />
                <input
                    type="text"
                    placeholder="Search posts..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
            </form>

            <div className="navbar-actions">
                {user ? (
                    <>
                        <button className="btn btn-primary" onClick={() => navigate('/create')}>
                            <HiOutlinePlus />
                            New Post
                        </button>

                        <div className="user-menu" ref={menuRef}>
                            <img
                                src={avatarUrl}
                                alt={displayName}
                                className="user-avatar"
                                onClick={() => setMenuOpen(!menuOpen)}
                                referrerPolicy="no-referrer"
                            />

                            <AnimatePresence>
                                {menuOpen && (
                                    <motion.div
                                        className="user-menu-dropdown"
                                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                                        transition={{ duration: 0.15 }}
                                    >
                                        <Link
                                            to={`/profile/${user.id}`}
                                            onClick={() => setMenuOpen(false)}
                                        >
                                            <HiOutlineUser />
                                            {displayName}
                                        </Link>
                                        <div className="divider" />
                                        <button onClick={() => { signOut(); setMenuOpen(false) }}>
                                            <HiOutlineLogout />
                                            Sign Out
                                        </button>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </>
                ) : (
                    <button className="btn btn-google" onClick={signInWithGoogle}>
                        <svg viewBox="0 0 24 24">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                        </svg>
                        Sign in with Google
                    </button>
                )}
            </div>
        </nav>
    )
}
