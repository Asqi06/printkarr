import { DurableObject } from 'cloudflare:workers';

export interface PrintJob {
  id: string;
  orderId: string;
  status: 'queued' | 'printing' | 'completed' | 'failed';
  priority: number;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  error?: string;
}

export class PrintQueue extends DurableObject {
  private queue: PrintJob[] = [];
  private processing = false;

  constructor(ctx: DurableObjectState, env: any) {
    super(ctx, env);
    // Load queue from storage on startup
    this.ctx.blockConcurrencyWhile(async () => {
      const stored = await this.ctx.storage.get<PrintJob[]>('queue');
      if (stored) this.queue = stored;
    });
  }

  async addJob(job: Omit<PrintJob, 'createdAt'>): Promise<void> {
    const newJob: PrintJob = {
      ...job,
      createdAt: new Date().toISOString(),
    };
    this.queue.push(newJob);
    this.queue.sort((a, b) => b.priority - a.priority || new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    await this.persistQueue();
    this.processQueue();
  }

  async getQueue(): Promise<PrintJob[]> {
    return this.queue;
  }

  async getJob(id: string): Promise<PrintJob | undefined> {
    return this.queue.find(j => j.id === id);
  }

  async updateJob(id: string, updates: Partial<PrintJob>): Promise<void> {
    const index = this.queue.findIndex(j => j.id === id);
    if (index >= 0) {
      this.queue[index] = { ...this.queue[index], ...updates };
      await this.persistQueue();
    }
  }

  async removeJob(id: string): Promise<void> {
    this.queue = this.queue.filter(j => j.id !== id);
    await this.persistQueue();
  }

  private async persistQueue(): Promise<void> {
    await this.ctx.storage.put('queue', this.queue);
  }

  private async processQueue(): Promise<void> {
    if (this.processing) return;
    this.processing = true;

    while (this.queue.length > 0) {
      const job = this.queue[0];
      if (job.status !== 'queued') {
        this.queue.shift();
        await this.persistQueue();
        continue;
      }

      job.status = 'printing';
      job.startedAt = new Date().toISOString();
      await this.persistQueue();

      try {
        // In a real implementation, this would call the print agent
        // For now, simulate processing
        await new Promise(resolve => setTimeout(resolve, 5000));

        job.status = 'completed';
        job.completedAt = new Date().toISOString();
      } catch (error) {
        job.status = 'failed';
        job.error = error instanceof Error ? error.message : 'Unknown error';
      }

      this.queue.shift();
      await this.persistQueue();
    }

    this.processing = false;
  }
}