import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection, SQLiteDBConnection } from '@capacitor-community/sqlite';

export const DB_NAME = 'politiaware_db';
export const R2_BASE_URL = 'https://politiaware-app-sqlite.samadhikar.com';
export const R2_MANIFEST_URL = `${R2_BASE_URL}/manifest.json`;
export const LOCAL_DB_VERSION_KEY = 'politiaware_local_db_version';
export const SEED_DB_VERSION = '20261121114157';

let sqlite: SQLiteConnection | null = null;
let dbInstance: SQLiteDBConnection | null = null;
let isInitializing = false;
let isSyncing = false;

/**
 * Returns the active SQLiteConnection instance
 */
export function getSQLitePlugin(): SQLiteConnection {
  if (!sqlite) {
    sqlite = new SQLiteConnection(CapacitorSQLite);
  }
  return sqlite;
}

/**
 * Initializes the SQLite database on Android:
 * 1. On first installation: Copies the bundled seed database from assets (public/assets/databases/politiaware_db.db).
 * 2. Opens the connection with Write-Ahead Logging (WAL) mode for instant, non-blocking reads.
 */
export async function getDatabaseConnection(): Promise<SQLiteDBConnection | null> {
  if (!Capacitor.isNativePlatform()) {
    return null; // Fallback to network/HTTP GraphQL when in web browser
  }

  if (dbInstance && (await dbInstance.isDBOpen()).result) {
    return dbInstance;
  }

  if (isInitializing) {
    while (isInitializing) {
      await new Promise((r) => setTimeout(r, 50));
    }
    return dbInstance;
  }

  try {
    isInitializing = true;
    const plugin = getSQLitePlugin();

    // 1. Check if database exists; if not (first install), copy from assets
    const isDB = (await plugin.isDatabase(DB_NAME)).result;
    if (!isDB) {
      console.log('[SQLite] First-time install detected. Copying seed database from assets...');
      try {
        await plugin.copyFromAssets(false);
        localStorage.setItem(LOCAL_DB_VERSION_KEY, SEED_DB_VERSION);
        console.log('[SQLite] Seed database copied successfully (v' + SEED_DB_VERSION + ')');
      } catch (assetErr) {
        console.warn('[SQLite] copyFromAssets warning (may create fresh db):', assetErr);
      }
    }

    // 2. Open connection
    const isConn = (await plugin.isConnection(DB_NAME, false)).result;
    if (isConn) {
      dbInstance = await plugin.retrieveConnection(DB_NAME, false);
    } else {
      dbInstance = await plugin.createConnection(
        DB_NAME,
        false,
        'no-encryption',
        1,
        false
      );
    }

    await dbInstance.open();

    // Enable WAL mode for high performance concurrent reads and writes
    await dbInstance.execute('PRAGMA journal_mode = WAL;');

    return dbInstance;
  } catch (err) {
    console.error('[SQLite] Failed to initialize SQLite connection:', err);
    return null;
  } finally {
    isInitializing = false;
  }
}

/**
 * Manifest definition from Cloudflare R2
 */
export interface R2Manifest {
  schema_version: number;
  db_version: number;
  updated_at: string;
  download_url: string;
  zip_url?: string;
  raw_db_url?: string;
  size_bytes: number;
  checksum_sha256: string;
  tables_synced?: string[];
}

/**
 * Background Task:
 * Checks Cloudflare R2 manifest.json for newer database snapshots.
 * If a newer version is found, downloads and replaces the local database without blocking the UI.
 */
