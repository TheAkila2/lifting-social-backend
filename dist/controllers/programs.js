"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPrograms = getPrograms;
exports.getProgram = getProgram;
exports.enrollProgram = enrollProgram;
exports.getEnrolledPrograms = getEnrolledPrograms;
exports.updateProgress = updateProgress;
exports.cancelEnrollment = cancelEnrollment;
const coach_1 = __importDefault(require("../models/coach"));
const user_1 = require("../models/user");
// Get all coaching programs
async function getPrograms(req, res) {
    try {
        const programs = await coach_1.default.find({ verified: true });
        res.json(programs);
    }
    catch (err) {
        console.error('Error fetching programs:', err);
        res.status(500).json({ message: 'Failed to fetch programs' });
    }
}
// Get single program
async function getProgram(req, res) {
    try {
        const program = await coach_1.default.findById(req.params.id);
        if (!program) {
            return res.status(404).json({ message: 'Program not found' });
        }
        res.json(program);
    }
    catch (err) {
        console.error('Error fetching program:', err);
        res.status(500).json({ message: 'Failed to fetch program' });
    }
}
// Enroll in a program
async function enrollProgram(req, res) {
    try {
        const { programId } = req.body;
        if (!programId) {
            return res.status(400).json({ message: 'Program ID is required' });
        }
        // Check if program exists
        const program = await coach_1.default.findById(programId);
        if (!program) {
            return res.status(404).json({ message: 'Program not found' });
        }
        // Get user
        const user = await user_1.User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        // Check if already enrolled
        const alreadyEnrolled = user.enrolledPrograms?.some((p) => p.programId.toString() === programId && p.status === 'active');
        if (alreadyEnrolled) {
            return res.status(400).json({ message: 'Already enrolled in this program' });
        }
        // Add to enrolled programs
        if (!user.enrolledPrograms) {
            user.enrolledPrograms = [];
        }
        user.enrolledPrograms.push({
            programId,
            enrolledAt: new Date(),
            status: 'active',
            progress: 0,
        });
        await user.save();
        res.json({
            message: 'Successfully enrolled in program',
            program: {
                programId,
                name: program.name,
                title: program.title,
                status: 'active'
            }
        });
    }
    catch (err) {
        console.error('Error enrolling in program:', err);
        res.status(500).json({ message: 'Failed to enroll in program' });
    }
}
// Get user's enrolled programs
async function getEnrolledPrograms(req, res) {
    try {
        const user = await user_1.User.findById(req.user.id).populate('enrolledPrograms.programId');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json(user.enrolledPrograms || []);
    }
    catch (err) {
        console.error('Error fetching enrolled programs:', err);
        res.status(500).json({ message: 'Failed to fetch enrolled programs' });
    }
}
// Update program progress
async function updateProgress(req, res) {
    try {
        const { programId, progress } = req.body;
        if (!programId || progress === undefined) {
            return res.status(400).json({ message: 'Program ID and progress are required' });
        }
        if (progress < 0 || progress > 100) {
            return res.status(400).json({ message: 'Progress must be between 0 and 100' });
        }
        const user = await user_1.User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        // Find enrolled program
        const enrolledProgram = user.enrolledPrograms?.find((p) => p.programId.toString() === programId);
        if (!enrolledProgram) {
            return res.status(404).json({ message: 'Program enrollment not found' });
        }
        // Update progress
        enrolledProgram.progress = progress;
        // If progress is 100, mark as completed
        if (progress >= 100) {
            enrolledProgram.status = 'completed';
        }
        await user.save();
        res.json({ message: 'Progress updated successfully', enrolledProgram });
    }
    catch (err) {
        console.error('Error updating progress:', err);
        res.status(500).json({ message: 'Failed to update progress' });
    }
}
// Cancel program enrollment
async function cancelEnrollment(req, res) {
    try {
        const { programId } = req.body;
        if (!programId) {
            return res.status(400).json({ message: 'Program ID is required' });
        }
        const user = await user_1.User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        // Find enrolled program
        const enrolledProgram = user.enrolledPrograms?.find((p) => p.programId.toString() === programId);
        if (!enrolledProgram) {
            return res.status(404).json({ message: 'Program enrollment not found' });
        }
        // Update status to cancelled
        enrolledProgram.status = 'cancelled';
        await user.save();
        res.json({ message: 'Enrollment cancelled successfully' });
    }
    catch (err) {
        console.error('Error cancelling enrollment:', err);
        res.status(500).json({ message: 'Failed to cancel enrollment' });
    }
}
