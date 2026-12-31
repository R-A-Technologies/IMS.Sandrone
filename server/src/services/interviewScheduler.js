import mongoose from 'mongoose';
import User from '../models/User.js';
import Intern from '../models/Intern.js';
import { Interview } from '../models/Interview.js';
import InterviewAvailability from '../models/InterviewAvailability.js';

// Interview duration: 30 minutes
export const SLOT_DURATION = 30 * 60 * 1000;

// Scheduling lock to prevent simultaneous bookings
export async function withInterviewSchedulingLock(operation) {
    const locks = mongoose.connection.collection(
        'interview_schedule_locks'
    );

    try {
        await locks.updateOne(
            { _id: 'schedule' },
            { $setOnInsert: { revision: 0 } },
            { upsert: true }
        );
    } catch (error) {
        if (error.code !== 11000) throw error;
    }

    const session = await mongoose.startSession();

    try {
        return await session.withTransaction(async () => {

            await locks.updateOne(
                { _id: 'schedule' },
                { $inc: { revision: 1 } },
                { session }
            );

            return operation(session);

        });
    } finally {
        await session.endSession();
    }
}

// Automatic interview scheduling
export async function matchInterviewSlot(startAt, actorId) {

    const start = new Date(startAt);

    if (
        !Number.isFinite(start.getTime()) ||
        start <= new Date()
    ) {
        return null;
    }

    const end = new Date(
        start.getTime() + SLOT_DURATION
    );

    return withInterviewSchedulingLock(async session => {

        // Find students requesting the selected time
        const students = await InterviewAvailability.find({
            kind: 'student',
            start,
            end,
            status: 'open'
        })
            .sort({ createdAt: 1 })
            .session(session);

        // Find available interviewers
        const interviewers = await InterviewAvailability.find({
            kind: 'host',
            start,
            end,
            status: 'open'
        })
            .sort({ createdAt: 1 })
            .session(session);

        // Wait until both participants are available
        if (!students.length || !interviewers.length) {
            return null;
        }

        for (const studentSlot of students) {

            const studentUser = await User.findOne({
                _id: studentSlot.user,
                role: 'intern',
                active: true
            }).session(session);

            if (!studentUser) continue;

            const candidate = await Intern.findOne({
                user: studentSlot.user
            }).session(session);

            if (!candidate) continue;

            // Prevent student scheduling conflicts
            const studentConflict = await Interview.exists({
                candidate: candidate._id,
                startAt: { $lt: end },
                endAt: { $gt: start },
                status: { $ne: 'cancelled' }
            }).session(session);

            if (studentConflict) continue;

            for (const interviewerSlot of interviewers) {

                const interviewer = await User.findOne({
                    _id: interviewerSlot.user,
                    role: 'interviewer',
                    active: true
                }).session(session);

                if (!interviewer) continue;

                // Prevent interviewer scheduling conflicts
                const interviewerConflict = await Interview.exists({
                    interviewer: interviewer._id,
                    startAt: { $lt: end },
                    endAt: { $gt: start },
                    status: { $ne: 'cancelled' }
                }).session(session);

                if (interviewerConflict) continue;

                // Reserve both slots
                const reserved = await InterviewAvailability.updateMany(
                    {
                        _id: {
                            $in: [
                                studentSlot._id,
                                interviewerSlot._id
                            ]
                        },
                        status: 'open'
                    },
                    {
                        $set: { status: 'matched' }
                    },
                    { session }
                );

                if (reserved.modifiedCount !== 2) {
                    throw new Error(
                        'The selected slots are no longer available.'
                    );
                }

                // Automatically create the interview appointment
                const [interview] = await Interview.create([{
                    candidate: candidate._id,
                    interviewer: interviewer._id,
                    startAt: start,
                    endAt: end,
                    timezone: 'Asia/Kolkata',
                    mode: 'online',
                    industry: candidate.industry || '',
                    course: candidate.course || '',
                    status: 'confirmed',
                    createdBy: actorId
                }], { session });

                return {
                    interview,
                    candidate,
                    interviewer
                };
            }
        }

        return null;
    });
}