export async function syncLatestDatabaseFromR2(manifestUrl: string = R2_MANIFEST_URL): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) {
    return false;
  }

  if (isSyncing) {
    console.log('[R2 Sync] Sync already in progress, skipping duplicate call.');
    return false;
  }

  isSyncing = true;
  try {
    const plugin = getSQLitePlugin();
    const localVer = Number(localStorage.getItem(LOCAL_DB_VERSION_KEY) || '0');

    console.log(`[R2 Sync] Checking ${manifestUrl} (Current local DB: v${localVer})...`);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const manifestRes = await fetch(manifestUrl, {
      signal: controller.signal,
      headers: { 'Cache-Control': 'no-cache' },
    });
    clearTimeout(timeoutId);

    if (!manifestRes.ok) {
      console.warn(`[R2 Sync] Manifest check returned HTTP ${manifestRes.status}`);
      return false;
    }

    const manifest: R2Manifest = await manifestRes.json();
    const remoteVer = Number(manifest.db_version);

    if (!remoteVer || remoteVer <= localVer) {
      console.log(`[R2 Sync] Local database is up to date (v${localVer}).`);
      return false;
    }

    console.log(
      `[R2 Sync] Newer database snapshot found on Cloudflare R2: v${remoteVer} (size: ${Math.round(
        manifest.size_bytes / 1024
      )} KB). Downloading update...`
    );

    // Candidates to download: Gzip, Zip, or raw DB
    const downloadCandidates = [
      manifest.download_url,
      manifest.zip_url,
      manifest.raw_db_url,
      `${R2_BASE_URL}/snapshots/politiaware_latest.db.gz`,
      `${R2_BASE_URL}/snapshots/politiaware_latest.zip`,
    ].filter(Boolean) as string[];

    let downloadSuccess = false;

    // Close current connection before replacing database file
    if (dbInstance && (await dbInstance.isDBOpen()).result) {
      try {
        await dbInstance.close();
      } catch (_) {}
    }
    try {
      await plugin.closeConnection(DB_NAME, false);
    } catch (_) {}

    for (const url of downloadCandidates) {
      try {
        console.log(`[R2 Sync] Attempting download from: ${url}`);
        await plugin.getFromHTTPRequest(url, true);
        downloadSuccess = true;
        console.log(`[R2 Sync] Download and database swap succeeded using ${url}`);
        break;
      } catch (dlErr) {
        console.warn(`[R2 Sync] Failed download attempt from ${url}:`, dlErr);
      }
    }

    if (!downloadSuccess) {
      throw new Error('All download snapshot candidates failed.');
    }

    // Reopen connection with WAL mode
    dbInstance = await plugin.createConnection(DB_NAME, false, 'no-encryption', 1, false);
    await dbInstance.open();
    await dbInstance.execute('PRAGMA journal_mode = WAL;');

    // Update stored local version
    localStorage.setItem(LOCAL_DB_VERSION_KEY, String(remoteVer));
    localStorage.setItem('politiaware_last_db_sync', manifest.updated_at);

    console.log(`[R2 Sync] Successfully upgraded SQLite database to v${remoteVer}!`);

    // Notify UI to silently refresh
    window.dispatchEvent(
      new CustomEvent('politiaware:db_updated', {
        detail: { version: remoteVer, updatedAt: manifest.updated_at },
      })
    );

    return true;
  } catch (err) {
    console.warn('[R2 Sync] Background R2 sync failed or deferred:', err);
    // Ensure database connection is restored if closed
    try {
      await getDatabaseConnection();
    } catch (_) {}
    return false;
  } finally {
    isSyncing = false;
  }
}

/**
 * Direct SQLite local resolver for Apollo GraphQL queries.
 * Resolves all civic tables and chart aggregators instantly from local SQLite.
 */
