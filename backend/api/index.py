from fastapi import FastAPI, HTTPException, Depends, UploadFile, File, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
from supabase import create_client, Client
import os
import uuid
from dotenv import load_dotenv

load_dotenv()


app = FastAPI(title="Forum API", version="1.0.0")
FRONTEND_ORIGIN = "https://demo-forum-frontend.netlify.app"
# CORS — allow frontend origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
       FRONTEND_ORIGIN,
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Supabase clients
SUPABASE_URL = os.getenv("SUPABASE_URL", "")
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_KEY", "")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
supabase_admin: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)


# ── Pydantic Models ─────────────────────────────────────────

class PostCreate(BaseModel):
    title: str
    body: Optional[str] = ""
    image_url: Optional[str] = None
    flair: Optional[str] = "Discussion"


class CommentCreate(BaseModel):
    body: str
    parent_id: Optional[str] = None


class VoteCreate(BaseModel):
    value: int  # 1 or -1


# ── Auth Helper ──────────────────────────────────────────────

async def get_current_user(authorization: str = Header(None)):
    """Extract user from Supabase JWT token."""
    if not authorization:
        raise HTTPException(status_code=401, detail="Missing authorization header")

    token = authorization.replace("Bearer ", "")
    try:
        user_response = supabase.auth.get_user(token)
        if not user_response or not user_response.user:
            raise HTTPException(status_code=401, detail="Invalid token")
        return user_response.user
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Authentication failed: {str(e)}")


# ── Health Check ─────────────────────────────────────────────

@app.get("/api/health")
async def health_check():
    return {"status": "ok", "message": "Forum API is running"}


# ── Posts ────────────────────────────────────────────────────

@app.get("/api/posts")
async def get_posts(
    sort: str = "new",
    limit: int = 20,
    offset: int = 0,
    author_id: Optional[str] = None,
):
    """Get all posts with author profile info, sorted by new/hot/top."""
    try:
        query = supabase.table("posts").select(
            "*, profiles!posts_author_id_fkey(id, username, display_name, avatar_url)"
        )

        if author_id:
            query = query.eq("author_id", author_id)

        if sort == "new":
            query = query.order("created_at", desc=True)
        elif sort == "top":
            query = query.order("upvotes", desc=True)
        elif sort == "hot":
            # Hot = high score + recent
            query = query.order("upvotes", desc=True).order("created_at", desc=True)

        query = query.range(offset, offset + limit - 1)
        result = query.execute()
        return {"posts": result.data, "count": len(result.data)}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/posts/{post_id}")
async def get_post(post_id: str):
    """Get a single post by ID with author profile."""
    try:
        result = (
            supabase.table("posts")
            .select("*, profiles!posts_author_id_fkey(id, username, display_name, avatar_url)")
            .eq("id", post_id)
            .single()
            .execute()
        )
        return result.data
    except Exception as e:
        raise HTTPException(status_code=404, detail="Post not found")


@app.post("/api/posts")
async def create_post(post: PostCreate, user=Depends(get_current_user)):
    """Create a new post (authenticated)."""
    try:
        result = (
            supabase_admin.table("posts")
            .insert({
                "title": post.title,
                "body": post.body,
                "image_url": post.image_url,
                "flair": post.flair,
                "author_id": user.id,
            })
            .execute()
        )
        return result.data[0]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/api/posts/{post_id}")
