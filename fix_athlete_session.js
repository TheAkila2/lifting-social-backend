import fs from 'fs';
const file = 'src/controllers/wlSystemSync.ts';
let code = fs.readFileSync(file, 'utf8');

const regex = /export const getLiveScoreboard = async[\s\S]+?\n};\n/;
const newImplementation = `export const getLiveScoreboard = async (req: Request, res: Response) => {
  const supabase = getSupabaseClient();
  
  try {
    const { eventId } = req.params;
    let { session, group, category } = req.query;

    const resolvedEventId = eventId; 

    const { data: comp } = await supabase.from('competitions').select('id').eq('id', resolvedEventId).single();
    if (!comp) {
      return res.status(404).json({ error: 'Competition not found' });
    }

    const { data: rawSessions } = await supabase
      .from('sessions')
      .select('*')
      .eq('competition_id', resolvedEventId)
      .order('created_at', { ascending: true });

    const sessions: any[] = rawSessions || [];
    const sessionMap = new Map();
    sessions.forEach((s, i) => sessionMap.set(s.id, { ...s, index: i + 1 }));

    // Helper: Find session by weight if session_id isn't explicitly set
    const getResolvedSessionId = (reg: any) => {
      if (reg.session_id) return reg.session_id;
      
      const wc = String(reg.weight_category || reg.confirmed_weight_category || '').replace('kg', '').trim();
      for (const s of sessions) {
        if (s.weight_classes && s.weight_classes.includes(wc)) return s.id;
        if (s.weight_category && String(s.weight_category).includes(wc)) return s.id;
      }
      return null;
    };

    let regQuery = supabase
      .from('event_registrations')
      .select('*, users:user_id(name)')
      .eq('competition_id', resolvedEventId)
      .not('status', 'eq', 'withdrawn');

    const { data: rawRegs } = await regQuery;
    const registrations = rawRegs || [];

    // Assign computed session mapping
    registrations.forEach(r => {
      r.computed_session_id = getResolvedSessionId(r);
    });

    const filteredRegs = registrations.filter(r => {
      let match = true;
      if (session && session !== 'all') {
        const sMeta = sessionMap.get(r.computed_session_id);
        if (!sMeta || sMeta.index !== parseInt(session as string, 10)) match = false;
      }
      if (group && group !== 'all' && String(r.group_number || '') !== String(group)) match = false;
      if (category && category !== 'all' && String(r.weight_category || '') !== String(category)) match = false;
      return match;
    });

    let scoreboardRows: any[] = [];

    if (filteredRegs.length > 0) {
      const regIds = filteredRegs.map(r => r.id);
      
      const { data: attemptsData } = await supabase
        .from('attempts')
        .select('*')
        .in('athlete_id', regIds)
        .order('attempt_number', { ascending: true });
        
      const attempts = attemptsData || [];
      
      const athleteAttempts = new Map();
      regIds.forEach(id => athleteAttempts.set(id, { snatched: [], cj: [] }));
      
      attempts.forEach(atm => {
        const entry = athleteAttempts.get(atm.athlete_id);
        if (!entry) return;
        if (atm.lift_type === 'snatch') entry.snatched.push(atm);
        if (atm.lift_type === 'clean_and_jerk' || atm.lift_type === 'clean_jerk') entry.cj.push(atm);
      });

      scoreboardRows = filteredRegs.map(reg => {
         const atts = athleteAttempts.get(reg.id);
         const sn1 = atts.snatched[0] || {};
         const sn2 = atts.snatched[1] || {};
         const sn3 = atts.snatched[2] || {};
         const cj1 = atts.cj[0] || {};
         const cj2 = atts.cj[1] || {};
         const cj3 = atts.cj[2] || {};
         
         const bestSnatch = Math.max(0, ...atts.snatched.filter((a:any) => a.result === 'good_lift').map((a:any) => parseFloat(a.weight) || 0));
         const bestCj = Math.max(0, ...atts.cj.filter((a:any) => a.result === 'good_lift').map((a:any) => parseFloat(a.weight) || 0));
         const total = bestSnatch > 0 && bestCj > 0 ? bestSnatch + bestCj : 0;
         
         const sMeta = sessionMap.get(reg.computed_session_id);

         return {
            registration_id: reg.id,
            athlete_name: reg.athlete_name || reg.users?.name || 'Athlete',
            weight_category: reg.weight_category || reg.confirmed_weight_category,
            lot_number: reg.lot_number,
            session_number: sMeta ? sMeta.index : null,
            group_number: reg.group_number,
            club_name: reg.club_name,
            
            snatch_1_weight: sn1.weight,
            snatch_1_result: sn1.result,
            snatch_2_weight: sn2.weight,
            snatch_2_result: sn2.result,
            snatch_3_weight: sn3.weight,
            snatch_3_result: sn3.result,
            best_snatch: bestSnatch > 0 ? bestSnatch : null,
            
            clean_jerk_1_weight: cj1.weight,
            clean_jerk_1_result: cj1.result,
            clean_jerk_2_weight: cj2.weight,
            clean_jerk_2_result: cj2.result,
            clean_jerk_3_weight: cj3.weight,
            clean_jerk_3_result: cj3.result,
            best_clean_jerk: bestCj > 0 ? bestCj : null,
            
            total: total > 0 ? total : null,
         };
      }).sort((a: any, b: any) => (a.lot_number || 9999) - (b.lot_number || 9999));
    }

    let liveState = null;
    const activeSession = sessions.find(s => s.status === 'in-progress' || s.status === 'in_progress');
    if (activeSession) {
       liveState = {
         current_session: activeSession.index,
         status: activeSession.status,
       };
    }

    const available_sessions = Array.from(new Set([
       ...sessions.map(s => s.index),
       ...(registrations.map(r => sessionMap.get(r.computed_session_id)?.index).filter(Boolean))
    ])).sort((a: any, b: any) => a - b);
    
    const available_groups_by_session: any = {};
    available_sessions.forEach(sIndex => {
       const mappedGroups = new Set<string>();
       registrations.forEach(r => {
          const m = sessionMap.get(r.computed_session_id);
          if (m && m.index === sIndex && r.group_number) mappedGroups.add(String(r.group_number));
       });
       available_groups_by_session[String(sIndex)] = Array.from(mappedGroups).sort();
    });

    res.json({
      event_id: resolvedEventId,
      scoreboard: scoreboardRows,
      live_state: liveState,
      available_sessions,
      available_groups_by_session,
    });
  } catch (error: any) {
    console.error('Error getting live scoreboard:', error);
    res.status(500).json({ error: 'Failed to get scoreboard', details: error.message });
  }
};
`;

code = code.replace(regex, newImplementation);
fs.writeFileSync(file, code);

