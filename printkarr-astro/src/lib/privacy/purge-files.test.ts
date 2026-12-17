import { describe, expect, it, vi } from 'vitest';
import { purgeOrderFilesAfterPrint } from './purge-files';

describe('Real R2 automatic file deletion after printing', () => {
  it('deletes primary R2 object, multi-file cart draft R2 objects, clears drafts table, and marks order deleted', async () => {
    const deletedR2: string[] = [];
    const deletedDrafts: string[] = [];
    let updatedOrder = false;

    const mockEnv: any = {
      UPLOADS: {
        delete: vi.fn(async (key: string) => {
          deletedR2.push(key);
        }),
      },
      DB: {
        prepare: (sql: string) => ({
          bind: (...args: any[]) => ({
            first: async () => {
              if (sql.includes('FROM orders')) {
                return {
                  id: 'PK-TEST1',
                  stored_filename: 'orders/primary-file.pdf',
                  notes: JSON.stringify({ files: [{ draftId: 'draft_1' }, { draftId: 'draft_2' }] }),
                };
              }
              if (sql.includes('FROM drafts')) {
                if (args[0] === 'draft_1') return { id: 'draft_1', stored_filename: 'drafts/a.pdf' };
                if (args[0] === 'draft_2') return { id: 'draft_2', stored_filename: 'drafts/b.pdf' };
                return null;
              }
              return null;
            },
            run: async () => {
              if (sql.startsWith('DELETE FROM drafts')) deletedDrafts.push(args[0]);
              if (sql.includes("stored_filename = 'DELETED_AFTER_PRINT'")) updatedOrder = true;
              return { meta: { changes: 1 } };
            },
          }),
        }),
      },
    };

    const res = await purgeOrderFilesAfterPrint(mockEnv, 'PK-TEST1');
    expect(res.alreadyDeleted).toBe(false);
    expect(deletedR2).toContain('orders/primary-file.pdf');
    expect(deletedR2).toContain('drafts/a.pdf');
    expect(deletedR2).toContain('drafts/b.pdf');
    expect(deletedDrafts).toEqual(['draft_1', 'draft_2']);
    expect(updatedOrder).toBe(true);
  });
});
