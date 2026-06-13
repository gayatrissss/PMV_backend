import express from 'express';
import {
  createMemory,
  getMemories,
  getMemory,
  updateMemory,
  deleteMemory,
  toggleFavorite,
  toggleArchive,
  getFavorites,
  getTimeline,
  getPlaces,
  getMovies,
  getBooks,
  getFuturePlans,
  getGiftIdeas,
  aiSearch,
  getAnalytics,
  getDashboard,
} from '../controllers/memoryController.js';
import { protect } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { memoryValidation } from '../middleware/validators.js';

const router = express.Router();

router.use(protect);

router.get('/dashboard', getDashboard);
router.get('/analytics', getAnalytics);
router.get('/timeline', getTimeline);
router.get('/favorites', getFavorites);
router.get('/places', getPlaces);
router.get('/movies', getMovies);
router.get('/books', getBooks);
router.get('/plans', getFuturePlans);
router.get('/gifts', getGiftIdeas);
router.post('/ai-search', aiSearch);

router.route('/')
  .get(getMemories)
  .post(upload.array('attachments', 5), memoryValidation, createMemory);

router.route('/:id')
  .get(getMemory)
  .put(upload.array('attachments', 5), updateMemory)
  .delete(deleteMemory);

router.patch('/:id/favorite', toggleFavorite);
router.patch('/:id/archive', toggleArchive);

export default router;
