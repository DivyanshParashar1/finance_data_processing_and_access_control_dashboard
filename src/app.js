import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRouter from './routes/auth.route.js';
import usersRouter from './routes/users.route.js';
import recordRouter from './routes/records.route.js';
import dashboardRouter from './routes/dashboard.route.js';
import categoryRouter from './routes/categories.route.js';
import apiError from './utils/apiError.util.js';

const app = express();

app.use(
	cors({
		origin: process.env.CORS_ORIGIN,
		credentials: true,
	}),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static('public'));

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/users', usersRouter);
app.use('/api/v1/records', recordRouter);
app.use('/api/v1/dashboard', dashboardRouter);
app.use('/api/v1/categories', categoryRouter);

app.use((req, res, next) => {
	next(new apiError(404, 'Route not found'));
});

app.use((err, req, res, next) => {
	const statusCode = err.statusCode || 500;

	res.status(statusCode).json({
		success: false,
		message: err.message || 'Internal server error',
		errors: err.errors || [],
	});
});

export default app;
