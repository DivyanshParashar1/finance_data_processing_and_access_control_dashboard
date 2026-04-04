import { Router } from 'express';
import verifyJWT from '../middlewares/auth.middleware.js';
import allowRoles from '../middlewares/allowRoles.middleware.js';
import {
	createRecord,
	deleteRecord,
	getAllRecords,
	getRecordById,
	updateRecord,
} from '../controllers/records.controller.js';

const router = Router();

router.route('').post(verifyJWT, allowRoles('ADMIN'), createRecord);
router.route('').get(verifyJWT, allowRoles('ADMIN', 'ANALYST'), getAllRecords);
router.route('/:id').get(verifyJWT, allowRoles('ADMIN', 'ANALYST'), getRecordById);
router.route('/:id').patch(verifyJWT, allowRoles('ADMIN'), updateRecord);
router.route('/:id').delete(verifyJWT, allowRoles('ADMIN'), deleteRecord);

export default router;
