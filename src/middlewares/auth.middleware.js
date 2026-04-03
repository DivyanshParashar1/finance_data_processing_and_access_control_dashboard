import jwt from 'jsonwebtoken';

import asyncHandler from '../utils/asyncHandler.util.js';
import apiError from '../utils/apiError.util.js';
import prisma from '../config/prismaConfig.js';

const verifyJWT = asyncHandler(async (req, res, next) => {
	try {
		const token = req.cookies?.accessToken;

		if (!token) {
			throw new apiError(401, 'Unauthorized request');
		}

		const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);

		if (!decodedToken?.id) {
			throw new apiError(401, 'Unauthorized request');
		}
		const user = await prisma.user.findUnique({
			where: { id: decodedToken.id },
			select: { id: true, email: true, role: true, isActive: true },
		});

		if (!user) {
			throw new apiError(401, 'Invalid Access Token');
		}

		if (!user.isActive) {
			throw new apiError(403, 'Your account is inactive');
		}

		req.user = user;
		next();
	} catch (error) {
		throw new apiError(
			error?.statusCode || 401,
			error?.message || 'Invalid access token',
		);
	}
});

export default verifyJWT;