export async function queryLocalGraphQL(
  operationName: string,
  variables: any = {}
): Promise<any | null> {
  const db = await getDatabaseConnection();
  if (!db) return null;

  const { limit = 10, offset = 0, search = '', filters = {} } = variables || {};

  // 1. Lok Sabha Members
  if (operationName === 'GetAllLoksabha' || operationName.includes('Loksabha')) {
    if (operationName.includes('Aggregator')) {
      return executeChartAggregator(
        db,
        'loksabha',
        'loksabhampaggregator',
        ['party_abbreviation', 'gender', 'religion'],
        search,
        filters
      );
    }
    return executeTableQuery(db, 'loksabha', 'allLokSabhaMPs', (row) => ({
      id: row.id,
      name: row.name,
      gender: row.gender,
      dob: row.dob,
      religion: row.religion,
      caste: row.caste,
      caste_category: row.caste_category,
      fathers_Name: row.fathers_name,
      Spouse_Name: row.spouse_name,
      Highest_Education: row.highest_education,
      HighestEducation: row.highest_education,
      University: row.university,
      Email_address: row.email,
      Mobile: row.mobile,
      isPresent: Boolean(row.is_present),
      party: {
        id: row.party_id,
        partyname: row.party_name,
        abbreviation: row.party_abbreviation,
        partyColor: row.party_color || '#FFFFFF',
      },
      constituency: {
        id: row.constituency_id,
        loksabhaConstituencyName: row.constituency_name,
        state: {
          Statename: row.state_name,
        },
      },
    }), limit, offset, search, filters);
  }

  // 2. State Legislative Assembly (MLAs)
  if (operationName === 'GetAllAssembly' || operationName.includes('Assembly')) {
    if (operationName.includes('Aggregator')) {
      return executeChartAggregator(
        db,
        'assembly',
        'mlaaggregator',
        ['party_abbreviation', 'gender', 'religion'],
        search,
        filters
      );
    }
    return executeTableQuery(db, 'assembly', 'allMLAs', (row) => ({
      id: row.id,
      name: row.name,
      gender: row.gender,
      dob: row.dob,
      religion: row.religion,
      caste: row.caste,
      caste_category: row.caste_category,
      Highest_Education: row.highest_education,
      HighestEducation: row.highest_education,
      University: row.university,
      Email_address: row.email,
      Mobile: row.mobile,
      isPresent: Boolean(row.is_present),
      party: {
        id: row.party_id,
        partyname: row.party_name,
        abbreviation: row.party_abbreviation,
        partyColor: row.party_color || '#FFFFFF',
      },
      constituency: {
        id: row.constituency_id,
        assemblyConstituencyName: row.constituency_name,
        state: {
          Statename: row.state_name,
        },
      },
    }), limit, offset, search, filters);
  }

  // 3. Chief Ministers
  if (operationName === 'GetAllCms' || operationName.includes('Cms') || operationName.includes('Cm')) {
    if (operationName.includes('Aggregator')) {
      return executeChartAggregator(
        db,
        'cm',
        'cmaggregator',
        ['party_abbreviation', 'gender', 'religion'],
        search,
        filters
      );
    }
    return executeTableQuery(db, 'cm', 'allCms', (row) => ({
      id: row.id,
      name: row.name,
      gender: row.gender,
      dob: row.dob,
      religion: row.religion,
      Highest_Education: row.highest_education,
      HighestEducation: row.highest_education,
      ispresent: Boolean(row.is_present),
      party: {
        id: row.party_id,
        partyname: row.party_name,
        abbreviation: row.party_abbreviation,
        partyColor: row.party_color || '#FFFFFF',
      },
      rulingstate: {
        id: row.rulingstate_id,
        Statename: row.rulingstate_name,
        Status: row.rulingstate_status || 'State',
      },
      rulingperiods: {
        startdate: row.startdate,
        enddate: row.enddate,
      },
    }), limit, offset, search, filters);
  }

  // 4. Governors
  if (operationName === 'GetAllGovernors' || operationName.includes('Governor')) {
    if (operationName.includes('Aggregator')) {
      return executeChartAggregator(
        db,
        'governor',
        'governoraggregator',
        ['gender', 'religion'],
        search,
        filters
      );
    }
    return executeTableQuery(db, 'governor', 'allGovernors', (row) => ({
      id: row.id,
      name: row.name,
      gender: row.gender,
      dob: row.dob,
      religion: row.religion,
      Highest_Education: row.highest_education,
      HighestEducation: row.highest_education,
      ispresent: Boolean(row.is_present),
      rulingstate: {
        id: row.rulingstate_id,
        Statename: row.rulingstate_name,
        Status: row.rulingstate_status || 'State',
      },
      rulingperiods: {
        startdate: row.startdate,
        enddate: row.enddate,
      },
    }), limit, offset, search, filters);
  }

  // 5. Rajya Sabha
  if (operationName === 'GetAllRajyasabha' || operationName.includes('Rajyasabha')) {
    if (operationName.includes('Aggregator')) {
      return executeChartAggregator(
        db,
        'rajyasabha',
        'rajyasabhampaggregator',
        ['party_abbreviation', 'gender', 'religion'],
        search,
        filters
      );
    }
    return executeTableQuery(db, 'rajyasabha', 'allRajyasabhaMPs', (row) => ({
      id: row.id,
      name: row.name,
      gender: row.gender,
      dob: row.dob,
      religion: row.religion,
      Highest_Education: row.highest_education,
      HighestEducation: row.highest_education,
      isPresent: Boolean(row.is_present),
      party: {
        id: row.party_id,
        partyname: row.party_name,
        abbreviation: row.party_abbreviation,
        partyColor: row.party_color || '#FFFFFF',
      },
      state: {
        id: row.state_id,
        Statename: row.state_name,
      },
    }), limit, offset, search, filters);
  }

  // 6. Legislative Council (MLCs)
  if (operationName === 'GetAllCouncil' || operationName.includes('Council')) {
    if (operationName.includes('Aggregator')) {
      return executeChartAggregator(
        db,
        'council',
        'mlcaggregator',
        ['party_abbreviation', 'gender', 'religion'],
        search,
        filters
      );
    }
    return executeTableQuery(db, 'council', 'allMLCs', (row) => ({
      id: row.id,
      name: row.name,
      gender: row.gender,
      dob: row.dob,
      religion: row.religion,
      Highest_Education: row.highest_education,
      HighestEducation: row.highest_education,
      isPresent: Boolean(row.is_present),
      party: {
        id: row.party_id,
        partyname: row.party_name,
        abbreviation: row.party_abbreviation,
        partyColor: row.party_color || '#FFFFFF',
      },
      state: {
        id: row.state_id,
        Statename: row.state_name,
      },
    }), limit, offset, search, filters);
  }

  return null; // Not intercepted locally, fallback to HTTP network link
}

