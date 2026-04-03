import apiError from '../utils/apiError.util.js';

const allowRoles =
	(...allowedRoles) =>
	(req, res, next) => {
		if (!req.user) {
			throw new apiError(
				401,
				'Authentication required before authorisation',
			);
		}
		const hasPermission = allowedRoles.includes(req.user.role);

		if (!hasPermission) {
			throw new apiError(
				403,
				`Role ${req.user.role} is not authorised to access this resource`,
			);
		}
		next();
	};
export default allowRoles;
