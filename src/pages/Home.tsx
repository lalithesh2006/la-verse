import { useEffect, useState, ChangeEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Calendar, User, ArrowRight, Search, Filter } from 'lucide-react';
import { format } from 'date-fns';

interface Post {
  _id: string;
  title: string;
  content: string;
  author: { name: string; profileImage?: string };
  createdAt: string;
  coverImage?: string;
  views: number;
  category?: string;
}

export default function Home() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');

  useEffect(() => {
    const fetchPosts = async () => {
      setIsLoading(true);
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (category) params.append('category', category);

      try {
        const res = await fetch(`/api/posts?${params.toString()}`);
        const data = await res.json();
        setPosts(data);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    const timeoutId = setTimeout(fetchPosts, 500);
    return () => clearTimeout(timeoutId);
  }, [searchTerm, category]);

  const handleSearch = (e: ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setSearchParams(prev => {
      if (e.target.value) prev.set('search', e.target.value);
      else prev.delete('search');
      return prev;
    });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="py-20 px-4 text-center border-b bg-muted/30">
        <div className="max-w-3xl mx-auto space-y-6">
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-primary">
            Where Your Words Matter
          </h1>
          <p className="text-xl text-muted-foreground">
            Discover stories, thinking, and expertise from writers on any topic.
          </p>
          
          <div className="max-w-md mx-auto relative mt-8">
            <Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
            <Input 
              placeholder="Search posts, tags, or authors..." 
              className="pl-10 h-12 rounded-full shadow-sm"
              value={searchTerm}
              onChange={handleSearch}
            />
          </div>

          <div className="flex justify-center gap-4 pt-4">
            <Link to="/register">
              <Button size="lg" className="rounded-full px-8">Start Reading</Button>
            </Link>
            <Link to="/create-post">
              <Button size="lg" variant="outline" className="rounded-full px-8">Start Writing</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Posts Grid */}
      <main className="container mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold">
            {searchTerm ? `Results for "${searchTerm}"` : 'Latest Stories'}
          </h2>
          {category && (
            <Button variant="ghost" onClick={() => setCategory('')} className="text-muted-foreground">
              Clear Filter <Filter className="ml-2 h-4 w-4" />
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-64 bg-muted animate-pulse rounded-xl" />
            ))}
          </div>
        ) : posts.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map(post => (
              <Card key={post._id} className="flex flex-col hover:shadow-lg transition-shadow border-muted overflow-hidden">
                {post.coverImage && (
                  <div className="h-48 overflow-hidden">
                    <img 
                      src={post.coverImage} 
                      alt={post.title} 
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                )}
                <CardHeader>
                  <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4" />
                      <span>{post.author?.name || 'Unknown'}</span>
                    </div>
                    {post.category && (
                      <span 
                        className="px-2 py-0.5 bg-muted rounded-full text-xs cursor-pointer hover:bg-muted/80"
                        onClick={(e) => {
                          e.preventDefault();
                          setCategory(post.category!);
                        }}
                      >
                        {post.category}
                      </span>
                    )}
                  </div>
                  <CardTitle className="line-clamp-2 text-xl">
                    <Link to={`/posts/${post._id}`} className="hover:text-primary transition-colors">
                      {post.title}
                    </Link>
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-grow">
                  <p className="text-muted-foreground line-clamp-3">
                    {post.content.substring(0, 150)}...
                  </p>
                </CardContent>
                <CardFooter className="border-t pt-4 flex justify-between items-center text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    <span>{format(new Date(post.createdAt), 'MMM d, yyyy')}</span>
                  </div>
                  <Link to={`/posts/${post._id}`}>
                    <Button variant="ghost" size="sm" className="group">
                      Read more
                      <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            No posts found matching your criteria.
          </div>
        )}
      </main>
    </div>
  );
}