interface TableColumnMetadata {
  searchColumns: string[];
  stateColumn: string;
  hasParty: boolean;
  hasConstituency: boolean;
  hasUniversity: boolean;
  hasRulingStateStatus: boolean;
}

const TABLE_METADATA: Record<string, TableColumnMetadata> = {
  loksabha: {
    searchColumns: ['name', 'party_name', 'party_abbreviation', 'constituency_name', 'state_name'],
    stateColumn: 'state_name',
    hasParty: true,
    hasConstituency: true,
    hasUniversity: true,
    hasRulingStateStatus: false,
  },
  assembly: {
    searchColumns: ['name', 'party_name', 'party_abbreviation', 'constituency_name', 'state_name'],
    stateColumn: 'state_name',
    hasParty: true,
    hasConstituency: true,
    hasUniversity: true,
    hasRulingStateStatus: false,
  },
  cm: {
    searchColumns: ['name', 'party_name', 'party_abbreviation', 'rulingstate_name'],
    stateColumn: 'rulingstate_name',
    hasParty: true,
    hasConstituency: false,
    hasUniversity: false,
    hasRulingStateStatus: true,
  },
  governor: {
    searchColumns: ['name', 'rulingstate_name'],
    stateColumn: 'rulingstate_name',
    hasParty: false,
    hasConstituency: false,
    hasUniversity: false,
    hasRulingStateStatus: true,
  },
  rajyasabha: {
    searchColumns: ['name', 'party_name', 'party_abbreviation', 'state_name'],
    stateColumn: 'state_name',
    hasParty: true,
    hasConstituency: false,
    hasUniversity: false,
    hasRulingStateStatus: false,
  },
  council: {
    searchColumns: ['name', 'party_name', 'party_abbreviation', 'state_name'],
    stateColumn: 'state_name',
    hasParty: true,
    hasConstituency: false,
    hasUniversity: false,
    hasRulingStateStatus: false,
  },
};

const FILTER_OPERATOR_KEYS = new Set([
  'exact',
  'iexact',
  'contains',
  'icontains',
  'startswith',
  'istartswith',
  'endswith',
  'iendswith',
  'in',
  'gt',
  'gte',
  'lt',
  'lte',
  'year',
  'isnull',
]);

function resolveFilterColumn(tableName: string, path: string): string | null {
  const meta = TABLE_METADATA[tableName];
  if (!meta) return null;

  const lower = path.toLowerCase();
  if (lower === 'name') return 'name';
  if (lower === 'gender') return 'gender';
  if (lower === 'religion') return 'religion';
  if (lower === 'dob') return 'dob';
  if (lower === 'highesteducation' || lower === 'highest_education') return 'highest_education';
  if (lower === 'university') return meta.hasUniversity ? 'university' : null;
  if (lower === 'ispresent' || lower === 'is_present') return 'is_present';
  if (lower === 'party.abbreviation' || lower === 'party_abbreviation') {
    return meta.hasParty ? 'party_abbreviation' : null;
  }
  if (lower === 'party.partyname' || lower === 'party_name') {
    return meta.hasParty ? 'party_name' : null;
  }
  if (
    lower === 'constituency.state.statename' ||
    lower === 'state.statename' ||
    lower === 'rulingstate.statename' ||
    lower === 'state_name'
  ) {
    return meta.stateColumn;
  }
  if (
    lower === 'constituency.assemblyconstituencyname' ||
    lower === 'constituency.loksabhaconstituencyname' ||
    lower === 'constituencyname'
  ) {
    return meta.hasConstituency ? 'constituency_name' : null;
  }
  if (lower === 'rulingstate.status') {
    return meta.hasRulingStateStatus ? 'rulingstate_status' : null;
  }
  return null;
}

