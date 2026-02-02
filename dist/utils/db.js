"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSupabaseClient = getSupabaseClient;
exports.testConnection = testConnection;
const supabase_js_1 = require("@supabase/supabase-js");
const config_1 = require("../config");
let supabaseClient = null;
function getSupabaseClient() {
    if (!supabaseClient) {
        if (!config_1.SUPABASE_URL || !config_1.SUPABASE_KEY) {
            throw new Error('SUPABASE_URL and SUPABASE_KEY must be set in environment');
        }
        supabaseClient = (0, supabase_js_1.createClient)(config_1.SUPABASE_URL, config_1.SUPABASE_KEY);
    }
    return supabaseClient;
}
async function testConnection() {
    try {
        const client = getSupabaseClient();
        const { error } = await client.from('website_users').select('count').limit(1);
        if (error && error.code !== 'PGRST116') { // PGRST116 = relation does not exist
            throw error;
        }
        return true;
    }
    catch (err) {
        console.error('Supabase connection error:', err);
        return false;
    }
}
