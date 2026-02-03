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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supabase_js_1 = require("@supabase/supabase-js");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_KEY || '';
const supabase = (0, supabase_js_1.createClient)(supabaseUrl, supabaseKey);
async function updateConstraint() {
    try {
        console.log('🔧 Updating event_registrations status constraint...');
        const sql = fs.readFileSync(path.join(__dirname, '../add-pending-status.sql'), 'utf8');
        const { data, error } = await supabase.rpc('exec_sql', { sql });
        if (error) {
            // Try direct query if RPC doesn't work
            const queries = sql.split(';').filter(q => q.trim());
            for (const query of queries) {
                if (query.trim()) {
                    const result = await supabase.from('_sql').select().limit(0);
                    console.log('Running query...');
                }
            }
            console.log('⚠️  Could not execute via RPC. Please run the SQL manually in Supabase SQL Editor:');
            console.log('\n' + sql + '\n');
        }
        else {
            console.log('✅ Constraint updated successfully!');
        }
    }
    catch (err) {
        console.error('Error:', err);
        console.log('\n📋 Please run this SQL in Supabase SQL Editor:');
        const sql = fs.readFileSync(path.join(__dirname, '../add-pending-status.sql'), 'utf8');
        console.log('\n' + sql + '\n');
    }
}
updateConstraint();
