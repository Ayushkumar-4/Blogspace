const mongoose = require('mongoose');

// ✅ Define schema with clear structure and defaults
const blogSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    content: {
      type: String,
      required: [true, 'Content is required'],
    },
    slug: {
      type: String,
      required: true,
      unique: true, // Automatically indexed
      lowercase: true,
      trim: true,
    },
    excerpt: {
      type: String,
      maxlength: 300,
      trim: true,
    },
    tags: [
      {
        type: String,
        lowercase: true,
        trim: true,
      },
    ],
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'draft',
    },
    publishedAt: {
      type: Date,
      default: null,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    fileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'File',
      required: true,
    },

    // ✅ Analytics fields
    views: { type: Number, default: 0, min: 0 },
    likes: { type: Number, default: 0, min: 0 },
    shares: { type: Number, default: 0, min: 0 },
    readTime: { type: Number, default: 0, min: 0 }, // estimated read time in minutes

    // ✅ SEO fields
    metaTitle: { type: String, trim: true },
    metaDescription: { type: String, trim: true },
    featuredImage: { type: String, trim: true },
  },
  {
    timestamps: true, // adds createdAt, updatedAt
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ✅ Indexes for performance
blogSchema.index({ userId: 1, status: 1 });
blogSchema.index({ publishedAt: -1 });
blogSchema.index({ views: -1 });

// ✅ Text search index for smart searching
blogSchema.index(
  {
    title: 'text',
    content: 'text',
    excerpt: 'text',
    tags: 'text',
    metaTitle: 'text',
    metaDescription: 'text',
  },
  {
    weights: {
      title: 10,
      metaTitle: 8,
      excerpt: 6,
      tags: 5,
      content: 3,
      metaDescription: 2,
    },
    name: 'blog_text_search',
  }
);

// ✅ Virtual property for clean URLs
blogSchema.virtual('url').get(function () {
  return `/blog/${this.slug}`;
});

// ✅ Method to generate SEO-friendly slug
blogSchema.methods.generateSlug = function () {
  return this.title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

// ✅ Method to calculate read time
blogSchema.methods.calculateReadTime = function () {
  const wordsPerMinute = 200;
  const wordCount = this.content?.split(/\s+/).length || 0;
  return Math.ceil(wordCount / wordsPerMinute);
};

// ✅ Pre-save middleware for automation
blogSchema.pre('save', function (next) {
  // Auto-generate slug if not present
  if (!this.slug && this.title) {
    this.slug = this.generateSlug();
  }

  // Auto-calculate read time
  if (this.isModified('content')) {
    this.readTime = this.calculateReadTime();
  }

  // Set published date if status is "published"
  if (this.isModified('status') && this.status === 'published' && !this.publishedAt) {
    this.publishedAt = new Date();
  }

  next();
});

// ✅ Optional: Pre-save validation to avoid duplicate slugs
blogSchema.pre('validate', async function (next) {
  if (this.isModified('slug')) {
    const existing = await mongoose.models.Blog.findOne({ slug: this.slug });
    if (existing && existing._id.toString() !== this._id.toString()) {
      this.invalidate('slug', 'Slug must be unique.');
    }
  }
  next();
});

module.exports = mongoose.model('Blog', blogSchema);
