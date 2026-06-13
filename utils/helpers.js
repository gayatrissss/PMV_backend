import jwt from 'jsonwebtoken';

export const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

export const parseTags = (tags) => {
  if (!tags) return [];
  if (Array.isArray(tags)) return tags.map((t) => t.trim()).filter(Boolean);
  return tags.split(',').map((t) => t.trim()).filter(Boolean);
};

export const buildMemoryQuery = (userId, query) => {
  const filter = { user: userId, isArchived: query.archived === 'true' };

  if (query.archived !== 'true') {
    filter.isArchived = query.includeArchived === 'true' ? { $in: [true, false] } : false;
  }

  if (query.category) filter.category = query.category;
  if (query.isFavorite === 'true') filter.isFavorite = true;
  if (query.mood) filter.mood = query.mood;

  if (query.startDate || query.endDate) {
    filter.date = {};
    if (query.startDate) filter.date.$gte = new Date(query.startDate);
    if (query.endDate) filter.date.$lte = new Date(query.endDate);
  }

  if (query.tags) {
    const tagList = parseTags(query.tags);
    if (tagList.length) filter.tags = { $in: tagList };
  }

  if (query.search) {
    filter.$or = [
      { title: { $regex: query.search, $options: 'i' } },
      { description: { $regex: query.search, $options: 'i' } },
      { tags: { $regex: query.search, $options: 'i' } },
      { placeName: { $regex: query.search, $options: 'i' } },
      { location: { $regex: query.search, $options: 'i' } },
      { author: { $regex: query.search, $options: 'i' } },
      { personName: { $regex: query.search, $options: 'i' } },
      { notes: { $regex: query.search, $options: 'i' } },
    ];
  }

  return filter;
};

export const getSortOption = (sortBy) => {
  switch (sortBy) {
    case 'oldest':
      return { date: 1 };
    case 'favorites':
      return { isFavorite: -1, date: -1 };
    case 'category':
      return { category: 1, date: -1 };
    default:
      return { date: -1 };
  }
};

export const parseAIQuery = (query) => {
  const q = query.toLowerCase();
  const result = { search: '', category: null, year: null, type: 'general' };

  const categoryMap = {
    book: 'Book Read',
    books: 'Book Read',
    movie: 'Movie Watched',
    movies: 'Movie Watched',
    gift: 'Gift Idea',
    place: 'Place Visited',
    places: 'Place Visited',
    plan: 'Future Plan',
    plans: 'Future Plan',
    memory: 'Memory',
    memories: 'Memory',
    wishlist: 'Wishlist',
    conversation: 'Conversation',
    note: 'Personal Note',
    notes: 'Personal Note',
  };

  for (const [key, cat] of Object.entries(categoryMap)) {
    if (q.includes(key)) {
      result.category = cat;
      result.type = key.includes('plan') ? 'plans' : key;
      break;
    }
  }

  const yearMatch = q.match(/\b(20\d{2})\b/);
  if (yearMatch) result.year = parseInt(yearMatch[1]);

  const locationMatch = q.match(/(?:in|at|from|about)\s+([a-zA-Z\s]+?)(?:\s+memor|\s+trip|\?|$)/i);
  if (locationMatch) {
    result.search = locationMatch[1].trim();
  } else {
    const showMatch = q.match(/show\s+(?:all\s+)?(?:my\s+)?(.+?)(?:\?|$)/i);
    if (showMatch) result.search = showMatch[1].replace(/memories|memory|books|movies|plans/gi, '').trim();
  }

  if (q.includes('future plan')) result.type = 'plans';
  if (q.includes('what books')) result.type = 'books';
  if (q.includes('what movies')) result.type = 'movies';

  return result;
};
