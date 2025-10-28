import User from "../UserModel/usermodel.js";
import jwt from "jsonwebtoken";
import nodemailer  from "nodemailer";
import bcrypt from 'bcryptjs';

// Configure mailer using environment variables
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL,
        pass: process.env.PASS,
    }
});
export const Signup = async (req, res) => {
    const { name ,rollnumber, password } = req.body;
    try {
        if (!rollnumber || !password || !name) {
            return res.status(400).json({ message: "Missing required fields" });
        }
        // derive and validate email
        const email = `${rollnumber}@iiita.ac.in`;
        const iiitaEmailRegex = /^[a-zA-Z0-9._%+-]+@iiita\.ac\.in$/;
        if (!iiitaEmailRegex.test(email)) {
            return res.status(400).json({ message: "Invalid email format" });
        }
        // check for existing user by rollnumber or email
        const existingUser = await User.findOne({ $or: [{ rollnumber }, { email }] });
        if (existingUser) {
            return res.status(400).json({ message: "User already exists" });
        }
        const hashed = bcrypt.hashSync(password, 10);
        const newUser = new User({ name, rollnumber, email, password: hashed });
        await newUser.save();
    const token = jwt.sign({ rollnumber: newUser.rollnumber }, process.env.JWT_SECRET || 'dev_jwt_secret', { expiresIn: '1h' });
        return res.status(201).json({ message: "User created successfully",token : token });
    } catch (error) {
       console.error('Signup error:', error);
       if (error && error.code === 11000) {
           return res.status(400).json({ message: "User already exists" });
       }
       return res.status(500).json({ message: "Server error" });
    }
};
export const Signin = async (req, res) => {
    const {rollnumber, password} = req.body;
    try {
        const user = await User.findOne({ rollnumber });
        if (!user || !bcrypt.compareSync(password, user.password)) {
            return res.status(401).json({ message: "Invalid credentials" });
        }
    const token = jwt.sign({ rollnumber: user.rollnumber }, process.env.JWT_SECRET || 'dev_jwt_secret', { expiresIn: '1h' });
        return res.status(200).json({ message: "Signin successful", token : token });
    } catch (error) {
        return res.status(500).json({ message: "Server error" });
    }
};
export const DirectSignin = async (req, res) => {
    const { rollnumber,password } = req.body;
    try {
        const user = await User.findOne({ rollnumber });
        if (!user) {
            return res.status(401).json({ message: "Invalid credentials" });
        }
        const actPassword = user.password;
        if (!bcrypt.compareSync(password, actPassword)) {
            return res.status(401).json({ message: "Invalid credentials" });
        }
    const token = jwt.sign({ rollnumber: user.rollnumber }, process.env.JWT_SECRET || 'dev_jwt_secret', { expiresIn: '1h' });
        return res.status(200).json({ message: "Signin successful", token : token });
    } catch (error) {
        return res.status(500).json({ message: "Server error" });
    }
};

