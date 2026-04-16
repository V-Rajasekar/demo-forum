import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase, API_URL } from '../lib/supabaseClient'
import { useDropzone } from 'react-dropzone'
import { motion } from 'framer-motion'
import { HiOutlinePhotograph, HiOutlineX } from 'react-icons/hi'
import toast from 'react-hot-toast'

const FLAIRS = ['Discussion', 'Meme', 'Question', 'Media', 'Announcement']

export default function CreatePost() {
    const { user, session, signInWithGoogle } = useAuth()
    const navigate = useNavigate()
    const [title, setTitle] = useState('')
    const [body, setBody] = useState('')
    const [flair, setFlair] = useState('Discussion')
    const [imageUrl, setImageUrl] = useState('')
    const [uploading, setUploading] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [imagePreview, setImagePreview] = useState(null)

    const onDrop = useCallback(async (acceptedFiles) => {
        const file = acceptedFiles[0]
        if (!file) return

        // Preview
        const reader = new FileReader()
        reader.onload = (e) => setImagePreview(e.target.result)
        reader.readAsDataURL(file)

        // Upload
        setUploading(true)
        try {
            const ext = file.name.split('.').pop()
            const filePath = `${user.id}/${Date.now()}.${ext}`

            const { error: uploadError } = await supabase.storage
                .from('media')
                .upload(filePath, file, { contentType: file.type })

            if (uploadError) throw uploadError

            const { data: { publicUrl } } = supabase.storage
                .from('media')
                .getPublicUrl(filePath)

            setImageUrl(publicUrl)
            toast.success('Image uploaded!')
        } catch (err) {
            toast.error('Upload failed')
            console.error(err)
            setImagePreview(null)
        } finally {
            setUploading(false)
        }
    }, [user])

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 'image/*': ['.jpg', '.jpeg', '.png', '.gif', '.webp'] },
        maxFiles: 1,
        maxSize: 10 * 1024 * 1024,
        disabled: !user,
    })

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!title.trim()) {
            toast.error('Title is required')
            return
        }

        setSubmitting(true)
        try {
            const res = await fetch(`${API_URL}/api/posts`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify({
                    title: title.trim(),
                    body: body.trim(),
                    image_url: imageUrl || null,
                    flair,
                }),
            })

            if (!res.ok) throw new Error('Failed to create post')
            const newPost = await res.json()
            toast.success('Post created! 🎉')
            navigate(`/post/${newPost.id}`)
        } catch (err) {
            toast.error('Failed to create post')
            console.error(err)
        } finally {
            setSubmitting(false)
        }
    }

    const removeImage = () => {
        setImageUrl('')
        setImagePreview(null)
    }

    if (!user) {
        return (
            <div className="create-post-page">
                <div className="empty-state">
                    <h3>Sign in to create a post</h3>
                    <p>Join the community and start sharing!</p>
                    <button className="btn btn-primary" onClick={signInWithGoogle}>
                        Sign in with Google
                    </button>
                </div>
            </div>
        )
    }

    return (
        <motion.div
            className="create-post-page"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
        >
            <h1>Create a Post</h1>

            <form className="create-post-form" onSubmit={handleSubmit}>
                <div className="form-group">
                    <label htmlFor="flair">Flair</label>
                    <select id="flair" value={flair} onChange={(e) => setFlair(e.target.value)}>
                        {FLAIRS.map(f => (
                            <option key={f} value={f}>{f}</option>
                        ))}
                    </select>
                </div>

                <div className="form-group">
                    <label htmlFor="title">Title *</label>
                    <input
                        id="title"
                        type="text"
                        placeholder="An interesting title..."
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        maxLength={300}
                        required
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="body">Body <span style={{ color: 'var(--text-tertiary)', fontWeight: 400 }}>(supports markdown)</span></label>
                    <textarea
                        id="body"
                        placeholder="What's on your mind? You can use **markdown** for formatting."
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                    />
                </div>

                <div className="form-group">
                    <label>Image / Meme</label>
                    {!imagePreview ? (
                        <div {...getRootProps()} className={`dropzone ${isDragActive ? 'active' : ''}`}>
                            <input {...getInputProps()} />
                            <div className="dropzone-icon"><HiOutlinePhotograph /></div>
                            <div className="dropzone-text">
                                {uploading ? (
                                    'Uploading...'
                                ) : isDragActive ? (
                                    'Drop it here!'
                                ) : (
                                    <>Drag & drop an image, or <span>click to browse</span></>
                                )}
                            </div>
                            <div className="dropzone-hint">JPG, PNG, GIF, WebP — Max 10MB</div>
                        </div>
                    ) : (
                        <div className="image-preview">
                            <img src={imagePreview} alt="Preview" />
                            <button type="button" className="image-preview-remove" onClick={removeImage}>
                                <HiOutlineX />
                            </button>
                        </div>
                    )}
                </div>

                <div className="form-actions">
                    <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>
                        Cancel
                    </button>
                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={!title.trim() || submitting || uploading}
                    >
                        {submitting ? 'Posting...' : '🚀 Post'}
                    </button>
                </div>
            </form>
        </motion.div>
    )
}
