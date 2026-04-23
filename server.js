require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const nodemailer = require('nodemailer');
const { createClient } = require('redis');

const app = express();
app.use(express.json());
app.use(cookieParser());

// --- Database Connections ---
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/mern-app');

const redisClient = createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379' });
redisClient.connect().catch(console.error);

// --- Schemas ---
const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true }
});
const User = mongoose.model('User', UserSchema);

const OTPSchema = new mongoose.Schema({
  email: String,
  otp: String,
  createdAt: { type: Date, expires: '10m', default: Date.now } // Auto-deletes after 10 mins
});
const OTP = mongoose.model('OTP', OTPSchema);

// --- Middleware ---
const catchAsync = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

const verifyToken = catchAsync(async (req, res, next) => { //used in various pages for checking whether user is loggedIn or not
  const token = req.cookies.token;
  if (!token) throw new Error('Not authenticated');
  
  const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
  req.user = decoded;
  next();
});

// --- Nodemailer Setup ---
const transporter = nodemailer.createTransport({
  service: 'gmail',
  host: "smtp.gmail.com",
  port: 587,
  secure: false, // TLS
  auth: {
    user: process.env.MY_EMAIL, 
    pass: process.env.MY_PASSWORD, 
  },
});

// --- Routes ---

// 1. Register
app.post('/api/register', catchAsync(async (req, res) => {
  const { email, password } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);
  
  const user = await User.create({ email, password: hashedPassword });
  
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'secret', { expiresIn: '1d' });
  res.cookie('token', token, { httpOnly: true });
  
  // Cache user profile in Redis
  await redisClient.set(email,JSON.stringify(user));
  
  res.status(201).json({ message: 'User registered', user: { email: user.email } });
}));

// 2. Login
app.post('/api/login', catchAsync(async (req, res) => {
  const { email, password } = req.body;
  //logic of just below 10 lines is- firstly check in cache and if it's not then look in DB but save it to the cache alos 
   const cacheUser = await redisClient.get(email);
    let user;
    if(cacheUser){
        user = JSON.parse(cacheUser);
    }else{
        user = await User.findOne({email});
        if(user){
            await redisClient.set(email,JSON.stringify(user));
        }
    }

  if(!user) throw new Error("User not found");
  const match = await bcrypt.compare(password,user.password);
  if(!match) throw new Error("Invalid password");
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'secret', { expiresIn: '1d' });
  res.cookie('token', token, { httpOnly: true });

  res.json({success:true});
}));

// 3. Forgot Password - Step 1: Generate OTP
app.post('/api/forgot-password/generate', catchAsync(async (req, res) => {
  const { email } = req.body;
  const cacheUser = await redisClient.get(email);
    let user;
    if(cacheUser){
        user = JSON.parse(cacheUser);
    }else{
        user = await User.findOne({email});
        if(user){
            await redisClient.set(email,JSON.stringify(user));
        }
    }
  if (!user) throw new Error('User not found');

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  await OTP.create({ email, otp }); // Will auto-expire in 10 mins
  await redisClient.set(`otp:${email}`, otp, {EX: 600}); // Save in Redis with 10 min expiry

  await transporter.sendMail({
    from: process.env.EMAIL,
    to: email,
    subject: 'Password Reset OTP',
    text: `Your OTP is ${otp}. It expires in 10 minutes.`
  });

  res.json({ message: 'OTP sent to email' });
}));

// 4. Forgot Password - Step 2: Verify OTP
app.post('/api/forgot-password/verify', catchAsync(async (req, res) => {
    const { email, otp } = req.body;
    const cachedOTP = await redisClient.get(`otp:${email}`);
    if (cachedOTP) {
        if (cachedOTP !== otp) {
            throw new Error("Invalid OTP");
        }
        return res.json({ message: 'OTP verified, proceed to reset password' });
    }

  const validOtp = await OTP.findOne({ email, otp });
  
  if (!validOtp ||Date.now() > otpRecord.createdAt.getTime() + 60 * 60 * 1000) throw new Error('Invalid or expired OTP');
  
  // Temporarily cache that this user has passed OTP verification (valid for 5 mins)
  await redisClient.setEx(`otp-verified:${email}`, 300, 'true');
  
  res.json({ message: 'OTP verified, proceed to reset password' });
}));

// 5. Forgot Password - Step 3: Reset Password
app.post('/api/forgot-password/reset', catchAsync(async (req, res) => {
  const { email, newPassword } = req.body;
  
  // Check if they passed the OTP step via Redis cache
  const isVerified = await redisClient.get(`otp-verified:${email}`);
  if (!isVerified) throw new Error('Unauthorized reset attempt. Please verify OTP first.');

  const hashedPassword = await bcrypt.hash(newPassword, 10);
  await User.findOneAndUpdate({ email }, { password: hashedPassword });
  
  // Cleanup DB and Cache
  await OTP.deleteMany({ email });
  await redisClient.del(`otp-verified:${email}`);
  await redisClient.del(`otp:${email}`);
  await redisClient.del(email);
  
  res.json({ message: 'Password reset successfully' });
}));

// --- Global Error Handler ---
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    status: 'error',
    message: err.message || 'Internal Server Error'
  });
});

app.listen(5000, () => console.log('Server running on port 5000'));