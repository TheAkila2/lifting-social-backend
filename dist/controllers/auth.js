"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.signup = signup;
exports.login = login;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const db_1 = require("../utils/db");
const jwt_1 = require("../utils/jwt");
async function signup(req, res) {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password)
            return res.status(400).json({ message: 'Missing fields' });
        const supabase = (0, db_1.getSupabaseClient)();
        // Check if user exists
        const { data: existing } = await supabase
            .from('website_users')
            .select('id')
            .eq('email', email)
            .single();
        if (existing)
            return res.status(409).json({ message: 'Email already registered' });
        const hash = await bcryptjs_1.default.hash(password, 10);
        // Create user
        const { data: user, error } = await supabase
            .from('website_users')
            .insert([{
                name,
                email,
                password: hash,
                role: 'user'
            }])
            .select()
            .single();
        if (error) {
            console.error('Signup error:', error);
            return res.status(500).json({ message: 'Failed to create user' });
        }
        const token = (0, jwt_1.signToken)({ id: user.id, email: user.email, name: user.name, role: user.role });
        return res.status(201).json({
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            },
            token
        });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
async function login(req, res) {
    try {
        const { email, password } = req.body;
        if (!email || !password)
            return res.status(400).json({ message: 'Missing fields' });
        const supabase = (0, db_1.getSupabaseClient)();
        // Find user by email
        const { data: user, error } = await supabase
            .from('website_users')
            .select('*')
            .eq('email', email)
            .single();
        if (error || !user)
            return res.status(401).json({ message: 'Invalid credentials' });
        const ok = await bcryptjs_1.default.compare(password, user.password);
        if (!ok)
            return res.status(401).json({ message: 'Invalid credentials' });
        const token = (0, jwt_1.signToken)({ id: user.id, email: user.email, name: user.name, role: user.role });
        return res.json({
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            },
            token
        });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Server error' });
    }
}
