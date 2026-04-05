import asyncHandler from '../utils/asyncHandler.util.js';
import apiError from '../utils/apiError.util.js';
import apiResponse from '../utils/apiResponse.util.js';
import { hashPassword } from '../utils/hashPassword.util.js';
import prisma from '../config/prismaConfig.js';

const createUser = asyncHandler(async (req, res) => {
	const { email, password, name, role } = req.body;

	// check for each field
	if (!email) {
		throw new apiError(400, 'Email is required');
	}
	if (!email.includes('@')) {
		throw new apiError(400, 'Please enter correct email');
	}
	if (!password) {
		throw new apiError(400, 'Password is required');
	}
	if (password.length < 8) {
		throw new apiError(400, 'Password too short!');
	}
	if (!name) {
		throw new apiError(400, 'Name is required');
	}
	if (!role) {
		throw new apiError(400, 'Role is required');
	}
	if (role !== 'ADMIN' && role !== 'VIEWER' && role !== 'ANALYST') {
		throw new apiError(400, 'Choose the correct role');
	}

	const checkDB = await prisma.user.findUnique({
		where: { email },
	});
	if (checkDB) {
		throw new apiError(409, 'User already exists!');
	}

	const hashedPassword = await hashPassword(password);

	const createUser = await prisma.user.create({
		data: {
			name,
			email,
			password: hashedPassword,
			role,
		},
		select: {
			name: true,
			email: true,
			role: true,
			isActive: true,
			createdAt: true,
		},
	});
	if (!createUser) {
		throw new apiError(500, 'Something went wrong with the db');
	}

	return res
		.status(201)
		.json(new apiResponse(createUser, 'User created successfully', 201));
});

const getAllUsers = asyncHandler(async (req, res) => {
	const rawPage = req.query.page;
	const rawLimit = req.query.limit;
	const search = req.query.search?.trim();
	const page = rawPage === undefined ? 1 : Number(rawPage);
	const limit = rawLimit === undefined ? 10 : Number(rawLimit);
	const where = {};

	if (!Number.isInteger(page) || page <= 0) {
		throw new apiError(400, 'Page must be a positive integer');
	}

	if (!Number.isInteger(limit) || limit <= 0) {
		throw new apiError(400, 'Limit must be a positive integer');
	}

	if (search) {
		where.OR = [
			{
				name: {
					contains: search,
					mode: 'insensitive',
				},
			},
			{
				email: {
					contains: search,
					mode: 'insensitive',
				},
			},
		];
	}

	const skip = (page - 1) * limit;

	const totalUsers = await prisma.user.count({
		where,
	});
	const allUsers = await prisma.user.findMany({
		where,
		skip,
		take: limit,
		orderBy: {
			createdAt: 'desc',
		},
		select: {
			id: true,
			name: true,
			email: true,
			isActive: true,
			role: true,
			createdAt: true,
		},
	});

	const totalPages = Math.ceil(totalUsers / limit);
	const data = {
		users: allUsers,
		pagination: {
			page,
			limit,
			totalRecords: totalUsers,
			totalPages,
			hasNextPage: page < totalPages,
			hasPreviousPage: page > 1,
		},
	};

	return res
		.status(200)
		.json(new apiResponse(data, 'Users fetched successfully', 200));
});

const getUserById = asyncHandler(async (req, res) => {
	const { id } = req.params;

	if (!id) {
		throw new apiError(400, 'User id is required');
	}

	const fetchUser = await prisma.user.findUnique({
		where: { id },
		select: {
			id: true,
			name: true,
			email: true,
			role: true,
			isActive: true,
			createdAt: true,
			updatedAt: true,
		},
	});

	if (!fetchUser) {
		throw new apiError(404, 'User not found');
	}

	return res
		.status(200)
		.json(new apiResponse(fetchUser, 'User fetched successfully', 200));
});

const updateUser = asyncHandler(async (req, res) => {
	const { id } = req.params;
	const { email, name } = req.body;

	if (!id) {
		throw new apiError(400, 'User id is required');
	}

	if (!email && !name) {
		throw new apiError(400, 'At least one field is required');
	}

	const existingUserById = await prisma.user.findUnique({
		where: { id },
		select: {
			id: true,
		},
	});

	if (!existingUserById) {
		throw new apiError(404, 'User not found');
	}

	const updateData = {};

	if (name) {
		updateData.name = name;
	}

	if (email) {
		if (!email.includes('@')) {
			throw new apiError(400, ' enter correct email');
		}

		const existingUser = await prisma.user.findFirst({
			where: {
				email,
				NOT: { id },
			},
		});

		if (existingUser) {
			throw new apiError(409, 'User already exists with this email');
		}

		updateData.email = email;
	}

	const updatedUser = await prisma.user.update({
		where: { id },
		data: updateData,
		select: {
			id: true,
			name: true,
			email: true,
			role: true,
			isActive: true,
			createdAt: true,
			updatedAt: true,
		},
	});

	return res
		.status(200)
		.json(new apiResponse(updatedUser, 'User updated successfully', 200));
});

const updateUserStatus = asyncHandler(async (req, res) => {
	const { id } = req.params;
	const { isActive } = req.body;

	if (!id) {
		throw new apiError(400, 'User id is required');
	}

	if (typeof isActive !== 'boolean') {
		throw new apiError(400, 'isActive must be a boolean value');
	}

	const existingUser = await prisma.user.findUnique({
		where: { id },
		select: {
			id: true,
		},
	});

	if (!existingUser) {
		throw new apiError(404, 'User not found');
	}

	const updatedUser = await prisma.user.update({
		where: { id },
		data: { isActive },
		select: {
			id: true,
			name: true,
			email: true,
			role: true,
			isActive: true,
			createdAt: true,
			updatedAt: true,
		},
	});

	return res
		.status(200)
		.json(
			new apiResponse(
				updatedUser,
				'User status updated successfully',
				200,
			),
		);
});

const updateUserRole = asyncHandler(async (req, res) => {
	const { id } = req.params;
	const { role } = req.body;

	if (!id) {
		throw new apiError(400, 'User id is required');
	}

	if (!role) {
		throw new apiError(400, 'Role is required');
	}

	if (role !== 'ADMIN' && role !== 'VIEWER' && role !== 'ANALYST') {
		throw new apiError(400, 'Enter the correct user role');
	}

	const existingUser = await prisma.user.findUnique({
		where: { id },
		select: {
			id: true,
		},
	});

	if (!existingUser) {
		throw new apiError(404, 'User not found');
	}

	const updatedUser = await prisma.user.update({
		where: { id },
		data: { role },
		select: {
			id: true,
			name: true,
			email: true,
			role: true,
			isActive: true,
			createdAt: true,
			updatedAt: true,
		},
	});

	return res
		.status(200)
		.json(
			new apiResponse(updatedUser, 'User role updated successfully', 200),
		);
});

export {
	createUser,
	getAllUsers,
	getUserById,
	updateUser,
	updateUserRole,
	updateUserStatus,
};
