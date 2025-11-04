"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectDB = connectDB;
const mongoose_1 = __importDefault(require("mongoose"));
const config_1 = require("../config");
const globalRef = global;
if (!globalRef._mongoCache) {
    globalRef._mongoCache = { conn: null, promise: null };
}
async function connectDB() {
    if (globalRef._mongoCache.conn) {
        return globalRef._mongoCache.conn;
    }
    if (!config_1.MONGODB_URI) {
        throw new Error('MONGODB_URI is not set in environment');
    }
    if (!globalRef._mongoCache.promise) {
        globalRef._mongoCache.promise = mongoose_1.default
            .connect(config_1.MONGODB_URI)
            .then((m) => m);
    }
    globalRef._mongoCache.conn = await globalRef._mongoCache.promise;
    return globalRef._mongoCache.conn;
}
