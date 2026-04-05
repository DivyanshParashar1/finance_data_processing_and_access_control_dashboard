import asyncHandler from '../utils/asyncHandler.util.js';
import apiResponse from '../utils/apiResponse.util.js';
import apiError from '../utils/apiError.util.js';
import prisma from '../config/prismaConfig.js';

const createCategory = asyncHandler(async (req, res) => {
	const { name, type } = req.body;

	if (!name) {
		throw new apiError(400, 'Category name is required');
	}

	if (!type) {
		throw new apiError(400, 'Category type is required');
	}

	if (type !== 'INCOME' && type !== 'EXPENSE') {
		throw new apiError(400, 'Choose the correct category type');
	}

	const existingCategory = await prisma.category.findUnique({
		where: {
			name_type: {
				name,
				type,
			},
		},
	});

	if (existingCategory) {
		throw new apiError(409, 'Category already exists');
	}

	const createdCategory = await prisma.category.create({
		data: {
			name,
			type,
		},
		select: {
			id: true,
			name: true,
			type: true,
			createdAt: true,
			updatedAt: true,
		},
	});

	return res
		.status(201)
		.json(
			new apiResponse(createdCategory, 'Category created successfully', 201),
		);
});

const getAllCategories = asyncHandler(async (req, res) => {
	const { type } = req.query;
	const where = {};

	if (type) {
		if (type !== 'INCOME' && type !== 'EXPENSE') {
			throw new apiError(400, 'Choose the correct category type');
		}

		where.type = type;
	}

	const allCategories = await prisma.category.findMany({
		where,
		orderBy: {
			name: 'asc',
		},
		select: {
			id: true,
			name: true,
			type: true,
			createdAt: true,
			updatedAt: true,
		},
	});

	return res
		.status(200)
		.json(
			new apiResponse(allCategories, 'Categories fetched successfully', 200),
		);
});

const getCategoryById = asyncHandler(async (req, res) => {
	const { id } = req.params;

	if (!id) {
		throw new apiError(400, 'Category id is required');
	}

	const category = await prisma.category.findUnique({
		where: { id },
		select: {
			id: true,
			name: true,
			type: true,
			createdAt: true,
			updatedAt: true,
		},
	});

	if (!category) {
		throw new apiError(404, 'Category not found');
	}

	return res
		.status(200)
		.json(new apiResponse(category, 'Category fetched successfully', 200));
});

const updateCategory = asyncHandler(async (req, res) => {
	const { id } = req.params;
	const { name, type } = req.body;

	if (!id) {
		throw new apiError(400, 'Category id is required');
	}

	if (!name && !type) {
		throw new apiError(400, 'At least one field is required');
	}

	const existingCategory = await prisma.category.findUnique({
		where: { id },
		select: {
			id: true,
			name: true,
			type: true,
		},
	});

	if (!existingCategory) {
		throw new apiError(404, 'Category not found');
	}

	const updateData = {};

	if (name) {
		updateData.name = name;
	}

	if (type) {
		if (type !== 'INCOME' && type !== 'EXPENSE') {
			throw new apiError(400, 'Choose the correct category type');
		}

		updateData.type = type;
	}

	const finalName = updateData.name || existingCategory.name;
	const finalType = updateData.type || existingCategory.type;

	const duplicateCategory = await prisma.category.findFirst({
		where: {
			name: finalName,
			type: finalType,
			NOT: { id },
		},
	});

	if (duplicateCategory) {
		throw new apiError(409, 'Category already exists');
	}

	const updatedCategory = await prisma.category.update({
		where: { id },
		data: updateData,
		select: {
			id: true,
			name: true,
			type: true,
			createdAt: true,
			updatedAt: true,
		},
	});

	return res
		.status(200)
		.json(
			new apiResponse(updatedCategory, 'Category updated successfully', 200),
		);
});

const deleteCategory = asyncHandler(async (req, res) => {
	const { id } = req.params;

	if (!id) {
		throw new apiError(400, 'Category id is required');
	}

	const existingCategory = await prisma.category.findUnique({
		where: { id },
		select: {
			id: true,
		},
	});

	if (!existingCategory) {
		throw new apiError(404, 'Category not found');
	}

	await prisma.category.delete({
		where: { id },
	});

	return res
		.status(200)
		.json(new apiResponse({}, 'Category deleted successfully', 200));
});

export {
	createCategory,
	getAllCategories,
	getCategoryById,
	updateCategory,
	deleteCategory,
};
