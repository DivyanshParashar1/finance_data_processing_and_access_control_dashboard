import asyncHandler from '../utils/asyncHandler.util.js';
import prisma from '../config/prismaConfig.js';
import apiResponse from '../utils/apiResponse.util.js';
import apiError from '../utils/apiError.util.js';

const createRecord = asyncHandler(async (req, res) => {
	const { amount, type, description, date, categoryId } = req.body;
	const userId = req.user.id;

	if (amount === undefined) {
		throw new apiError(400, 'Amount is required');
	}
	if (typeof amount !== 'number' || amount <= 0) {
		throw new apiError(400, 'Amount must be a positive number');
	}
	if (!type) {
		throw new apiError(400, 'Type is required');
	}
	if (type !== 'INCOME' && type !== 'EXPENSE') {
		throw new apiError(400, 'Choose the correct record type');
	}
	if (!date) {
		throw new apiError(400, 'Date is required');
	}

	const parsedDate = new Date(date);

	if (Number.isNaN(parsedDate.getTime())) {
		throw new apiError(400, 'Please enter correct date');
	}

	if (categoryId) {
		const category = await prisma.category.findUnique({
			where: { id: categoryId },
		});

		if (!category) {
			throw new apiError(404, 'Category not found');
		}

		if (category.type !== type) {
			throw new apiError(400, 'Category type and record type must match');
		}
	}

	const createdRecord = await prisma.financialRecord.create({
		data: {
			amount,
			type,
			description,
			date: parsedDate,
			categoryId: categoryId || null,
			userId,
		},
		select: {
			id: true,
			amount: true,
			type: true,
			description: true,
			date: true,
			categoryId: true,
			userId: true,
			createdAt: true,
			updatedAt: true,
			category: {
				select: {
					id: true,
					name: true,
					type: true,
				},
			},
		},
	});

	return res
		.status(201)
		.json(
			new apiResponse(createdRecord, 'Record created successfully', 201),
		);
});

const getAllRecords = asyncHandler(async (req, res) => {
	const { type, categoryId, startDate, endDate } = req.query;
	const rawPage = req.query.page;
	const rawLimit = req.query.limit;
	const search = req.query.search?.trim();
	const where = {};
	const page = rawPage === undefined ? 1 : Number(rawPage);
	const limit = rawLimit === undefined ? 10 : Number(rawLimit);

	if (!Number.isInteger(page) || page <= 0) {
		throw new apiError(400, 'Page must be a positive integer');
	}

	if (!Number.isInteger(limit) || limit <= 0) {
		throw new apiError(400, 'Limit must be a positive integer');
	}

	if (type) {
		if (type !== 'INCOME' && type !== 'EXPENSE') {
			throw new apiError(400, 'Choose the correct record type');
		}

		where.type = type;
	}

	if (categoryId) {
		where.categoryId = categoryId;
	}

	if (search) {
		where.description = {
			contains: search,
			mode: 'insensitive',
		};
	}

	if (startDate || endDate) {
		where.date = {};

		if (startDate) {
			const parsedStartDate = new Date(startDate);

			if (Number.isNaN(parsedStartDate.getTime())) {
				throw new apiError(400, 'Please enter correct start date');
			}
			// gte = greater than or equal to
			where.date.gte = parsedStartDate;
		}

		if (endDate) {
			const parsedEndDate = new Date(endDate);

			if (Number.isNaN(parsedEndDate.getTime())) {
				throw new apiError(400, 'Please enter correct end date');
			}
			// lte = lesser than or equal to
			where.date.lte = parsedEndDate;
		}
	}

	const skip = (page - 1) * limit;
	const totalRecords = await prisma.financialRecord.count({
		where,
	});

	const allRecords = await prisma.financialRecord.findMany({
		where,
		skip,
		take: limit,
		orderBy: {
			date: 'desc',
		},
		select: {
			id: true,
			amount: true,
			type: true,
			description: true,
			date: true,
			categoryId: true,
			userId: true,
			createdAt: true,
			updatedAt: true,
			category: {
				select: {
					id: true,
					name: true,
					type: true,
				},
			},
			user: {
				select: {
					id: true,
					name: true,
				},
			},
		},
	});

	const totalPages = Math.ceil(totalRecords / limit);
	const data = {
		records: allRecords,
		pagination: {
			page,
			limit,
			totalRecords,
			totalPages,
			hasNextPage: page < totalPages,
			hasPreviousPage: page > 1,
		},
	};

	return res
		.status(200)
		.json(new apiResponse(data, 'Records fetched successfully', 200));
});

