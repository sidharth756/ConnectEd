import express from 'express';
import { handleCopilotQuery, handleSearchResources, handleParseResume } from '../controllers/ai.controller.js';

const router = express.Router();

router.post('/copilot', handleCopilotQuery);
router.post('/search-resources', handleSearchResources);
router.post('/parse-resume', handleParseResume);

export default router;
