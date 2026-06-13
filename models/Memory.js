import mongoose from 'mongoose';

export const CATEGORIES = [
  'Password Hint',
  'Conversation',
  'Gift Idea',
  'Place Visited',
  'Movie Watched',
  'Book Read',
  'Future Plan',
  'Personal Note',
  'Memory',
  'Wishlist',
];

export const MOODS = ['Happy', 'Sad', 'Excited', 'Motivated', 'Neutral'];

const attachmentSchema = new mongoose.Schema({
  filename: String,
  originalName: String,
  mimetype: String,
  path: String,
  size: Number,
});

const memorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    category: {
      type: String,
      enum: CATEGORIES,
      required: true,
    },
    tags: [{ type: String, trim: true }],
    date: {
      type: Date,
      default: Date.now,
    },
    isFavorite: {
      type: Boolean,
      default: false,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
    mood: {
      type: String,
      enum: MOODS,
      default: 'Neutral',
    },
    attachments: [attachmentSchema],
    // Place Visited fields
    placeName: String,
    location: String,
    dateVisited: Date,
    photos: [String],
    // Movie fields
    genre: String,
    rating: { type: Number, min: 0, max: 10 },
    watchDate: Date,
    // Book fields
    author: String,
    completionDate: Date,
    // Future Plan fields
    targetDate: Date,
    priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
    status: { type: String, enum: ['Pending', 'In Progress', 'Completed'], default: 'Pending' },
    // Gift Idea fields
    personName: String,
    giftIdea: String,
    occasion: String,
    budget: String,
    reminderDate: Date,
    notes: String,
  },
  { timestamps: true }
);

memorySchema.index({ user: 1, title: 'text', description: 'text', tags: 'text' });
memorySchema.index({ user: 1, category: 1 });
memorySchema.index({ user: 1, date: -1 });

const Memory = mongoose.model('Memory', memorySchema);
export default Memory;