type SQLiteParam = string | number | null;

function appendOperatorCondition(
  column: string,
  op: string,
  val: unknown,
  whereConditions: string[],
  params: SQLiteParam[]
): void {
  if (val === undefined) return;

  switch (op) {
    case 'exact':
      if (typeof val === 'boolean') {
        whereConditions.push(`"${column}" = ?`);
        params.push(val ? 1 : 0);
      } else {
        whereConditions.push(`"${column}" = ?`);
        params.push(typeof val === 'number' ? val : String(val));
      }
      break;
    case 'iexact':
      whereConditions.push(`LOWER(COALESCE("${column}", '')) = LOWER(?)`);
      params.push(String(val));
      break;
    case 'contains':
    case 'icontains':
      whereConditions.push(`LOWER(COALESCE("${column}", '')) LIKE LOWER(?)`);
      params.push(`%${String(val)}%`);
      break;
    case 'startswith':
    case 'istartswith':
      whereConditions.push(`LOWER(COALESCE("${column}", '')) LIKE LOWER(?)`);
      params.push(`${String(val)}%`);
      break;
    case 'endswith':
    case 'iendswith':
      whereConditions.push(`LOWER(COALESCE("${column}", '')) LIKE LOWER(?)`);
      params.push(`%${String(val)}`);
      break;
    case 'in':
      if (Array.isArray(val) && val.length > 0) {
        const placeholders = val.map(() => 'LOWER(?)').join(', ');
        whereConditions.push(`LOWER(COALESCE("${column}", '')) IN (${placeholders})`);
        val.forEach((v) => params.push(String(v)));
      }
      break;
    case 'gt':
      whereConditions.push(`"${column}" > ?`);
      params.push(typeof val === 'number' ? val : String(val));
      break;
    case 'gte':
      whereConditions.push(`"${column}" >= ?`);
      params.push(typeof val === 'number' ? val : String(val));
      break;
    case 'lt':
      whereConditions.push(`"${column}" < ?`);
      params.push(typeof val === 'number' ? val : String(val));
      break;
    case 'lte':
      whereConditions.push(`"${column}" <= ?`);
      params.push(typeof val === 'number' ? val : String(val));
      break;
    case 'year':
      whereConditions.push(`SUBSTR(COALESCE("${column}", ''), 1, 4) = ?`);
      params.push(String(val));
      break;
    case 'isnull':
      if (val) {
        whereConditions.push(`("${column}" IS NULL OR TRIM("${column}") = '')`);
      } else {
        whereConditions.push(`("${column}" IS NOT NULL AND TRIM("${column}") != '')`);
      }
      break;
    default:
      break;
  }
}

function collectFilterConditions(
  tableName: string,
  node: unknown,
  prefix: string,
  whereConditions: string[],
  params: SQLiteParam[]
): void {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return;

  for (const [key, val] of Object.entries(node)) {
    if (val === undefined || val === null) continue;

    if (FILTER_OPERATOR_KEYS.has(key)) {
      const col = resolveFilterColumn(tableName, prefix);
      if (col) {
        appendOperatorCondition(col, key, val, whereConditions, params);
      }
    } else if (typeof val === 'object' && !Array.isArray(val)) {
      const nextPrefix = prefix ? `${prefix}.${key}` : key;
      collectFilterConditions(tableName, val, nextPrefix, whereConditions, params);
    } else {
      // Flat filter fallback (e.g. filters.gender = 'Female')
      const fullPath = prefix ? `${prefix}.${key}` : key;
      const col = resolveFilterColumn(tableName, fullPath);
      if (col) {
        appendOperatorCondition(col, 'iexact', val, whereConditions, params);
      }
    }
  }
}

/**
 * Builds a table-aware SQLite WHERE clause from search and Strawberry GraphQL filter inputs.
 */
