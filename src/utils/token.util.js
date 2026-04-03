import jwt from 'jsonwebtoken';

const generateAccessToken = (user) => {
	return jwt.sign(
		{
			id: user.id,
			email: user.email,
			role: user.role,
			isActive: user.isActive,
		},
		process.env.ACCESS_TOKEN_SECRET,
		{
			expiresIn: process.env.ACCESS_TOKEN_EXPIRY,
		},
	);
};

const generateRefreshToken = (user) => {
	return jwt.sign(
		{
			id: user.id,
			role: user.role,
			isActive: user.isActive,
		},
		process.env.REFRESH_TOKEN_SECRET,
		{
			expiresIn: process.env.REFRESH_TOKEN_EXPIRY,
		},
	);
};

export { generateAccessToken, generateRefreshToken };
