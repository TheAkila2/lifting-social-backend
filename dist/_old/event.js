"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.Event = void 0;
const mongoose_1 = __importStar(require("mongoose"));
const EventSchema = new mongoose_1.Schema({
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, required: true },
    eventType: {
        type: String,
        enum: ['meet', 'competition', 'training', 'seminar', 'news', 'announcement'],
        default: 'meet'
    },
    location: { type: String },
    venue: { type: String },
    startDate: { type: Date, required: true },
    endDate: { type: Date },
    registrationDeadline: { type: Date },
    registrationLink: { type: String },
    registrationStartDate: { type: Date },
    registrationEndDate: { type: Date },
    preliminaryEntryStart: { type: Date },
    preliminaryEntryDeadline: { type: Date },
    finalEntryStart: { type: Date },
    finalEntryDeadline: { type: Date },
    coverImage: { type: String },
    organizer: { type: String },
    contactEmail: { type: String },
    contactPhone: { type: String },
    isFeatured: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: true },
    maxParticipants: { type: Number },
    currentParticipants: { type: Number, default: 0 },
    entryFee: { type: Number },
    categories: [{ type: String }],
    rules: { type: String },
    schedule: { type: String },
    eventStatus: {
        type: String,
        enum: ['registration', 'preliminary_entries', 'final_entries', 'competition', 'completed', 'cancelled'],
        default: 'registration'
    },
    weightCategories: [{ type: String }],
    requireQualifyingTotal: { type: Boolean, default: false },
    requireMedicalClearance: { type: Boolean, default: false },
}, { timestamps: true });
exports.Event = mongoose_1.default.models.Event || mongoose_1.default.model('Event', EventSchema);
