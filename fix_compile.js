import fs from 'fs';
const file = 'src/controllers/wlSystemSync.ts';
let code = fs.readFileSync(file, 'utf8');
code = code.replace('let scoreboardRows = [];', 'let scoreboardRows: any[] = [];');
code = code.replace('const sessions = rawSessions || [];', 'const sessions: any[] = rawSessions || [];');
fs.writeFileSync(file, code);
