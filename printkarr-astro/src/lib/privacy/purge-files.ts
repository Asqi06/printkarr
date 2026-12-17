import type { DbEnv } from '../db';

export const PURGE_TRIGGER_STATUSES = new Set([
  'PRINTED',
  'READY_FOR_PICKUP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
]);

export interface PurgeResult {
  orderId: string;
  deletedKeys: string[];
  alreadyDeleted: boolean;
}

/**
 * REAL automatic file deletion from Cloudflare R2 + D1 drafts table after printing.
 * Zero assumptions: deletes primary stored_filename AND any multi-file cart draft files,
 * wipes draft rows, and marks orders.stored_filename = 'DELETED_AFTER_PRINT'.
 */
export async function purgeOrderFilesAfterPrint(
  env: DbEnv & { UPLOADS?: R2Bucket },
  orderId: string
): Promise<PurgeResult> {
  const deletedKeys: string[] = [];
  if (!env?.DB || !orderId) {
    return { orderId, deletedKeys, alreadyDeleted: false };
  }

  const order = await env.DB.prepare(
    'SELECT id, stored_filename, notes FROM orders WHERE id = ? LIMIT 1'
  )
    .bind(orderId)
    .first<{ id: string; stored_filename?: string | null; notes?: string | null }>();

  if (!order) {
    return { orderId, deletedKeys, alreadyDeleted: false };
  }

  if (order.stored_filename === 'DELETED_AFTER_PRINT') {
    return { orderId, deletedKeys, alreadyDeleted: true };
  }

  const r2Keys = new Set<string>();
  const draftIds = new Set<string>();

  if (
    order.stored_filename &&
    order.stored_filename !== 'ready-print-pack' &&
    order.stored_filename !== 'DELETED_AFTER_PRINT'
  ) {
    r2Keys.add(order.stored_filename);
    // In cart checkout, stored_filename may be a draftId — look up its R2 key too
    draftIds.add(order.stored_filename);
  }

  // Extract any multi-file cart draftIds from notes JSON
  if (order.notes) {
    try {
      const parsed = JSON.parse(order.notes) as { files?: Array<{ draftId?: string }> };
      if (Array.isArray(parsed?.files)) {
        for (const f of parsed.files) {
          if (f?.draftId) draftIds.add(String(f.draftId));
        }
      }
    } catch {}
  }

  // Look up real R2 object keys from drafts table & delete those draft records
  for (const did of draftIds) {
    try {
      const draft = await env.DB.prepare(
        'SELECT id, stored_filename FROM drafts WHERE id = ? LIMIT 1'
      )
        .bind(did)
        .first<{ id: string; stored_filename?: string | null }>();
      if (draft?.stored_filename) {
        r2Keys.add(draft.stored_filename);
      }
      if (draft?.id) {
        await env.DB.prepare('DELETE FROM drafts WHERE id = ?').bind(draft.id).run();
      }
    } catch {}
  }

  // Physically delete every customer file object from private Cloudflare R2 bucket
  if (env.UPLOADS) {
    for (const key of r2Keys) {
      if (!key || key === 'ready-print-pack' || key === 'DELETED_AFTER_PRINT') continue;
      try {
        await env.UPLOADS.delete(key);
        deletedKeys.push(key);
      } catch {
        // Continue deleting remaining keys even if one key was already removed
      }
    }
  }

  // Record deletion permanently in D1 so customer/admin sees proof file is gone
  await env.DB.prepare(
    "UPDATE orders SET stored_filename = 'DELETED_AFTER_PRINT', updated_at = ? WHERE id = ?"
  )
    .bind(new Date().toISOString(), orderId)
    .run();

  return { orderId, deletedKeys, alreadyDeleted: false };
}