export const SendOtp = async (req, res) => {
    const { rollnumber } = req.body;
    try {
        const user = await User.findOne({ rollnumber });
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }  
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const encryptedOtp = bcrypt.hashSync(otp, 10);
        // Derive email from rollnumber
        const email = `${rollnumber}@iiita.ac.in`;
        // Validate email with a strict domain-specific regex
        const iiitaEmailRegex = /^[a-zA-Z0-9._%+-]+@iiita\.ac\.in$/;
        if (!iiitaEmailRegex.test(email)) {
            return res.status(400).json({ message: "Invalid email format" });
        }
        const mailOptions = {
            from: process.env.EMAIL,
            to: email,
            subject: 'Your OTP Code',
            text: `Your OTP code is ${otp}`
        }
        await transporter.sendMail(mailOptions);
        return res.status(200).json({ message: "OTP sent successfully", otp: encryptedOtp });
    } catch (error) {
        console.error('SendOtp error:', error);
        return res.status(500).json({ message: "Server error" });
    }
};
// OTP-based signin without storing OTP on server.
// Client sends the plain OTP and the encrypted OTP received earlier; server validates and issues a JWT.
export const SigninOtp = async (req, res) => {
    const { rollnumber, otp, otpHash } = req.body;
    try {
        const user = await User.findOne({ rollnumber });
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        const ok = bcrypt.compareSync(otp, otpHash || '');
        if (!ok) {
            return res.status(401).json({ message: "Invalid OTP" });
        }
        const token = jwt.sign({ rollnumber: user.rollnumber }, process.env.JWT_SECRET || 'dev_jwt_secret', { expiresIn: '1h' });
        return res.status(200).json({ message: "Signin successful", token });
    } catch (error) {
        return res.status(500).json({ message: "Server error" });
    }
};
export const ForgotPassword = async (req, res) => {
    const {rollnumber} = req.body;
    try {
        const user = await User.findOne({ rollnumber });
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        const email = `${rollnumber}@iiita.ac.in`;
        const iiitaEmailRegex = /^[a-zA-Z0-9._%+-]+@iiita\.ac\.in$/;
        if (!iiitaEmailRegex.test(email)) {
            return res.status(400).json({ message: "Invalid email format" });
        }
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const encryptedOtp = bcrypt.hashSync(otp, 10);
        const mailOptions = {
            from: process.env.EMAIL,
            to: email,
            subject: 'Password Reset OTP',
            text :`Your password reset OTP is ${otp}. It expires in 10 minutes. Do not share it with anyone.`
        };
        await transporter.sendMail(mailOptions);
        return res.status(200).json({ message: "OTP sent successfully", otp: encryptedOtp });
    }
    catch (error) {
        return res.status(500).json({ message: "Server error" });
    }
};
export const ResetPassword = async (req, res) => {
    const { rollnumber, newPassword, otp, otpHash } = req.body;
    try {
        // Normalize and validate inputs early
        const rn = String(rollnumber || '').trim();
        const npw = String(newPassword || '');
        const otpStr = String(otp || '').trim();
        const otpHashStr = String(otpHash || '').trim();

        if (!rn || !npw || !otpStr || !otpHashStr) {
            console.warn('ResetPassword validation failed: missing fields', { rnPresent: !!rn, npwPresent: !!npw, otpPresent: !!otpStr, otpHashPresent: !!otpHashStr });
            return res.status(400).json({ message: "Missing required fields" });
        }
        if (typeof npw !== 'string' || npw.length < 8) {
            console.warn('ResetPassword validation failed: weak password length', { rn });
            return res.status(400).json({ message: "Password must be at least 8 characters long" });
        }
        // OTP should be exactly 6 digits
        const otpFormat = /^\d{6}$/;
        if (!otpFormat.test(otpStr)) {
            console.warn('ResetPassword validation failed: invalid OTP format', { rn });
            return res.status(400).json({ message: "Invalid OTP format" });
        }

        const user = await User.findOne({ rollnumber: rn });
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        // Verify OTP using provided hash
        let ok = false;
        try {
            ok = bcrypt.compareSync(otpStr, otpHashStr);
        } catch (e) {
            console.error('OTP compare error:', e);
            return res.status(400).json({ message: "Invalid OTP" });
        }
        if (!ok) {
            console.warn('ResetPassword failed: OTP mismatch', { rn });
            return res.status(401).json({ message: "Invalid OTP" });
        }
        // Backfill email for legacy users if missing
        if (!user.email) {
            const derivedEmail = `${rn}@iiita.ac.in`;
            const iiitaEmailRegex = /^[a-zA-Z0-9._%+-]+@iiita\.ac\.in$/;
            if (!iiitaEmailRegex.test(derivedEmail)) {
                return res.status(400).json({ message: "Invalid email format" });
            }
            user.email = derivedEmail.toLowerCase();
        }
        user.password = bcrypt.hashSync(npw, 10);
        try {
            await user.save();
        } catch (e) {
            // Handle unique index collision on email if any
            if (e && e.code === 11000) {
                return res.status(400).json({ message: "User already exists with this email" });
            }
            throw e;
        }
        console.info('Password reset successful', { rn });
        return res.status(200).json({ message: "Password reset successful" });
    } catch (error) {
        console.error('ResetPassword error:', error);
        return res.status(500).json({ message: "Server error" });
    }
}

// Authenticated password change using current password
export const ChangePassword = async (req, res) => {
    try {
        const rn = req.user?.rollnumber;
        const { currentPassword, newPassword } = req.body || {};

        if (!rn) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        if (!currentPassword || !newPassword) {
            return res.status(400).json({ message: 'Missing required fields' });
        }
        if (typeof newPassword !== 'string' || newPassword.length < 8) {
            return res.status(400).json({ message: 'Password must be at least 8 characters long' });
        }

        const user = await User.findOne({ rollnumber: rn });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        const match = bcrypt.compareSync(String(currentPassword), String(user.password));
        if (!match) {
            return res.status(401).json({ message: 'Current password is incorrect' });
        }
        user.password = bcrypt.hashSync(String(newPassword), 10);
        await user.save();
        console.info('ChangePassword successful', { rn });
        return res.status(200).json({ message: 'Password updated successfully' });
    } catch (error) {
        console.error('ChangePassword error:', error);
        return res.status(500).json({ message: 'Server error' });
    }
}

// Update basic profile fields (currently: name)
export const UpdateProfile = async (req, res) => {
    try {
        const rn = req.user?.rollnumber;
        if (!rn) return res.status(401).json({ message: 'Unauthorized' });
        const { name } = req.body || {};
        if (name === undefined) {
            return res.status(400).json({ message: 'No fields to update' });
        }
        const trimmed = String(name).trim();
        if (trimmed.length === 0) {
            return res.status(400).json({ message: 'Name cannot be empty' });
        }
        const user = await User.findOneAndUpdate(
            { rollnumber: rn },
            { $set: { name: trimmed } },
            { new: true }
        ).lean();
        if (!user) return res.status(404).json({ message: 'User not found' });
        return res.status(200).json({ rollnumber: user.rollnumber, name: user.name, email: user.email });
    } catch (error) {
        console.error('UpdateProfile error:', error);
        return res.status(500).json({ message: 'Server error' });
    }
}