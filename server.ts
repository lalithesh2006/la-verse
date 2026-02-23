import express from 'express';
import { createServer as createViteServer } from 'vite';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import fs from 'fs';
import { User, Post, Comment } from './server/models';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Connect to MongoDB
const MONGODB_URI = process.env.MONGODB_URI;
const JWT_SECRET = process.env.JWT_SECRET || 'default-secret-dev-only';

if (MONGODB_URI) {
  mongoose.connect(MONGODB_URI)
    .then(async () => {
      console.log('Connected to MongoDB');
      await seedDatabase();
    })
    .catch(err => console.error('MongoDB connection error:', err));
} else {
  console.warn('MONGODB_URI not found in environment variables. Database features will fail.');
}

async function seedDatabase() {
  try {
    const userCount = await User.countDocuments();
    let userId;

    if (userCount === 0) {
      console.log('Seeding default user...');
      const hashedPassword = await bcrypt.hash('password123', 10);
      const user = new User({
        name: 'Demo User',
        email: 'demo@example.com',
        password: hashedPassword,
        role: 'admin'
      });
      await user.save();
      userId = user._id;
      console.log('Default user created: demo@example.com / password123');
    } else {
      const user = await User.findOne();
      userId = user?._id;
    }

    const postCount = await Post.countDocuments();
    if (postCount === 0 && userId) {
      console.log('Seeding sample posts...');
      const samplePosts = [
        {
          title: 'The Future of AI in Web Development',
          content: 'Artificial Intelligence is rapidly transforming the landscape of web development. From automated code generation to intelligent user interfaces, AI is enabling developers to build faster and smarter applications. In this article, we explore the key trends shaping the future of the industry, including machine learning integration, natural language processing for chatbots, and AI-driven design tools that streamline the creative process.',
          coverImage: 'https://picsum.photos/seed/ai/800/400',
          tags: ['AI', 'Web', 'Future'],
          category: 'Technology',
          status: 'published',
          author: userId,
          views: 120
        },
        {
          title: '10 Tips for Healthy Living',
          content: 'Living a healthy lifestyle doesn\'t have to be complicated. Small changes can make a big difference. Here are 10 simple tips to improve your well-being: 1. Stay hydrated. 2. Get enough sleep. 3. Eat a balanced diet rich in fruits and vegetables. 4. Exercise regularly. 5. Manage stress through mindfulness or meditation. 6. Limit processed foods. 7. Stay socially connected. 8. Avoid smoking and excessive alcohol. 9. Practice good hygiene. 10. Listen to your body and rest when needed.',
          coverImage: 'https://picsum.photos/seed/health/800/400',
          tags: ['Health', 'Lifestyle', 'Tips'],
          category: 'Health',
          status: 'published',
          author: userId,
          views: 85
        },
        {
          title: 'Exploring the Mountains of Peru',
          content: 'Peru offers some of the most breathtaking mountain landscapes in the world. From the iconic Machu Picchu to the rugged peaks of the Andes, there is an adventure waiting for every traveler. Join us as we hike through ancient trails, discover hidden valleys, and experience the rich culture of the Andean people. The high altitude presents a challenge, but the stunning views and sense of accomplishment make it all worth it.',
          coverImage: 'https://picsum.photos/seed/peru/800/400',
          tags: ['Travel', 'Adventure', 'Nature'],
          category: 'Travel',
          status: 'published',
          author: userId,
          views: 210
        },
        {
          title: 'Understanding React Hooks',
          content: 'React Hooks have revolutionized how we write React components. By allowing state and other React features to be used in functional components, Hooks make code cleaner and more reusable. We delve into the most commonly used hooks like useState, useEffect, and useContext, and provide practical examples of how to implement them in your projects. Whether you are a beginner or an experienced developer, mastering Hooks is essential for modern React development.',
          coverImage: 'https://picsum.photos/seed/react/800/400',
          tags: ['React', 'JavaScript', 'Coding'],
          category: 'Programming',
          status: 'published',
          author: userId,
          views: 340
        },
        {
          title: 'The Art of Minimalist Design',
          content: 'Minimalism is more than just a design trend; it is a philosophy of stripping away the unnecessary to focus on what truly matters. In web design, minimalism can lead to faster load times, better user experience, and a more elegant aesthetic. We discuss the principles of minimalist design, such as negative space, typography, and limited color palettes, and show you how to apply them to create stunning and effective websites.',
          coverImage: 'https://picsum.photos/seed/design/800/400',
          tags: ['Design', 'Minimalism', 'Art'],
          category: 'Design',
          status: 'published',
          author: userId,
          views: 150
        }
      ];

      await Post.insertMany(samplePosts);
      console.log('Sample posts seeded successfully.');
    }
  } catch (error) {
    console.error('Error seeding database:', error);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Middleware to check auth
  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.sendStatus(403);
      req.user = user;
      next();
    });
  };

  // Ensure uploads directory exists
  const uploadDir = path.join(__dirname, 'uploads');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
  }

  // Configure Multer
  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, uniqueSuffix + path.extname(file.originalname));
    }
  });

  const upload = multer({ 
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: (req, file, cb) => {
      if (file.mimetype.startsWith('image/')) {
        cb(null, true);
      } else {
        cb(new Error('Only images are allowed'));
      }
    }
  });

  // Serve uploads statically
  app.use('/uploads', express.static(uploadDir));

  // Upload endpoint
  app.post('/api/upload', authenticateToken, upload.single('image'), (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }
      const imageUrl = `/uploads/${req.file.filename}`;
      res.json({ url: imageUrl });
    } catch (error) {
      res.status(500).json({ error: 'Error uploading file' });
    }
  });

  // --- Auth Routes ---

  app.post('/api/auth/register', async (req, res) => {
    try {
      const { name, email, password } = req.body;
      if (!name || !email || !password) return res.status(400).json({ error: 'Missing fields' });

      const existingUser = await User.findOne({ email });
      if (existingUser) return res.status(400).json({ error: 'Email already exists' });

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = new User({ name, email, password: hashedPassword });
      await user.save();

      const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
      res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Server error' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      const user = await User.findOne({ email });
      if (!user) return res.status(400).json({ error: 'Invalid credentials' });

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) return res.status(400).json({ error: 'Invalid credentials' });

      const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
      res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
    } catch (error) {
      res.status(500).json({ error: 'Server error' });
    }
  });

  app.get('/api/auth/me', authenticateToken, async (req: any, res) => {
    try {
      const user = await User.findById(req.user.id).select('-password');
      res.json(user);
    } catch (error) {
      res.status(500).json({ error: 'Server error' });
    }
  });

  // --- Post Routes ---

  app.get('/api/posts', async (req, res) => {
    try {
      const { search, category } = req.query;
      const query: any = { status: 'published' };

      if (search) {
        query.$or = [
          { title: { $regex: search, $options: 'i' } },
          { content: { $regex: search, $options: 'i' } },
          { tags: { $regex: search, $options: 'i' } }
        ];
      }

      if (category) {
        query.category = category;
      }

      const posts = await Post.find(query)
        .populate('author', 'name profileImage')
        .sort({ createdAt: -1 });
      res.json(posts);
    } catch (error) {
      res.status(500).json({ error: 'Error fetching posts' });
    }
  });

  app.get('/api/posts/my', authenticateToken, async (req: any, res) => {
    try {
      const posts = await Post.find({ author: req.user.id }).sort({ createdAt: -1 });
      res.json(posts);
    } catch (error) {
      res.status(500).json({ error: 'Error fetching user posts' });
    }
  });

  app.get('/api/posts/:id', async (req, res) => {
    try {
      const post = await Post.findById(req.params.id).populate('author', 'name profileImage');
      if (!post) return res.status(404).json({ error: 'Post not found' });
      
      // Increment views
      post.views += 1;
      await post.save();
      
      res.json(post);
    } catch (error) {
      res.status(500).json({ error: 'Error fetching post' });
    }
  });

  app.post('/api/posts', authenticateToken, async (req: any, res) => {
    try {
      const { title, content, coverImage, tags, category, status } = req.body;
      const post = new Post({
        title,
        content,
        coverImage,
        tags,
        category,
        status,
        author: req.user.id
      });
      await post.save();
      res.status(201).json(post);
    } catch (error) {
      res.status(500).json({ error: 'Error creating post' });
    }
  });

  app.put('/api/posts/:id', authenticateToken, async (req: any, res) => {
    try {
      const post = await Post.findById(req.params.id);
      if (!post) return res.status(404).json({ error: 'Post not found' });

      if (post.author.toString() !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }

      const { title, content, coverImage, tags, category, status } = req.body;
      
      if (title !== undefined) post.title = title;
      if (content !== undefined) post.content = content;
      if (coverImage !== undefined) post.coverImage = coverImage;
      if (tags !== undefined) post.tags = tags;
      if (category !== undefined) post.category = category;
      if (status !== undefined) post.status = status;

      await post.save();
      res.json(post);
    } catch (error) {
      res.status(500).json({ error: 'Error updating post' });
    }
  });

  app.delete('/api/posts/:id', authenticateToken, async (req: any, res) => {
    try {
      const post = await Post.findById(req.params.id);
      if (!post) return res.status(404).json({ error: 'Post not found' });
      
      if (post.author.toString() !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }

      await Post.findByIdAndDelete(req.params.id);
      res.json({ message: 'Post deleted' });
    } catch (error) {
      res.status(500).json({ error: 'Error deleting post' });
    }
  });

  // --- Engagement Routes ---

  app.post('/api/posts/:id/like', authenticateToken, async (req: any, res) => {
    try {
      const post = await Post.findById(req.params.id);
      if (!post) return res.status(404).json({ error: 'Post not found' });

      const userId = req.user.id;
      const likeIndex = post.likes.indexOf(userId);

      if (likeIndex === -1) {
        post.likes.push(userId);
      } else {
        post.likes.splice(likeIndex, 1);
      }

      await post.save();
      res.json({ likes: post.likes });
    } catch (error) {
      res.status(500).json({ error: 'Error toggling like' });
    }
  });

  app.get('/api/posts/:id/comments', async (req, res) => {
    try {
      const comments = await Comment.find({ postId: req.params.id })
        .populate('userId', 'name profileImage')
        .sort({ createdAt: -1 });
      res.json(comments);
    } catch (error) {
      res.status(500).json({ error: 'Error fetching comments' });
    }
  });

  app.post('/api/posts/:id/comments', authenticateToken, async (req: any, res) => {
    try {
      const { content } = req.body;
      if (!content) return res.status(400).json({ error: 'Content required' });

      const comment = new Comment({
        postId: req.params.id,
        userId: req.user.id,
        content
      });
      await comment.save();
      
      const populatedComment = await Comment.findById(comment._id).populate('userId', 'name profileImage');
      res.status(201).json(populatedComment);
    } catch (error) {
      res.status(500).json({ error: 'Error adding comment' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
