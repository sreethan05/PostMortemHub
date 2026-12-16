import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
const router = Router();
router.post('/login', async (req,res) => { const email = String(req.body.email || '').trim().toLowerCase(); const password = String(req.body.password || ''); if (!email || !password) return res.status(400).json({error:'Email and password are required.'}); const user = await User.findOne({email}); if (!user || !(await bcrypt.compare(password,user.passwordHash))) return res.status(401).json({error:'Email or password is incorrect.'}); const token = jwt.sign({sub:user.id}, process.env.JWT_SECRET, {expiresIn:'8h'}); res.json({token,user:{id:user.id,name:user.name,email:user.email,role:user.role}}); });
export default router;
