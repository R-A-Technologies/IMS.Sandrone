import mongoose from 'mongoose';

const schema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    kind: {
        type: String,
        enum: ['student', 'host'],
        required: true
    },
    start: {
        type: Date,
        required: true
    },
    end: {
        type: Date,
        required: true
    },
    status: {
        type: String,
        enum: ['open', 'matched'],
        default: 'open'
    }
}, {
    timestamps: true
});

schema.index(
    { user: 1, start: 1 },
    { unique: true }
);

schema.index({
    start: 1,
    kind: 1,
    status: 1,
    createdAt: 1
});

export default mongoose.model(
    'InterviewAvailability',
    schema
);