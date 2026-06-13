import Memory from '../models/Memory.js';
import Notification from '../models/Notification.js';
import { parseTags, buildMemoryQuery, getSortOption, parseAIQuery } from '../utils/helpers.js';

const createReminderIfNeeded = async (memory) => {
  if (memory.category === 'Future Plan' && memory.targetDate) {
    await Notification.create({
      user: memory.user,
      memory: memory._id,
      title: `Upcoming Plan: ${memory.title}`,
      message: memory.description || 'Your future plan is approaching.',
      type: 'Future Plan',
      dueDate: memory.targetDate,
    });
  }
  if (memory.category === 'Gift Idea' && memory.reminderDate) {
    await Notification.create({
      user: memory.user,
      memory: memory._id,
      title: `Gift Reminder: ${memory.personName}`,
      message: `Gift idea: ${memory.giftIdea || memory.title}`,
      type: 'Gift Idea',
      dueDate: memory.reminderDate,
    });
  }
};

export const createMemory = async (req, res) => {
  const attachments = req.files?.map((f) => ({
    filename: f.filename,
    originalName: f.originalname,
    mimetype: f.mimetype,
    path: `/uploads/${f.filename}`,
    size: f.size,
  })) || [];

  const memory = await Memory.create({
    ...req.body,
    user: req.user._id,
    tags: parseTags(req.body.tags),
    attachments,
    photos: req.body.photos ? parseTags(req.body.photos) : [],
  });

  await createReminderIfNeeded(memory);
  res.status(201).json({ success: true, data: memory });
};