async def delete_post(post_id: str, user=Depends(get_current_user)):
    """Delete own post (authenticated)."""
    try:
        # Verify ownership
        post = (
            supabase.table("posts")
            .select("author_id")
            .eq("id", post_id)
            .single()
            .execute()
        )
        if post.data["author_id"] != user.id:
            raise HTTPException(status_code=403, detail="Not your post")

        supabase_admin.table("posts").delete().eq("id", post_id).execute()
        return {"message": "Post deleted"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── Comments ─────────────────────────────────────────────────

@app.get("/api/posts/{post_id}/comments")
async def get_comments(post_id: str):
    """Get all comments for a post with author profiles."""
    try:
        result = (
            supabase.table("comments")
            .select("*, profiles!comments_author_id_fkey(id, username, display_name, avatar_url)")
            .eq("post_id", post_id)
            .order("created_at", desc=False)
            .execute()
        )
        return {"comments": result.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/posts/{post_id}/comments")
async def create_comment(
    post_id: str, comment: CommentCreate, user=Depends(get_current_user)
):
    """Add a comment to a post (authenticated)."""
    try:
        data = {
            "body": comment.body,
            "post_id": post_id,
            "author_id": user.id,
        }
        if comment.parent_id:
            data["parent_id"] = comment.parent_id

        result = supabase_admin.table("comments").insert(data).execute()
        return result.data[0]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── Votes ────────────────────────────────────────────────────

@app.get("/api/posts/{post_id}/votes")
async def get_post_votes(post_id: str, authorization: str = Header(None)):
    """Get vote counts and current user's vote for a post."""
    try:
        post = (
            supabase.table("posts")
            .select("upvotes, downvotes")
            .eq("id", post_id)
            .single()
            .execute()
        )

        user_vote = None
        if authorization:
            token = authorization.replace("Bearer ", "")
            try:
                user_response = supabase.auth.get_user(token)
                if user_response and user_response.user:
                    vote = (
                        supabase.table("votes")
                        .select("value")
                        .eq("post_id", post_id)
                        .eq("user_id", user_response.user.id)
                        .execute()
                    )
                    if vote.data:
                        user_vote = vote.data[0]["value"]
            except Exception:
                pass

        return {
            "upvotes": post.data["upvotes"],
            "downvotes": post.data["downvotes"],
            "score": post.data["upvotes"] - post.data["downvotes"],
            "user_vote": user_vote,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/posts/{post_id}/vote")
async def vote_on_post(
    post_id: str, vote: VoteCreate, user=Depends(get_current_user)
):
    """Upvote or downvote a post. Toggles if same vote exists."""
    if vote.value not in (-1, 1):
        raise HTTPException(status_code=400, detail="Vote must be 1 or -1")

    try:
        # Check existing vote
        existing = (
            supabase.table("votes")
            .select("id, value")
            .eq("user_id", user.id)
            .eq("post_id", post_id)
            .execute()
        )

        if existing.data:
            if existing.data[0]["value"] == vote.value:
                # Same vote = remove it (toggle off)
                supabase_admin.table("votes").delete().eq(
                    "id", existing.data[0]["id"]
                ).execute()
                return {"message": "Vote removed", "user_vote": None}
            else:
                # Different vote = update
                supabase_admin.table("votes").update({"value": vote.value}).eq(
                    "id", existing.data[0]["id"]
                ).execute()
                return {"message": "Vote updated", "user_vote": vote.value}
        else:
            # New vote
            supabase_admin.table("votes").insert(
                {"user_id": user.id, "post_id": post_id, "value": vote.value}
            ).execute()
            return {"message": "Vote recorded", "user_vote": vote.value}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── Media Upload ─────────────────────────────────────────────

@app.post("/api/upload")
async def upload_media(
    file: UploadFile = File(...), user=Depends(get_current_user)
):
    """Upload an image/media file to Supabase Storage."""
    allowed_types = ["image/jpeg", "image/png", "image/gif", "image/webp", "video/mp4"]
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"File type '{file.content_type}' not allowed",
        )

    # Max 10MB
    contents = await file.read()
    if len(contents) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 10MB)")

    try:
        ext = file.filename.split(".")[-1] if file.filename else "jpg"
        file_path = f"{user.id}/{uuid.uuid4()}.{ext}"

        supabase_admin.storage.from_("media").upload(
            file_path,
            contents,
            file_options={"content-type": file.content_type},
        )

        public_url = supabase_admin.storage.from_("media").get_public_url(file_path)
        return {"url": public_url, "path": file_path}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── User Profile ─────────────────────────────────────────────

@app.get("/api/profiles/{user_id}")
async def get_profile(user_id: str):
    """Get a user's profile."""
    try:
        result = (
            supabase.table("profiles")
            .select("*")
            .eq("id", user_id)
            .single()
            .execute()
        )
        return result.data
    except Exception as e:
        raise HTTPException(status_code=404, detail="Profile not found")


@app.get("/api/me")
async def get_my_profile(user=Depends(get_current_user)):
    """Get current authenticated user's profile."""
    try:
        result = (
            supabase.table("profiles")
            .select("*")
            .eq("id", user.id)
            .single()
            .execute()
        )
        return result.data
    except Exception as e:
        raise HTTPException(status_code=404, detail="Profile not found")

@app.get("/api/cors-test")
async def cors_test():
    return {"message": "cors ok"}