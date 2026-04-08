import '../config';
import { getSupabaseClient } from '../utils/db';

type AttemptRow = {
  athlete_id: string;
  lift_type: string;
  attempt_number: number;
  weight: number | null;
  result: string | null;
};

type AthleteRow = {
  id: string;
  name: string | null;
  session_id: string | null;
  weight_category: string | null;
  lot_number: number | null;
  start_number: number | null;
  body_weight: number | null;
  body_weight_kg: number | null;
  weigh_in_completed_at: string | null;
  weighed_in: boolean | null;
  weigh_in_status?: string | null;
  is_dq?: boolean | null;
};

type SessionRow = {
  id: string;
  name: string | null;
  status?: string | null;
  created_at?: string | null;
  session_number?: number | null;
};

type ExpectedRow = {
  athlete_id: string;
  athlete_name: string;
  session_number: number | null;
  weight_category: string;
  total: number | null;
  best_snatch: number | null;
  best_clean_jerk: number | null;
  category_rank: number | null;
  is_dq: boolean;
};

type ActualRow = {
  athlete_id?: string;
  athlete_name?: string;
  session_number?: number;
  weight_category?: string;
  total?: number | null;
  best_snatch?: number | null;
  best_clean_jerk?: number | null;
  category_rank?: number | null;
  is_dq?: boolean;
};

const GOOD_RESULTS = new Set(['good', 'good_lift', 'success']);

