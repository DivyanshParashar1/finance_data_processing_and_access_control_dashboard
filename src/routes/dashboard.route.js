import { Router } from 'express';
import verifyJWT from '../middlewares/auth.middleware.js';
import {
	getCategoryBreakdown,
	getDashboardSummary,
	getRecentActivity,
	getTrends,
} from '../controllers/dashboard.controller.js';
import allowRoles from '../middlewares/allowRoles.middleware.js';

const router = Router();

router
	.route('/summary')
	.get(
		verifyJWT,
		allowRoles('VIEWER', 'ANALYST', 'ADMIN'),
		getDashboardSummary,
	);

router
	.route('/category-breakdown')
	.get(
		verifyJWT,
		allowRoles('VIEWER', 'ANALYST', 'ADMIN'),
		getCategoryBreakdown,
	);

router
	.route('/recent-activity')
	.get(
		verifyJWT,
		allowRoles('VIEWER', 'ANALYST', 'ADMIN'),
		getRecentActivity,
	);

router
	.route('/trends')
	.get(verifyJWT, allowRoles('VIEWER', 'ANALYST', 'ADMIN'), getTrends);

export default router;
