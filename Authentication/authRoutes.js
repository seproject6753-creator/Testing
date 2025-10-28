import { Router } from "express";
import { Signup, Signin, DirectSignin, SendOtp, ForgotPassword, ResetPassword, SigninOtp, ChangePassword, UpdateProfile } from "./authController.js";
import { verifyToken } from "./authMiddleware.js";
import User from "../UserModel/usermodel.js";
const router = Router();
router.post("/signup", Signup);
router.post("/signin", Signin); 
router.post("/directsignin", DirectSignin);
router.post("/send-otp", SendOtp);
router.post("/signin-otp", SigninOtp);
router.post("/forgot-password", ForgotPassword);
router.post("/reset-password", ResetPassword);
router.post('/change-password', verifyToken, ChangePassword);
router.patch('/profile', verifyToken, UpdateProfile);
// Example protected route
router.get('/me', verifyToken, async (req, res) => {
	try {
		const user = await User.findOne({ rollnumber: req.user.rollnumber }).lean();
		if (!user) return res.status(404).json({ message: 'User not found' });
		const roll = String(user.rollnumber || '');
		const id = roll.toLowerCase();
		let branch;
		if (id.includes('iit')) branch = 'Information Technology';
		else if (id.includes('iec')) branch = 'Electronics and Communication Engineering';
		const yearMatch = roll.match(/20\d{2}/);
		const batch = yearMatch ? yearMatch[0] : undefined;
		res.json({ rollnumber: user.rollnumber, name: user.name, email: user.email, branch, batch });
	} catch (e) {
		res.status(500).json({ message: 'Server error' });
	}
});
export default router;