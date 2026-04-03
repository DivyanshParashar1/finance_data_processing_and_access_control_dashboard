import { Router } from 'express';

const router = Router();

//controllers import
import {
	getCurrentUser,
	loginUser,
	logoutUser,
} from '../controllers/auth.controller.js';
import verifyJWT from '../middlewares/auth.middleware.js';

router.route('/login').post(loginUser);
router.route('/logout').post(verifyJWT, logoutUser);
router.route('/me').get(verifyJWT, getCurrentUser);

export default router;
