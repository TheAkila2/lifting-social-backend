"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPrograms = getPrograms;
exports.getProgram = getProgram;
exports.enrollProgram = enrollProgram;
exports.getEnrolledPrograms = getEnrolledPrograms;
exports.updateProgress = updateProgress;
exports.cancelEnrollment = cancelEnrollment;
const db_1 = require("../utils/db");
// Get all coaching programs (using coaches table)
async function getPrograms(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: programs, error } = await supabase
            .from('coaches')
            .select('*')
            .eq('featured', true); // Only featured coaches as programs
        if (error)
            throw error;
        res.json(programs || []);
    }
    catch (err) {
        console.error('Error fetching programs:', err);
        res.status(500).json({ message: 'Failed to fetch programs' });
    }
}
// Get single program
async function getProgram(req, res) {
    try {
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: program, error } = await supabase
            .from('coaches')
            .select('*')
            .eq('id', req.params.id)
            .single();
        if (error || !program) {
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
        const supabase = (0, db_1.getSupabaseClient)();
        // Check if program exists
        const { data: program, error: programError } = await supabase
            .from('coaches')
            .select('*')
            .eq('id', programId)
            .single();
        if (programError || !program) {
            return res.status(404).json({ message: 'Program not found' });
        }
        // Get user
        const { data: user, error: userError } = await supabase
            .from('website_users')
            .select('enrolled_programs')
            .eq('id', req.user.id)
            .single();
        if (userError || !user) {
            return res.status(404).json({ message: 'User not found' });
        }
        // Check if already enrolled
        const enrolledPrograms = user.enrolled_programs || [];
        const alreadyEnrolled = enrolledPrograms.some((p) => p.programId === programId && p.status === 'active');
        if (alreadyEnrolled) {
            return res.status(400).json({ message: 'Already enrolled in this program' });
        }
        // Add to enrolled programs
        enrolledPrograms.push({
            programId,
            enrolledAt: new Date().toISOString(),
            status: 'active',
            progress: 0,
        });
        await supabase
            .from('website_users')
            .update({ enrolled_programs: enrolledPrograms })
            .eq('id', req.user.id);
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
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: user, error } = await supabase
            .from('website_users')
            .select('enrolled_programs')
            .eq('id', req.user.id)
            .single();
        if (error || !user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json(user.enrolled_programs || []);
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
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: user, error } = await supabase
            .from('website_users')
            .select('enrolled_programs')
            .eq('id', req.user.id)
            .single();
        if (error || !user) {
            return res.status(404).json({ message: 'User not found' });
        }
        // Find enrolled program
        const enrolledPrograms = user.enrolled_programs || [];
        const programIndex = enrolledPrograms.findIndex((p) => p.programId === programId);
        if (programIndex === -1) {
            return res.status(404).json({ message: 'Program enrollment not found' });
        }
        // Update progress
        enrolledPrograms[programIndex].progress = progress;
        // If progress is 100, mark as completed
        if (progress >= 100) {
            enrolledPrograms[programIndex].status = 'completed';
        }
        await supabase
            .from('website_users')
            .update({ enrolled_programs: enrolledPrograms })
            .eq('id', req.user.id);
        res.json({ message: 'Progress updated successfully', enrolledProgram: enrolledPrograms[programIndex] });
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
        const supabase = (0, db_1.getSupabaseClient)();
        const { data: user, error } = await supabase
            .from('website_users')
            .select('enrolled_programs')
            .eq('id', req.user.id)
            .single();
        if (error || !user) {
            return res.status(404).json({ message: 'User not found' });
        }
        // Find enrolled program
        const enrolledPrograms = user.enrolled_programs || [];
        const programIndex = enrolledPrograms.findIndex((p) => p.programId === programId);
        if (programIndex === -1) {
            return res.status(404).json({ message: 'Program enrollment not found' });
        }
        // Update status to cancelled
        enrolledPrograms[programIndex].status = 'cancelled';
        await supabase
            .from('website_users')
            .update({ enrolled_programs: enrolledPrograms })
            .eq('id', req.user.id);
        res.json({ message: 'Enrollment cancelled successfully' });
    }
    catch (err) {
        console.error('Error cancelling enrollment:', err);
        res.status(500).json({ message: 'Failed to cancel enrollment' });
    }
}