const getRecordById = asyncHandler(async (req, res) => {
	const { id } = req.params;
	if (!id) {
		throw new apiError(400, 'Record id is required');
	}

	const record = await prisma.financialRecord.findUnique({
		where: { id },
		select: {
			id: true,
			amount: true,
			type: true,
			description: true,
			date: true,
			categoryId: true,
			userId: true,
			createdAt: true,
			updatedAt: true,
			category: {
				select: {
					id: true,
					name: true,
					type: true,
				},
			},
			user: {
				select: {
					id: true,
					name: true,
				},
			},
		},
	});

	if (!record) {
		throw new apiError(404, 'Record not found');
	}

	return res
		.status(200)
		.json(new apiResponse(record, 'Record fetched successfully', 200));
});

const updateRecord = asyncHandler(async (req, res) => {
	const { id } = req.params;
	const { amount, type, description, date, categoryId } = req.body;

	if (!id) {
		throw new apiError(400, 'Record id is required');
	}

	if (
		amount === undefined &&
		type === undefined &&
		description === undefined &&
		date === undefined &&
		categoryId === undefined
	) {
		throw new apiError(400, 'At least one field is required');
	}

	const existingRecord = await prisma.financialRecord.findUnique({
		where: { id },
		select: {
			id: true,
			type: true,
			categoryId: true,
		},
	});

	if (!existingRecord) {
		throw new apiError(404, 'Record not found');
	}

	const updateData = {};

	if (amount !== undefined) {
		if (typeof amount !== 'number' || amount <= 0) {
			throw new apiError(400, 'Amount must be a positive number');
		}

		updateData.amount = amount;
	}

	if (type !== undefined) {
		if (type !== 'INCOME' && type !== 'EXPENSE') {
			throw new apiError(400, 'Choose the correct record type');
		}

		updateData.type = type;
	}

	if (description !== undefined) {
		updateData.description = description;
	}

	if (date !== undefined) {
		const parsedDate = new Date(date);

		if (Number.isNaN(parsedDate.getTime())) {
			throw new apiError(400, 'Please enter correct date');
		}

		updateData.date = parsedDate;
	}

	if (categoryId !== undefined) {
		if (categoryId === null || categoryId === '') {
			updateData.categoryId = null;
		} else {
			const category = await prisma.category.findUnique({
				where: { id: categoryId },
			});

			if (!category) {
				throw new apiError(404, 'Category not found');
			}

			const finalType = updateData.type || existingRecord.type;

			if (category.type !== finalType) {
				throw new apiError(
					400,
					'Category type and record type must match',
				);
			}

			updateData.categoryId = categoryId;
		}
	} else if (updateData.type && existingRecord.categoryId) {
		const existingCategory = await prisma.category.findUnique({
			where: { id: existingRecord.categoryId },
		});

		if (existingCategory && existingCategory.type !== updateData.type) {
			throw new apiError(400, 'Category type and record type must match');
		}
	}

	const updatedRecord = await prisma.financialRecord.update({
		where: { id },
		data: updateData,
		select: {
			id: true,
			amount: true,
			type: true,
			description: true,
			date: true,
			categoryId: true,
			userId: true,
			createdAt: true,
			updatedAt: true,
			category: {
				select: {
					id: true,
					name: true,
					type: true,
				},
			},
			user: {
				select: {
					id: true,
					name: true,
				},
			},
		},
	});

	return res
		.status(200)
		.json(
			new apiResponse(updatedRecord, 'Record updated successfully', 200),
		);
});

const deleteRecord = asyncHandler(async (req, res) => {
	const { id } = req.params;

	if (!id) {
		throw new apiError(400, 'Record id is required');
	}

	const existingRecord = await prisma.financialRecord.findUnique({
		where: { id },
		select: {
			id: true,
		},
	});

	if (!existingRecord) {
		throw new apiError(404, 'Record not found');
	}

	await prisma.financialRecord.delete({
		where: { id },
	});

	return res
		.status(200)
		.json(new apiResponse({}, 'Record deleted successfully', 200));
});

export {
	createRecord,
	getAllRecords,
	getRecordById,
	updateRecord,
	deleteRecord,
};