export const getMemories = async (req, res) => {
  const filter = buildMemoryQuery(req.user._id, req.query);
  const sort = getSortOption(req.query.sortBy);
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  const [memories, total] = await Promise.all([
    Memory.find(filter).sort(sort).skip(skip).limit(limit),
    Memory.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: memories,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
};

export const getMemory = async (req, res) => {
  const memory = await Memory.findOne({ _id: req.params.id, user: req.user._id });
  if (!memory) {
    return res.status(404).json({ success: false, message: 'Memory not found' });
  }
  res.json({ success: true, data: memory });
};

export const updateMemory = async (req, res) => {
  let memory = await Memory.findOne({ _id: req.params.id, user: req.user._id });
  if (!memory) {
    return res.status(404).json({ success: false, message: 'Memory not found' });
  }

  const newAttachments = req.files?.map((f) => ({
    filename: f.filename,
    originalName: f.originalname,
    mimetype: f.mimetype,
    path: `/uploads/${f.filename}`,
    size: f.size,
  })) || [];

  const updates = { ...req.body };
  if (req.body.tags) updates.tags = parseTags(req.body.tags);
  if (newAttachments.length) {
    updates.attachments = [...(memory.attachments || []), ...newAttachments];
  }

  memory = await Memory.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  res.json({ success: true, data: memory });
};

export const deleteMemory = async (req, res) => {
  const memory = await Memory.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!memory) {
    return res.status(404).json({ success: false, message: 'Memory not found' });
  }
  await Notification.deleteMany({ memory: memory._id });
  res.json({ success: true, message: 'Memory deleted' });
};

export const toggleFavorite = async (req, res) => {
  const memory = await Memory.findOne({ _id: req.params.id, user: req.user._id });
  if (!memory) {
    return res.status(404).json({ success: false, message: 'Memory not found' });
  }
  memory.isFavorite = !memory.isFavorite;
  await memory.save();
  res.json({ success: true, data: memory });
};

export const toggleArchive = async (req, res) => {
  const memory = await Memory.findOne({ _id: req.params.id, user: req.user._id });
  if (!memory) {
    return res.status(404).json({ success: false, message: 'Memory not found' });
  }
  memory.isArchived = !memory.isArchived;
  await memory.save();
  res.json({ success: true, data: memory });
};

export const getFavorites = async (req, res) => {
  const memories = await Memory.find({
    user: req.user._id,
    isFavorite: true,
    isArchived: false,
  }).sort({ date: -1 });
  res.json({ success: true, data: memories });
};

export const getTimeline = async (req, res) => {
  const memories = await Memory.find({ user: req.user._id, isArchived: false }).sort({ date: -1 });

  const timeline = memories.reduce((acc, memory) => {
    const year = new Date(memory.date).getFullYear();
    if (!acc[year]) acc[year] = [];
    acc[year].push(memory);
    return acc;
  }, {});

  res.json({ success: true, data: timeline });
};

export const getPlaces = async (req, res) => {
  const places = await Memory.find({
    user: req.user._id,
    category: 'Place Visited',
    isArchived: false,
  }).sort({ dateVisited: -1 });
  res.json({ success: true, data: places });
};

export const getMovies = async (req, res) => {
  const movies = await Memory.find({
    user: req.user._id,
    category: 'Movie Watched',
    isArchived: false,
  }).sort({ watchDate: -1 });
  res.json({ success: true, data: movies });
};

export const getBooks = async (req, res) => {
  const books = await Memory.find({
    user: req.user._id,
    category: 'Book Read',
    isArchived: false,
  }).sort({ completionDate: -1 });
  res.json({ success: true, data: books });
};

export const getFuturePlans = async (req, res) => {
  const plans = await Memory.find({
    user: req.user._id,
    category: 'Future Plan',
    isArchived: false,
  }).sort({ targetDate: 1 });

  const enriched = plans.map((plan) => {
    const daysRemaining = plan.targetDate
      ? Math.ceil((new Date(plan.targetDate) - new Date()) / (1000 * 60 * 60 * 24))
      : null;
    return { ...plan.toObject(), daysRemaining };
  });

  res.json({ success: true, data: enriched });
};

export const getGiftIdeas = async (req, res) => {
  const gifts = await Memory.find({
    user: req.user._id,
    category: 'Gift Idea',
    isArchived: false,
  }).sort({ reminderDate: 1 });
  res.json({ success: true, data: gifts });
};

export const aiSearch = async (req, res) => {
  const { query } = req.body;
  if (!query) {
    return res.status(400).json({ success: false, message: 'Query is required' });
  }

  const parsed = parseAIQuery(query);
  const filter = { user: req.user._id, isArchived: false };

  if (parsed.category) filter.category = parsed.category;
  if (parsed.search) {
    filter.$or = [
      { title: { $regex: parsed.search, $options: 'i' } },
      { description: { $regex: parsed.search, $options: 'i' } },
      { placeName: { $regex: parsed.search, $options: 'i' } },
      { location: { $regex: parsed.search, $options: 'i' } },
      { tags: { $regex: parsed.search, $options: 'i' } },
    ];
  }
  if (parsed.year) {
    filter.date = {
      $gte: new Date(`${parsed.year}-01-01`),
      $lte: new Date(`${parsed.year}-12-31`),
    };
  }

  const results = await Memory.find(filter).sort({ date: -1 }).limit(20);

  let response = '';
  if (results.length === 0) {
    response = "I couldn't find any memories matching your query.";
  } else if (parsed.type === 'plans') {
    response = `Found ${results.length} future plan(s):\n${results.map((r) => `• ${r.title}${r.targetDate ? ` (Target: ${new Date(r.targetDate).toLocaleDateString()})` : ''}`).join('\n')}`;
  } else if (parsed.type === 'books') {
    response = `Found ${results.length} book(s):\n${results.map((r) => `• ${r.title}${r.author ? ` by ${r.author}` : ''}${r.completionDate ? ` (${new Date(r.completionDate).getFullYear()})` : ''}`).join('\n')}`;
  } else {
    response = `Found ${results.length} memor${results.length === 1 ? 'y' : 'ies'}:\n${results.map((r) => `• ${r.title} [${r.category}]`).join('\n')}`;
  }

  res.json({ success: true, data: { results, response, parsed } });
};

export const getAnalytics = async (req, res) => {
  const userId = req.user._id;

  const [categoryStats, monthlyActivity, totalMemories, moodStats] = await Promise.all([
    Memory.aggregate([
      { $match: { user: userId, isArchived: false } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Memory.aggregate([
      { $match: { user: userId, isArchived: false } },
      {
        $group: {
          _id: { year: { $year: '$date' }, month: { $month: '$date' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': -1, '_id.month': -1 } },
      { $limit: 12 },
    ]),
    Memory.countDocuments({ user: userId, isArchived: false }),
    Memory.aggregate([
      { $match: { user: userId, isArchived: false } },
      { $group: { _id: '$mood', count: { $sum: 1 } } },
    ]),
  ]);

  res.json({
    success: true,
    data: {
      totalMemories,
      categoryStats,
      mostUsedCategory: categoryStats[0] || null,
      monthlyActivity,
      moodStats,
    },
  });
};

export const getDashboard = async (req, res) => {
  const userId = req.user._id;

  const [totalMemories, recentMemories, upcomingPlans, favoriteMemories, categoryStats] =
    await Promise.all([
      Memory.countDocuments({ user: userId, isArchived: false }),
      Memory.find({ user: userId, isArchived: false }).sort({ createdAt: -1 }).limit(5),
      Memory.find({
        user: userId,
        category: 'Future Plan',
        status: { $ne: 'Completed' },
        isArchived: false,
      })
        .sort({ targetDate: 1 })
        .limit(5),
      Memory.find({ user: userId, isFavorite: true, isArchived: false })
        .sort({ date: -1 })
        .limit(5),
      Memory.aggregate([
        { $match: { user: userId, isArchived: false } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

  res.json({
    success: true,
    data: { totalMemories, recentMemories, upcomingPlans, favoriteMemories, categoryStats },
  });
};
