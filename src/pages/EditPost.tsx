import { useState, useEffect, FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2 } from 'lucide-react';

import { ImageUpload } from '@/components/ImageUpload';

export default function EditPost() {
  const { id } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [tags, setTags] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState<'draft' | 'published'>('published');

  useEffect(() => {
    fetch(`/api/posts/${id}`)
      .then(res => {
        if (!res.ok) throw new Error('Post not found');
        return res.json();
      })
      .then(data => {
        setTitle(data.title);
        setContent(data.content);
        setCoverImage(data.coverImage || '');
        setTags(data.tags ? data.tags.join(', ') : '');
        setCategory(data.category || '');
        setStatus(data.status || 'published');
      })
      .catch(err => {
        console.error(err);
        navigate('/dashboard');
      })
      .finally(() => setIsLoading(false));
  }, [id, navigate]);

  const handleSubmit = async (e: FormEvent, newStatus?: 'draft' | 'published') => {
    e.preventDefault();
    if (!title || !content) return;

    setIsSubmitting(true);
    const finalStatus = newStatus || status;

    try {
      const res = await fetch(`/api/posts/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ 
          title, 
          content, 
          coverImage,
          tags: tags.split(',').map(t => t.trim()).filter(Boolean),
          category,
          status: finalStatus
        })
      });

      if (res.ok) {
        navigate('/dashboard');
      } else {
        throw new Error('Failed to update post');
      }
    } catch (error) {
      console.error(error);
      alert('Failed to update post');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) return <div className="container mx-auto px-4 py-12 text-center">Loading...</div>;

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <form className="space-y-6" onSubmit={(e) => handleSubmit(e)}>
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Edit Story</h1>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={() => navigate('/dashboard')}>
              Cancel
            </Button>
            <Button 
              type="button" 
              variant="outline" 
              onClick={(e) => handleSubmit(e, 'draft')}
              disabled={isSubmitting}
            >
              Save as Draft
            </Button>
            <Button 
              type="button" 
              onClick={(e) => handleSubmit(e, 'published')}
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Publish
            </Button>
          </div>
        </div>

        <div className="space-y-4">
          <Input 
            placeholder="Title" 
            className="text-4xl font-bold border-none px-0 shadow-none focus-visible:ring-0 h-auto placeholder:text-muted-foreground/50"
            value={title}
            onChange={e => setTitle(e.target.value)}
          />
          
          <ImageUpload 
            value={coverImage} 
            onChange={setCoverImage} 
          />

          <div className="grid grid-cols-2 gap-4">
            <Input 
              placeholder="Category (e.g., Technology)" 
              value={category}
              onChange={e => setCategory(e.target.value)}
            />
            <Input 
              placeholder="Tags (comma separated)" 
              value={tags}
              onChange={e => setTags(e.target.value)}
            />
          </div>

          <textarea
            placeholder="Tell your story..."
            className="w-full min-h-[500px] resize-none border-none focus:outline-none text-lg leading-relaxed bg-transparent placeholder:text-muted-foreground/50"
            value={content}
            onChange={e => setContent(e.target.value)}
          />
        </div>
      </form>
    </div>
  );
}
