"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const coachSchema = new mongoose_1.default.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    bio: {
        type: String,
        required: true
    },
    specializations: {
        type: [String],
        default: []
    },
    certifications: {
        type: [String],
        default: []
    },
    experience: {
        type: Number,
        required: true,
        min: 0
    },
    availability: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    phone: {
        type: String,
        required: true,
        trim: true
    },
    image: {
        type: String,
        default: ''
    },
    featured: {
        type: Boolean,
        default: false
    },
    championsCount: {
        type: Number,
        default: 0,
        min: 0
    }
}, {
    timestamps: true
});
exports.default = mongoose_1.default.model('Coach', coachSchema);
