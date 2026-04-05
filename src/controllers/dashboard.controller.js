import asyncHandler from '../utils/asyncHandler.util.js';
import apiError from '../utils/apiError.util.js';
import apiResponse from '../utils/apiResponse.util.js';
import prisma from '../config/prismaConfig.js';

const getDashboardSummary = asyncHandler(async (req, res) => {
	// this would return total income, total Expense and net Balance
	const userId = req.user.id;

	if (!userId) {
		throw new apiError(401, 'Unauthorised access');
	}

	const user = await prisma.user.findUnique({
		where: { id: userId },
	});

	if (!user) {
		throw new apiError(404, 'User not found');
	}

	const financialSummary = await prisma.financialRecord.groupBy({
		by: ['type'],
		where: { userId: user.id },
		_sum: {
			amount: true,
		},
	});

	let totalIncome = 0;
	let totalExpense = 0;
	financialSummary.forEach((instance) => {
		if (instance.type === 'INCOME') {
			totalIncome = instance._sum.amount || 0;
		}
		if (instance.type === 'EXPENSE') {
			totalExpense = instance._sum.amount || 0;
		}
	});

	const netBalance = totalIncome - totalExpense;

	const data = {
		totalIncome,
		totalExpense,
		netBalance,
	};

	return res.status(200).json(
		new apiResponse(data, 'Financial Summary Successfully generated', 200),
	);
});
const getCategoryBreakdown = asyncHandler(async (req, res) => {
	const userId = req.user.id;
	if (!userId) {
		throw new apiError(401, 'Unauthorised access');
	}

	const user = await prisma.user.findUnique({
		where: { id: userId },
	});

	if (!user) {
		throw new apiError(404, 'User not found');
	}

	const categoryWiseSummary = await prisma.financialRecord.groupBy({
		by: ['categoryId', 'type'],
		where: { userId: user.id },
		_sum: { amount: true },
	});

	const categoryIds = categoryWiseSummary
		.map((item) => item.categoryId)
		.filter((categoryId) => categoryId !== null);

	const categories = await prisma.category.findMany({
		where: {
			id: {
				in: categoryIds,
			},
		},
		select: {
			id: true,
			name: true,
		},
	});

	const categoryMap = new Map(
		categories.map((category) => [category.id, category.name]),
	);

	const formattedCategoryWiseSummary = categoryWiseSummary.map((item) => ({
		categoryId: item.categoryId,
		categoryName: item.categoryId
			? categoryMap.get(item.categoryId) || 'Unknown Category'
			: 'Uncategorized',
		type: item.type,
		total: item._sum.amount || 0,
	}));

	return res.status(200).json(
		new apiResponse(
			formattedCategoryWiseSummary,
			'Category breakdown fetched successfully',
			200,
		),
	);
});
const getRecentActivity = asyncHandler(async (req, res) => {
	const userId = req.user.id;
	const limit = Number(req.query.limit) || 5;

	if (!userId) {
		throw new apiError(401, 'Unauthorised access');
	}

	if (limit <= 0) {
		throw new apiError(400, 'Limit must be a positive number');
	}

	const user = await prisma.user.findUnique({
		where: { id: userId },
	});

	if (!user) {
		throw new apiError(404, 'User not found');
	}

	const recentActivity = await prisma.financialRecord.findMany({
		where: { userId: user.id },
		orderBy: {
			date: 'desc',
		},
		take: limit,
		select: {
			id: true,
			amount: true,
			type: true,
			description: true,
			date: true,
			categoryId: true,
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

	return res.status(200).json(
		new apiResponse(
			recentActivity,
			'Recent activity fetched successfully',
			200,
		),
	);
});

const getTrends = asyncHandler(async (req, res) => {
	const userId = req.user.id;

	if (!userId) {
		throw new apiError(401, 'Unauthorised access');
	}

	const user = await prisma.user.findUnique({
		where: { id: userId },
	});

	if (!user) {
		throw new apiError(404, 'User not found');
	}

	const records = await prisma.financialRecord.findMany({
		where: { userId: user.id },
		orderBy: {
			date: 'asc',
		},
		select: {
			amount: true,
			type: true,
			date: true,
		},
	});

	const trendMap = new Map();

	records.forEach((record) => {
		const recordDate = new Date(record.date);
		const month = `${recordDate.getFullYear()}-${String(
			recordDate.getMonth() + 1,
		).padStart(2, '0')}`;

		if (!trendMap.has(month)) {
			trendMap.set(month, {
				month,
				totalIncome: 0,
				totalExpense: 0,
				netBalance: 0,
			});
		}

		const currentMonthData = trendMap.get(month);

		if (record.type === 'INCOME') {
			currentMonthData.totalIncome += record.amount;
		}

		if (record.type === 'EXPENSE') {
			currentMonthData.totalExpense += record.amount;
		}

		currentMonthData.netBalance =
			currentMonthData.totalIncome - currentMonthData.totalExpense;
	});

	const trends = Array.from(trendMap.values());

	return res
		.status(200)
		.json(new apiResponse(trends, 'Trends fetched successfully', 200));
});

export {
	getDashboardSummary,
	getCategoryBreakdown,
	getRecentActivity,
	getTrends,
};
