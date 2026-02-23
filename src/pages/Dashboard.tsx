import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

interface Post {
  _id: string;
  title: string;
  createdAt: string;
  views: number;
  status: string;
}

export default function Dashboard() {
  const { user, token } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch('/api/posts/my', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setPosts(data))
      .catch(err => console.error(err))
      .finally(() => setIsLoading(false));
  }, [token]);

  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this post? This action cannot be undone.')) return;
    
    setDeletingId(id);
    try {
      const res = await fetch(`/api/posts/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        setPosts(posts.filter(p => p._id !== id));
      } else {
        alert('Failed to delete post');
      }
    } catch (error) {
      console.error(error);
      alert('An error occurred while deleting the post');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, {user?.name}</p>
        </div>
        <Link to="/create-post">
          <Button className="gap-2">
            <Plus className="w-4 h-4" /> New Post
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-3 mb-8">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Posts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{posts.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Views</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {posts.reduce((acc, curr) => acc + curr.views, 0)}
            </div>
          </CardContent>
        </Card>
      </div>

      <h2 className="text-xl font-semibold mb-4">Your Stories</h2>
      <div className="space-y-4">
        {isLoading ? (
          <div className="h-20 bg-muted animate-pulse rounded-lg" />
        ) : posts.length > 0 ? (
          posts.map(post => (
            <div key={post._id} className="flex items-center justify-between p-4 bg-card border rounded-lg shadow-sm">
              <div>
                <Link to={`/posts/${post._id}`} className="font-semibold hover:underline text-lg">
                  {post.title}
                </Link>
                <div className="text-sm text-muted-foreground flex gap-4 mt-1">
                  <span>{format(new Date(post.createdAt), 'MMM d, yyyy')}</span>
                  <span>{post.views} views</span>
                  <span className="capitalize">{post.status}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <Link to={`/edit-post/${post._id}`}>
                  <Button variant="ghost" size="icon">
                    <Edit className="w-4 h-4" />
                  </Button>
                </Link>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => handleDelete(post._id)}
                  disabled={deletingId === post._id}
                >
                  {deletingId === post._id ? (
                    <div className="w-4 h-4 border-2 border-destructive border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4 text-destructive" />
                  )}
                </Button>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-8 text-muted-foreground bg-muted/20 rounded-lg">
            You haven't written any stories yet.
          </div>
        )}
      </div>
    </div>
  );
}