function buildWhereClause(
  tableName: string,
  search: string,
  filters: unknown
): { whereSql: string; params: SQLiteParam[] } {
  const whereConditions: string[] = ['1=1'];
  const params: SQLiteParam[] = [];
  const meta = TABLE_METADATA[tableName];

  if (search && search.trim() && meta) {
    const s = `%${search.trim()}%`;
    const searchExpr = meta.searchColumns.map((col) => `COALESCE("${col}", '') LIKE ?`).join(' OR ');
    whereConditions.push(`(${searchExpr})`);
    meta.searchColumns.forEach(() => params.push(s));
  }

  if (filters && typeof filters === 'object') {
    collectFilterConditions(tableName, filters, '', whereConditions, params);
  }

  return {
    whereSql: whereConditions.join(' AND '),
    params,
  };
}

/**
 * Builds and executes a SQL query against SQLite and transforms to GraphQL pagination response.
 */
async function executeTableQuery(
  db: SQLiteDBConnection,
  tableName: string,
  rootKey: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  mapper: (row: any) => any,
  limit: number,
  offset: number,
  search: string,
  filters: unknown
): Promise<Record<string, unknown>> {
  const { whereSql, params } = buildWhereClause(tableName, search, filters);

  // Total count
  const countRes = await db.query(`SELECT COUNT(*) as total FROM "${tableName}" WHERE ${whereSql};`, params);
  const total = Number(countRes.values?.[0]?.total ?? 0);

  // Paginated query
  const queryParams = [...params, limit, offset];
  const dataRes = await db.query(
    `SELECT * FROM "${tableName}" WHERE ${whereSql} ORDER BY id ASC LIMIT ? OFFSET ?;`,
    queryParams
  );

  const formattedRows = (dataRes.values || []).map(mapper);

  return {
    data: {
      [rootKey]: {
        total,
        limit,
        offset,
        items: formattedRows,
      },
    },
  };
}

/**
 * Normalizes a SQLite field value into a canonical aggregator group key.
 */
function normalizeAggregatorKey(field: string, rawLabel: unknown): string {
  if (rawLabel === null || rawLabel === undefined) return 'null';
  const trimmed = String(rawLabel).trim();
  if (!trimmed) return 'null';

  if (field === 'party_abbreviation') {
    return trimmed.toUpperCase();
  }

  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
}

/**
 * Executes chart aggregation query grouped by key fields and returns { Total, results }
 * matching the GraphQL aggregator schema expected by parseAggregatorResults.
 */
async function executeChartAggregator(
  db: SQLiteDBConnection,
  tableName: string,
  aggregatorKey: string,
  groupFields: string[],
  search: string,
  filters: unknown
): Promise<Record<string, unknown>> {
  const { whereSql, params } = buildWhereClause(tableName, search, filters);

  const countRes = await db.query(`SELECT COUNT(*) as total FROM "${tableName}" WHERE ${whereSql};`, params);
  const total = Number(countRes.values?.[0]?.total ?? 0);

  const results: Record<string, Record<string, [number, number]>> = {};

  for (const field of groupFields) {
    const groupRes = await db.query(
      `SELECT "${field}" as label, COUNT(*) as count FROM "${tableName}" WHERE ${whereSql} GROUP BY "${field}" ORDER BY count DESC;`,
      params
    );

    const categoryKey =
      field === 'party_abbreviation' ? 'party' : field === 'gender' ? 'gender' : field.toLowerCase();

    const mergedCounts = new Map<string, number>();
    for (const r of groupRes.values || []) {
      const count = Number(r.count) || 0;
      if (count <= 0) continue;
      const normalizedKey = normalizeAggregatorKey(field, r.label);
      mergedCounts.set(normalizedKey, (mergedCounts.get(normalizedKey) || 0) + count);
    }

    const sortedEntries = Array.from(mergedCounts.entries()).sort((a, b) => b[1] - a[1]);
    const categoryMap: Record<string, [number, number]> = {};
    for (const [key, count] of sortedEntries) {
      const pct = total > 0 ? Number(((count / total) * 100).toFixed(2)) : 0;
      categoryMap[key] = [count, pct];
    }

    results[categoryKey] = categoryMap;
  }

  return {
    data: {
      [aggregatorKey]: {
        Total: total,
        results,
      },
    },
  };
}
