import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ApolloClient, InMemoryCache, ApolloLink } from '@apollo/client';
import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite } from '@capacitor-community/sqlite';
import {
  assemblyConfig,
  cmsConfig,
  councilConfig,
  governorsConfig,
  loksabhaConfig,
  rajyasabhaConfig,
  buildChartAggregatorQuery,
  buildGraphQLFilters,
  parseAggregatorResults,
  getAggregatorSummaryStats,
} from '../config';

interface SqliteSeedDb {
  prepare(statement: string): { all(...params: unknown[]): Record<string, unknown>[] };
}

// Load Node's built-in SQLite (Node 22+) dynamically without Vite bundling it
let realDb: SqliteSeedDb | null = null;
function getRealSeedDb(): SqliteSeedDb {
  if (!realDb) {
    const getBuiltin = (process as unknown as { getBuiltinModule: (id: string) => unknown }).getBuiltinModule;
    const { DatabaseSync } = getBuiltin('node:sqlite') as {
      DatabaseSync: new (path: string, options?: { readOnly?: boolean }) => SqliteSeedDb;
    };
    const path = getBuiltin('node:path') as { resolve: (...parts: string[]) => string };
    const dbPath = path.resolve(process.cwd(), 'public/assets/databases/politiaware_db.db');
    realDb = new DatabaseSync(dbPath, { readOnly: true });
  }
  return realDb;
}

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: vi.fn(() => true),
  },
}));

vi.mock('@capacitor-community/sqlite', () => {
  const mockDbConnection = {
    isDBOpen: vi.fn(async () => ({ result: true })),
    open: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
    execute: vi.fn(async () => ({ changes: { changes: 0 } })),
    query: vi.fn(async (statement: string, values: unknown[] = []) => {
      const db = getRealSeedDb();
      const stmt = db.prepare(statement);
      const rows = stmt.all(...(values || []));
      return { values: rows };
    }),
  };

  class MockSQLiteConnection {
    isDatabase = vi.fn(async () => ({ result: true }));
    copyFromAssets = vi.fn(async () => {});
    isConnection = vi.fn(async () => ({ result: true }));
    retrieveConnection = vi.fn(async () => mockDbConnection);
    createConnection = vi.fn(async () => mockDbConnection);
    closeConnection = vi.fn(async () => {});
  }

  return {
    CapacitorSQLite: {},
    SQLiteConnection: MockSQLiteConnection,
  };
});

import { queryLocalGraphQL } from './sqliteService';
import { SQLiteApolloLink } from './sqliteApolloLink';

describe('sqliteService chart aggregators for Android', () => {
  beforeEach(() => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
    void CapacitorSQLite;
  });

  const configs = [
    { config: assemblyConfig, expectedTotal: 4108, categories: ['Party', 'Gender'] },
    { config: loksabhaConfig, expectedTotal: 544, categories: ['Party', 'Gender'] },
    { config: rajyasabhaConfig, expectedTotal: 244, categories: ['Party', 'Gender'] },
    { config: councilConfig, expectedTotal: 408, categories: ['Party', 'Gender'] },
    { config: cmsConfig, expectedTotal: 31, categories: ['Party', 'Gender', 'Religion'] },
    { config: governorsConfig, expectedTotal: 37, categories: ['Gender', 'Religion'] },
  ];

  it.each(configs)(
    'resolves $config.entityKey aggregator query through Apollo + SQLiteApolloLink and parses chart data',
    async ({ config, expectedTotal, categories }) => {
      const client = new ApolloClient({
        link: ApolloLink.from([
          new SQLiteApolloLink(),
          new ApolloLink(() => {
            throw new Error('Should not fall back to HTTP link for local SQLite aggregator');
          }),
        ]),
        cache: new InMemoryCache(),
      });

      const queryDoc = buildChartAggregatorQuery(config);
      const aggName = config.graphql.aggregatorQueryName!;

      const res = await client.query({
        query: queryDoc,
        variables: {},
      });

      const agg = res.data?.[aggName];
      expect(agg).toBeDefined();
      expect(agg.Total).toBe(expectedTotal);
      expect(agg.results).toBeDefined();

      for (const cat of categories) {
        const parsed = parseAggregatorResults(agg.results, cat);
        expect(parsed.currentTotal).toBe(expectedTotal);
        expect(Object.keys(parsed.categoryData).length).toBeGreaterThan(0);

        const sumCounts = Object.values(parsed.categoryData).reduce((a, b) => a + b, 0);
        expect(sumCounts).toBe(expectedTotal);

        const sumPct = Object.values(parsed.categoryPercentages).reduce((a, b) => a + b, 0);
        expect(sumPct).toBeGreaterThan(99);
        expect(sumPct).toBeLessThanOrEqual(100.5);
      }
    }
  );

  it('merges case-variant gender values in Rajya Sabha and computes accurate femaleCount', async () => {
    const res = await queryLocalGraphQL('GetRajyasabhaAggregator', {});
    const agg = res?.data?.rajyasabhampaggregator;
    expect(agg.Total).toBe(244);

    const parsedGender = parseAggregatorResults(agg.results, 'Gender');
    expect(parsedGender.categoryData['Female']).toBe(38);
    expect(parsedGender.categoryData['Male']).toBe(206);
    expect(parsedGender.categoryPercentages['Female']).toBeCloseTo(15.57, 1);

    const stats = getAggregatorSummaryStats(agg.results);
    expect(stats.femaleCount).toBe(38);
    expect(stats.partyCount).toBeGreaterThan(0);
  });

  it('includes Independent / Others for null or empty party_abbreviation in Assembly', async () => {
    const res = await queryLocalGraphQL('GetAssemblyAggregator', {});
    const agg = res?.data?.mlaaggregator;
    const parsedParty = parseAggregatorResults(agg.results, 'Party');

    expect(parsedParty.currentTotal).toBe(4108);
    expect(parsedParty.categoryData['Independent / Others']).toBe(74);
  });

  it('supports search on Governors without crashing on missing party columns', async () => {
    const chartRes = await queryLocalGraphQL('GetGovernorsAggregator', { search: 'Andhra' });
    expect(chartRes?.data?.governoraggregator?.Total).toBeGreaterThanOrEqual(1);

    const tableRes = await queryLocalGraphQL('GetAllGovernors', {
      limit: 10,
      offset: 0,
      search: 'Andhra',
    });
    expect(tableRes?.data?.allGovernors?.total).toBeGreaterThanOrEqual(1);
    expect(tableRes?.data?.allGovernors?.items[0]?.rulingstate?.Statename).toBe('Andhra Pradesh');
  });

  it('applies Strawberry GraphQL filters to both chart aggregators and table queries', async () => {
    const filters = buildGraphQLFilters([
      { id: '1', field: 'gender', operator: 'exact', value: 'Female' },
    ]);

    const chartRes = await queryLocalGraphQL('GetLoksabhaAggregator', { filters });
    const agg = chartRes?.data?.loksabhampaggregator;
    expect(agg.Total).toBe(75);
    const parsedGender = parseAggregatorResults(agg.results, 'Gender');
    expect(parsedGender.categoryData).toEqual({ Female: 75 });

    const tableRes = await queryLocalGraphQL('GetAllLoksabha', {
      limit: 10,
      offset: 0,
      filters,
    });
    expect(tableRes?.data?.allLokSabhaMPs?.total).toBe(75);
    expect(tableRes?.data?.allLokSabhaMPs?.items?.length).toBe(10);
  });
});

