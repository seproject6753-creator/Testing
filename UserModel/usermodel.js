import mongoose from 'mongoose';
const userSchema = new mongoose.Schema({
    rollnumber: { type: String, required: true, unique: true, trim: true },
    name : { type: String, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
}, { timestamps: true });
const User = mongoose.model('User', userSchema);
export default User;