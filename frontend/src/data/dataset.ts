/*
 * Embedded dataset
 * Real Tally + Form 26AS transactions (aggregated, transaction-level retained)
 * from TDS_Reconciliation_Claude_Import_Data.xlsx, plus a MOCK Saarthi 360
 * master layer derived from the real companies. Contacts / PAN / GSTIN /
 * standardized names are regenerated deterministically in lib/generators.ts.
 */
import raw from './raw.json';

export interface RawData {
  meta: {
    fys: string[];
    totals: { tally: number; as26: number };
    counts: { tallyTxns: number; as26Txns: number; entities: number; rows: number; saarthi: number };
    mismatchTans: string[];
    lowConfTans: string[];
    saarthiOnly: [string, number][];
  };
  /** TAN -> [tally name, 26AS name] */
  ent: Record<string, [string, string]>;
  /** TAN -> [fyIndex, tally amount, 26AS amount][] */
  fy: Record<string, [number, number, number][]>;
  /** TAN -> fyIndex -> [epochDay, amount][] */
  txT: Record<string, Record<string, [number, number][]>>;
  /** TAN -> fyIndex -> amounts[] */
  txA: Record<string, Record<string, number[]>>;
  /** [saarthiId, name, tan, [fyIndex, amount][]][] */
  sar: [string, string, string, [number, number][]][];
}

export const RAW = raw as unknown as RawData;

export type DatasetCounts = RawData['meta']['counts'];
