import { Router } from 'express';
import verifyJWT from '../middlewares/auth.middleware.js';
import allowRoles from '../middlewares/allowRoles.middleware.js';
import {
	createCategory,
	deleteCategory,
	getAllCategories,
	getCategoryById,
	updateCategory,
} from '../controllers/categories.controller.js';

const router = Router();

router.route('').post(verifyJWT, allowRoles('ADMIN'), createCategory);
router
	.route('')
	.get(
		verifyJWT,
		allowRoles('VIEWER', 'ANALYST', 'ADMIN'),
		getAllCategories,
	);
router
	.route('/:id')
	.get(
		verifyJWT,
		allowRoles('VIEWER', 'ANALYST', 'ADMIN'),
		getCategoryById,
	);
router.route('/:id').patch(verifyJWT, allowRoles('ADMIN'), updateCategory);
router.route('/:id').delete(verifyJWT, allowRoles('ADMIN'), deleteCategory);

export default router;
