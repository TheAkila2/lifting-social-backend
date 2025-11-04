"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const routes_1 = __importDefault(require("./routes"));
const config_1 = require("./config");
const db_1 = require("./utils/db");
async function main() {
    try {
        await (0, db_1.connectDB)();
        console.log('Connected to MongoDB');
    }
    catch (err) {
        console.warn('MongoDB connection warning:', err);
    }
    const app = (0, express_1.default)();
    app.use((0, cors_1.default)());
    app.use(express_1.default.json());
    app.use(routes_1.default);
    app.listen(config_1.PORT, () => console.log(`API listening on http://localhost:${config_1.PORT}`));
}
main().catch((err) => {
    console.error(err);
    process.exit(1);
});
