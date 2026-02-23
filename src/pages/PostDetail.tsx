import { useEffect, useState, FormEvent } from 'react';
import { useParams, Link } from 'react-router-dom';
import { format } from 'date-fns';
import { User, Calendar, Heart, MessageSquare, Share2, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface Comment {
  _id: string;
  userId: { _id: string; name: string; profileImage?: string };
  content: string;
  createdAt: string;
}

interface Post {
  _id: string;
  title: string;
  content: string;
  author: { _id: string; name: string; profileImage?: string };
  createdAt: string;
  coverImage?: string;
  likes: string[];
  tags: string[];
  category?: string;
}

export default function PostDetail() {
  const { id } = useParams();
  const { user, token } = useAuth();
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isLiked, setIsLiked] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [postRes, commentsRes] = await Promise.all([
          fetch(`/api/posts/${id}`),
          fetch(`/api/posts/${id}/comments`)
        ]);

        if (!postRes.ok) throw new Error('Post not found');

        const postData = await postRes.json();
        setPost(postData);
        setComments(await commentsRes.json());
        
        if (user && postData.likes.includes(user.id)) {
          setIsLiked(true);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [id, user]);

  const handleLike = async () => {
    if (!user) return alert('Please login to like posts');

    try {
      const res = await fetch(`/api/posts/${id}/like`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (res.ok) {
        const data = await res.json();
        setPost(prev => prev ? { ...prev, likes: data.likes } : null);
        setIsLiked(!isLiked);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return alert('Please login to comment');
    if (!newComment.trim()) return;

    try {
      const res = await fetch(`/api/posts/${id}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ content: newComment })
      });

      if (res.ok) {
        const comment = await res.json();
        setComments([comment, ...comments]);
        setNewComment('');
      }
    } catch (error) {
      console.error(error);
    }
  };

  if (isLoading) return <div className="container mx-auto px-4 py-12 text-center">Loading...</div>;
  if (!post) return <div className="container mx-auto px-4 py-12 text-center">Post not found</div>;

  return (
    <article className="container mx-auto px-4 py-12 max-w-3xl">
      <header className="mb-8 space-y-6">
        {post.category && (
          <span className="inline-block px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-sm font-medium">
            {post.category}
          </span>
        )}
        
        <h1 className="text-4xl md:text-5xl font-bold leading-tight text-foreground">
          {post.title}
        </h1>

        <div className="flex items-center justify-between border-b pb-8">
          <div className="flex items-center gap-4 text-muted-foreground">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center overflow-hidden">
                {post.author.profileImage ? (
                  <img src={post.author.profileImage} alt={post.author.name} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-5 h-5" />
                )}
              </div>
              <div>
                <p className="font-medium text-foreground">{post.author.name}</p>
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="w-3 h-3" />
                  <span>{format(new Date(post.createdAt), 'MMM d, yyyy')}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={handleLike} className={cn(isLiked && "text-red-500")}>
              <Heart className={cn("w-5 h-5 mr-1", isLiked && "fill-current")} />
              {post.likes.length}
            </Button>
            <Button variant="ghost" size="sm">
              <MessageSquare className="w-5 h-5 mr-1" />
              {comments.length}
            </Button>
            <Button variant="ghost" size="sm">
              <Share2 className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {post.coverImage && (
          <img 
            src={post.coverImage} 
            alt={post.title} 
            className="w-full h-[400px] object-cover rounded-xl shadow-sm"
          />
        )}
      </header>

      <div className="prose prose-lg dark:prose-invert max-w-none mb-12">
        {post.content.split('\n').map((paragraph, idx) => (
          <p key={idx} className="mb-4 text-lg leading-relaxed text-foreground/90">
            {paragraph}
          </p>
        ))}
      </div>

      {post.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-12">
          {post.tags.map(tag => (
            <span key={tag} className="px-3 py-1 bg-muted rounded-full text-sm text-muted-foreground">
              #{tag}
            </span>
          ))}
        </div>
      )}

      <section className="border-t pt-12">
        <h3 className="text-2xl font-bold mb-8">Comments ({comments.length})</h3>
        
        {user ? (
          <form onSubmit={handleComment} className="mb-12 flex gap-4">
            <div className="w-10 h-10 bg-muted rounded-full flex-shrink-0 flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div className="flex-grow">
              <Input
                placeholder="Add a comment..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="mb-2"
              />
              <div className="flex justify-end">
                <Button type="submit" size="sm" disabled={!newComment.trim()}>
                  <Send className="w-4 h-4 mr-2" />
                  Post
                </Button>
              </div>
            </div>
          </form>
        ) : (
          <div className="bg-muted/50 p-6 rounded-lg text-center mb-12">
            <p className="mb-4">Log in to join the conversation</p>
            <Link to="/login">
              <Button>Sign In</Button>
            </Link>
          </div>
        )}

        <div className="space-y-8">
          {comments.map(comment => (
            <div key={comment._id} className="flex gap-4">
              <div className="w-10 h-10 bg-muted rounded-full flex-shrink-0 flex items-center justify-center overflow-hidden">
                {comment.userId.profileImage ? (
                  <img src={comment.userId.profileImage} alt={comment.userId.name} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-5 h-5" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium">{comment.userId.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {format(new Date(comment.createdAt), 'MMM d, yyyy')}
                  </span>
                </div>
                <p className="text-foreground/90">{comment.content}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </article>
  );
}
