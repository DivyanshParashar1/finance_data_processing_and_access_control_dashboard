import { Router } from 'express';
import verifyJWT from '../middlewares/auth.middleware.js';
import allowRoles from '../middlewares/allowRoles.middleware.js';

import {
	createUser,
	getAllUsers,
	getUserById,
	updateUser,
	updateUserRole,
	updateUserStatus,
} from '../controllers/users.controller.js';

const router = Router();

router.route('').post(verifyJWT, allowRoles('ADMIN'), createUser);
router.route('').get(verifyJWT, allowRoles('ADMIN'), getAllUsers);
router.route('/:id').get(verifyJWT, allowRoles('ADMIN'), getUserById);
router.route('/:id').patch(verifyJWT, allowRoles('ADMIN'), updateUser);
router
	.route('/:id/status')
	.patch(verifyJWT, allowRoles('ADMIN'), updateUserStatus);
router.route('/:id/role').patch(verifyJWT, allowRoles('ADMIN'), updateUserRole);

export default router;
