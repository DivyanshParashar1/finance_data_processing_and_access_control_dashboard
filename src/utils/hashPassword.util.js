import bcrypt from 'bcryptjs';

const saltRounds = 10;

const hashPassword = async (password) => {
	return bcrypt.hash(password, saltRounds);
};

const comparePassword = async (plainPassword, hashedPassword) => {
	return bcrypt.compare(plainPassword, hashedPassword);
};

export { hashPassword, comparePassword };
