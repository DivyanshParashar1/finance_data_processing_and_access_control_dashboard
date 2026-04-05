import asyncHandler from '../utils/asyncHandler.util.js';
import apiError from '../utils/apiError.util.js';
import apiResponse from '../utils/apiResponse.util.js';
import {
	generateAccessToken,
	generateRefreshToken,
} from '../utils/token.util.js';
import prisma from '../config/prismaConfig.js';
import { comparePassword } from '../utils/hashPassword.util.js';

const generateAccessAndRefreshTokens = async (userId) => {
	try {
		const user = await prisma.user.findUnique({
			where: { id: userId },
			select: { id: true, email: true, role: true, isActive: true },
		});
		if (!user) {
			throw new apiError(404, 'User not found');
		}
		const accessToken = generateAccessToken(user);
		const refreshToken = generateRefreshToken(user);

		await prisma.user.update({
			where: { id: userId },
			data: {
				refreshToken,
			},
		});
		return { accessToken, refreshToken };
	} catch (error) {
		throw new apiError(
			error?.statusCode || 500,
			error?.message ||
				'Something went wrong while generating access and refresh tokens',
		);
	}
};

const loginUser = asyncHandler(async (req, res) => {
	// got the email and password from req.body
	const { email, password } = req.body;

	if (!email || !password) {
		throw new apiError(400, 'Email and password are required');
	}

	//fetch user from db
	const user = await prisma.user.findUnique({
		where: { email },
	});
	if (!user) {
		throw new apiError(404, 'User not found');
	}

	if (!user.isActive) {
		throw new apiError(403, 'Your account is inactive');
	}

	// check if password is correct
	const checkPassword = await comparePassword(password, user.password);
	if (!checkPassword) {
		throw new apiError(401, 'Wrong password');
	}

	//generate tokens
	const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(
		user.id,
	);

	const loggedInUser = await prisma.user.findUnique({
		where: { id: user.id },
		select: {
			name: true,
			email: true,
			role: true,
			isActive: true,
		},
	});

	const options = {
		httpOnly: true,
		secure: process.env.NODE_ENV === 'production',
	};
	return res
		.status(200)
		.cookie('accessToken', accessToken, options)
		.cookie('refreshToken', refreshToken, options)
		.json(
			new apiResponse(loggedInUser, 'User logged in successfully', 200),
		);
});

const logoutUser = asyncHandler(async (req, res) => {
	// receive the id from req.user
	// clear the refresh token from the db
	// return success

	const userId = req.user.id;
	if (!userId) {
		throw new apiError(401, 'Unauthorized access');
	}

	const updatedUser = await prisma.user.update({
		where: { id: userId },
		data: {
			refreshToken: null,
		},
	});

	if (!updatedUser) {
		throw new apiError(401, 'User not found');
	}

	const options = {
		httpOnly: true,
		secure: process.env.NODE_ENV === 'production',
	};

	return res
		.status(200)
		.clearCookie('accessToken', options)
		.clearCookie('refreshToken', options)
		.json(new apiResponse({}, 'Successfully logged out', 200));
});

const getCurrentUser = asyncHandler(async (req, res) => {
	// get the user from req.user
	// find the user in the db
	// return the user

	const user = req.user;

	if (!user || !user.id) {
		throw new apiError(401, 'Unauthorised access');
	}
	const foundUser = await prisma.user.findUnique({
		where: { id: user.id },
		select: {
			name: true,
			email: true,
			role: true,
			isActive: true,
		},
	});

	if (!foundUser) {
		throw new apiError(404, 'User not found');
	}

	return res
		.status(200)
		.json(new apiResponse(foundUser, 'User found successfully', 200));
});

export { loginUser, logoutUser, getCurrentUser };
