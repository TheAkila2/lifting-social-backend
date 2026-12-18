"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStripeClient = getStripeClient;
const stripe_1 = __importDefault(require("stripe"));
const config_1 = require("../config");
let client = null;
function getStripeClient() {
    if (!client) {
        if (!config_1.STRIPE_SECRET_KEY) {
            throw new Error('STRIPE_SECRET_KEY must be set in environment');
        }
        // Pinned explicitly so a Stripe account-level API version bump never
        // silently changes response shapes/behavior underneath this code.
        client = new stripe_1.default(config_1.STRIPE_SECRET_KEY, { apiVersion: '2026-12-16.endive' });
    }
    return client;
}