const toNum = (value: unknown): number | null => {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

const equivalentNumericField = (
  field: string,
  expected: number | null,
  actual: number | null
): boolean => {
  if (field === 'best_snatch' || field === 'best_clean_jerk' || field === 'total' || field === 'category_rank') {
    const normalizedExpected = expected ?? 0;
    const normalizedActual = actual ?? 0;
    return normalizedExpected === normalizedActual;
  }

  return expected === actual;
};

const asClassKey = (sessionNumber: number | null, weightCategory: string | null): string => {
  return `${sessionNumber ?? 'unknown'}::${String(weightCategory || '').trim()}`;
};

const hasCompletedWeighIn = (athlete: AthleteRow): boolean => {
  return Boolean(
    athlete.weigh_in_completed_at ||
    athlete.weighed_in === true ||
    athlete.weigh_in_status === 'completed'
  );
};

const parseArgs = () => {
  const args = process.argv.slice(2);
  const competitionId = args[0];
  if (!competitionId) {
    throw new Error('Usage: ts-node src/scripts/verifyScoreboardParity.ts <competition_id> [session_number]');
  }

  const sessionNumber = args[1] ? Number(args[1]) : null;
  if (args[1] && !Number.isFinite(sessionNumber)) {
    throw new Error('session_number must be numeric when provided');
  }

  return { competitionId, sessionNumber };
};

const fetchActualScoreboardRows = async (competitionId: string): Promise<ActualRow[]> => {
  const baseUrl = process.env.SCOREBOARD_API_URL || 'http://localhost:5000';
  const url = `${baseUrl.replace(/\/+$/, '')}/api/wl-system/scoreboard/${competitionId}`;

  const response = await fetch(url);
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Scoreboard API failed (${response.status}): ${body}`);
  }

  const json = (await response.json()) as { scoreboard?: ActualRow[] };
  if (!Array.isArray(json.scoreboard)) {
    throw new Error('Scoreboard API response missing scoreboard array');
  }

  return json.scoreboard;
};

const computeExpectedRows = async (
  competitionId: string,
  sessionNumberFilter: number | null
): Promise<ExpectedRow[]> => {
  const supabase = getSupabaseClient();

  const { data: sessions, error: sessionsError } = await supabase
    .from('sessions')
    .select('id, name, status, created_at')
    .eq('competition_id', competitionId)
    .order('created_at', { ascending: true });

  if (sessionsError) throw sessionsError;

  const sessionRows = (sessions || []) as SessionRow[];
  const sessionMap = new Map(sessionRows.map((s, index) => [s.id, { ...s, session_number: index + 1 }]));

  const sessionIds = sessionRows
    .filter((s) => (sessionNumberFilter ? s.session_number === sessionNumberFilter : true))
    .map((s) => s.id);

  if (sessionIds.length === 0) return [];

  const athleteSelectWithStatusAndDq =
    'id, name, session_id, weight_category, lot_number, start_number, body_weight, body_weight_kg, weigh_in_completed_at, weighed_in, weigh_in_status, is_dq';
  const athleteSelectWithDq =
    'id, name, session_id, weight_category, lot_number, start_number, body_weight, body_weight_kg, weigh_in_completed_at, weighed_in, is_dq';
  const athleteSelectMinimal =
    'id, name, session_id, weight_category, lot_number, start_number, body_weight, body_weight_kg, weigh_in_completed_at, weighed_in';

  const { data: athletesWithStatus, error: athletesWithStatusError } = await supabase
    .from('athletes')
    .select(athleteSelectWithStatusAndDq)
    .in('session_id', sessionIds);

  let athleteRowsRaw: AthleteRow[] = [];

  if (athletesWithStatusError) {
    const { data: athletesBase, error: athletesBaseError } = await supabase
      .from('athletes')
      .select(athleteSelectWithDq)
      .in('session_id', sessionIds);

    if (athletesBaseError) {
      const { data: athletesMinimal, error: athletesMinimalError } = await supabase
        .from('athletes')
        .select(athleteSelectMinimal)
        .in('session_id', sessionIds);

      if (athletesMinimalError) throw athletesMinimalError;
      athleteRowsRaw = (athletesMinimal || []) as AthleteRow[];
    } else {
      athleteRowsRaw = (athletesBase || []) as AthleteRow[];
    }
  } else {
    athleteRowsRaw = (athletesWithStatus || []) as AthleteRow[];
  }

  const athleteRows = athleteRowsRaw
    .filter((a) => hasCompletedWeighIn(a));

  if (athleteRows.length === 0) return [];

  const athleteIds = athleteRows.map((a) => a.id);

  const { data: attempts, error: attemptsError } = await supabase
    .from('attempts')
    .select('athlete_id, lift_type, attempt_number, weight, result')
    .in('athlete_id', athleteIds)
    .order('attempt_number', { ascending: true });

  if (attemptsError) throw attemptsError;

  const attemptsByAthlete = new Map<string, AttemptRow[]>();
  for (const id of athleteIds) attemptsByAthlete.set(id, []);
  for (const attempt of (attempts || []) as AttemptRow[]) {
    attemptsByAthlete.get(attempt.athlete_id)?.push(attempt);
  }

  const expected: ExpectedRow[] = athleteRows.map((athlete) => {
    const athleteAttempts = attemptsByAthlete.get(athlete.id) || [];
    const snatchBest = Math.max(
      0,
      ...athleteAttempts
        .filter((a) => a.lift_type === 'snatch' && GOOD_RESULTS.has(String(a.result || '').toLowerCase()))
        .map((a) => Number(a.weight || 0))
    );

    const cjBest = Math.max(
      0,
      ...athleteAttempts
        .filter((a) => (a.lift_type === 'clean_and_jerk' || a.lift_type === 'clean_jerk') && GOOD_RESULTS.has(String(a.result || '').toLowerCase()))
        .map((a) => Number(a.weight || 0))
    );

    const total = snatchBest > 0 && cjBest > 0 ? snatchBest + cjBest : null;
    const session = athlete.session_id ? sessionMap.get(athlete.session_id) : null;

    return {
      athlete_id: athlete.id,
      athlete_name: athlete.name || 'Unknown Athlete',
      session_number: session?.session_number ?? null,
      weight_category: athlete.weight_category || '',
      total,
      best_snatch: snatchBest > 0 ? snatchBest : null,
      best_clean_jerk: cjBest > 0 ? cjBest : null,
      category_rank: null,
      is_dq: athlete.is_dq === true,
    };
  });

  const grouped = new Map<string, ExpectedRow[]>();
  for (const row of expected) {
    const key = asClassKey(row.session_number, row.weight_category);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(row);
  }

  for (const [, groupRows] of grouped.entries()) {
    const ranked = groupRows
      .filter((r) => !r.is_dq && Number(r.total || 0) > 0)
      .sort((a, b) => {
        const totalA = Number(a.total || 0);
        const totalB = Number(b.total || 0);
        if (totalA !== totalB) return totalB - totalA;

        const athleteA = athleteRows.find((x) => x.id === a.athlete_id);
        const athleteB = athleteRows.find((x) => x.id === b.athlete_id);

        const bodyA = athleteA?.body_weight ?? athleteA?.body_weight_kg ?? Number.MAX_SAFE_INTEGER;
        const bodyB = athleteB?.body_weight ?? athleteB?.body_weight_kg ?? Number.MAX_SAFE_INTEGER;
        if (bodyA !== bodyB) return bodyA - bodyB;

        const startA = athleteA?.start_number ?? Number.MAX_SAFE_INTEGER;
        const startB = athleteB?.start_number ?? Number.MAX_SAFE_INTEGER;
        if (startA !== startB) return startA - startB;

        const lotA = athleteA?.lot_number ?? Number.MAX_SAFE_INTEGER;
        const lotB = athleteB?.lot_number ?? Number.MAX_SAFE_INTEGER;
        if (lotA !== lotB) return lotA - lotB;

        return a.athlete_name.localeCompare(b.athlete_name);
      });

    ranked.forEach((row, index) => {
      row.category_rank = index + 1;
    });
  }

  return expected;
};

const main = async () => {
  const { competitionId, sessionNumber } = parseArgs();

  const expectedRows = await computeExpectedRows(competitionId, sessionNumber);
  const actualRows = await fetchActualScoreboardRows(competitionId);

  const filteredActual = sessionNumber
    ? actualRows.filter((r) => Number(r.session_number) === sessionNumber)
    : actualRows;

  const actualByAthleteId = new Map<string, ActualRow>();
  filteredActual.forEach((row) => {
    const athleteId = String(row.athlete_id || '');
    if (athleteId) actualByAthleteId.set(athleteId, row);
  });

  const mismatches: Array<Record<string, unknown>> = [];

  for (const expected of expectedRows) {
    const actual = actualByAthleteId.get(expected.athlete_id);

    if (!actual) {
      mismatches.push({
        athlete_id: expected.athlete_id,
        athlete_name: expected.athlete_name,
        issue: 'missing_in_scoreboard',
      });
      continue;
    }

    const checks: Array<[string, number | boolean | null, number | boolean | null]> = [
      ['best_snatch', expected.best_snatch, toNum(actual.best_snatch)],
      ['best_clean_jerk', expected.best_clean_jerk, toNum(actual.best_clean_jerk)],
      ['total', expected.total, toNum(actual.total)],
      ['category_rank', expected.category_rank, toNum(actual.category_rank)],
      ['is_dq', expected.is_dq, actual.is_dq === true],
    ];

    checks.forEach(([field, exp, act]) => {
      const isEqual = typeof exp === 'number' || exp === null
        ? equivalentNumericField(field, exp as number | null, act as number | null)
        : exp === act;

      if (!isEqual) {
        mismatches.push({
          athlete_id: expected.athlete_id,
          athlete_name: expected.athlete_name,
          field,
          expected: exp,
          actual: act,
        });
      }
    });
  }

  const extras = filteredActual.filter((row) => {
    const athleteId = String(row.athlete_id || '');
    return athleteId && !expectedRows.some((x) => x.athlete_id === athleteId);
  });

  console.log('--- Scoreboard Parity Report ---');
  console.log(`competition_id: ${competitionId}`);
  console.log(`session_number: ${sessionNumber ?? 'all'}`);
  console.log(`expected_rows: ${expectedRows.length}`);
  console.log(`actual_rows: ${filteredActual.length}`);
  console.log(`mismatches: ${mismatches.length}`);
  console.log(`extra_rows_in_scoreboard: ${extras.length}`);

  if (mismatches.length > 0) {
    console.log('\nTop mismatches (max 20):');
    console.table(mismatches.slice(0, 20));
  }

  if (extras.length > 0) {
    console.log('\nExtra scoreboard rows (max 20):');
    console.table(
      extras.slice(0, 20).map((row) => ({
        athlete_id: row.athlete_id,
        athlete_name: row.athlete_name,
        session_number: row.session_number,
        weight_category: row.weight_category,
      }))
    );
  }

  if (mismatches.length === 0 && extras.length === 0) {
    console.log('\nParity status: PASS ✅');
  } else {
    console.log('\nParity status: FAIL ❌');
    process.exitCode = 1;
  }
};

main().catch((error) => {
  console.error('verifyScoreboardParity failed:', error);
  process.exit(1);
});
