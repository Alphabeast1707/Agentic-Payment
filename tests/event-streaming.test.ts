import { describe, it, expect } from 'vitest';
import { runProcurement } from '@/lib/engine';
import type { RunRequest, ProcurementEvent } from '@/lib/domain';

describe('Real-time Event Streaming Validation (Task 2.3)', () => {
  it('should generate procurement events in the expected sequence', async () => {
    const request: RunRequest = {
      mode: 'demo',
      budgetUsd: 0.05,
    };

    const result = await runProcurement(request, 'http://localhost:3000');

    // Verify events array exists and has content
    expect(result.events).toBeDefined();
    expect(result.events.length).toBeGreaterThan(0);

    // Verify event structure - each event should have required fields
    result.events.forEach((event) => {
      expect(event).toHaveProperty('id');
      expect(event).toHaveProperty('atMs');
      expect(event).toHaveProperty('kind');
      expect(event).toHaveProperty('title');
      expect(event).toHaveProperty('detail');
      expect(event).toHaveProperty('tone');
    });
  });

  it('should include provider evaluation events', async () => {
    const request: RunRequest = {
      mode: 'demo',
      budgetUsd: 0.05,
    };

    const result = await runProcurement(request, 'http://localhost:3000');

    // Check for quote evaluation events
    const quoteEvents = result.events.filter((event) => event.kind === 'quote');
    expect(quoteEvents.length).toBeGreaterThan(0);

    // Verify quote events have provider details
    quoteEvents.forEach((event) => {
      expect(event.providerId).toBeDefined();
      expect(event.detail).toBeDefined();
      expect(event.title).toContain('quote scored');
    });

    // Check for policy approval events
    const policyEvents = result.events.filter((event) => event.kind === 'policy');
    expect(policyEvents.length).toBeGreaterThan(0);

    policyEvents.forEach((event) => {
      expect(event.providerId).toBeDefined();
      expect(event.amountUsd).toBeDefined();
      expect(event.title).toContain('policy');
    });
  });

  it('should include payment settlement events', async () => {
    const request: RunRequest = {
      mode: 'demo',
      budgetUsd: 0.05,
    };

    const result = await runProcurement(request, 'http://localhost:3000');

    // Check for payment events
    const paymentEvents = result.events.filter((event) => event.kind === 'payment');
    expect(paymentEvents.length).toBeGreaterThan(0);

    // Verify payment events have transaction details
    paymentEvents.forEach((event) => {
      expect(event.providerId).toBeDefined();
      expect(event.amountUsd).toBeGreaterThan(0);
      expect(event.txHash).toBeDefined();
      expect(event.title).toContain('payment settled');
    });

    // Verify payments match payment receipts
    expect(paymentEvents.length).toBe(result.payments.length);
  });

  it('should include evidence and belief update events', async () => {
    const request: RunRequest = {
      mode: 'demo',
      budgetUsd: 0.05,
    };

    const result = await runProcurement(request, 'http://localhost:3000');

    // Check for evidence events
    const evidenceEvents = result.events.filter((event) => event.kind === 'evidence');
    expect(evidenceEvents.length).toBeGreaterThan(0);

    evidenceEvents.forEach((event) => {
      expect(event.providerId).toBeDefined();
      expect(event.risk).toBeDefined();
      expect(event.detail).toBeDefined();
      expect(['SAFE', 'UNSAFE']).toContain(
        event.title.includes('SAFE') ? 'SAFE' : event.title.includes('UNSAFE') ? 'UNSAFE' : ''
      );
    });

    // Check for belief update events
    const beliefEvents = result.events.filter((event) => event.kind === 'belief');
    expect(beliefEvents.length).toBeGreaterThan(0);

    beliefEvents.forEach((event) => {
      expect(event.risk).toBeDefined();
      expect(event.title).toContain('Posterior updated');
    });
  });

  it('should include decision execution event', async () => {
    const request: RunRequest = {
      mode: 'demo',
      budgetUsd: 0.05,
    };

    const result = await runProcurement(request, 'http://localhost:3000');

    // Check for decision event
    const decisionEvents = result.events.filter((event) => event.kind === 'decision');
    expect(decisionEvents.length).toBe(1);

    const decisionEvent = decisionEvents[0];
    expect(decisionEvent.title).toContain('Final decision');
    expect(['APPROVE', 'BLOCK']).toContain(
      decisionEvent.title.includes('APPROVE') ? 'APPROVE' : 'BLOCK'
    );
    expect(decisionEvent.risk).toBeDefined();
  });

  it('should include utility feedback events', async () => {
    const request: RunRequest = {
      mode: 'demo',
      budgetUsd: 0.05,
    };

    const result = await runProcurement(request, 'http://localhost:3000');

    // Check for feedback events
    const feedbackEvents = result.events.filter((event) => event.kind === 'feedback');
    expect(feedbackEvents.length).toBeGreaterThan(0);

    feedbackEvents.forEach((event) => {
      expect(event.providerId).toBeDefined();
      expect(event.txHash).toBeDefined();
      expect(event.title).toContain('utility feedback');
    });

    // Verify feedback events match utility receipts
    expect(feedbackEvents.length).toBe(result.utilityReceipts.length);
  });

  it('should have events in chronological order', async () => {
    const request: RunRequest = {
      mode: 'demo',
      budgetUsd: 0.05,
    };

    const result = await runProcurement(request, 'http://localhost:3000');

    // Verify events are ordered by timestamp
    for (let i = 1; i < result.events.length; i++) {
      expect(result.events[i].atMs).toBeGreaterThanOrEqual(result.events[i - 1].atMs);
    }
  });

  it('should have proper event tone indicators', async () => {
    const request: RunRequest = {
      mode: 'demo',
      budgetUsd: 0.05,
    };

    const result = await runProcurement(request, 'http://localhost:3000');

    const validTones = ['info', 'success', 'warning', 'danger'];

    result.events.forEach((event) => {
      expect(validTones).toContain(event.tone);
    });
  });

  it('should include discovery event at the start', async () => {
    const request: RunRequest = {
      mode: 'demo',
      budgetUsd: 0.05,
    };

    const result = await runProcurement(request, 'http://localhost:3000');

    // First event should be discovery
    const firstEvent = result.events[0];
    expect(firstEvent.kind).toBe('discovery');
    expect(firstEvent.title).toContain('discovery complete');
  });

  it('should include completion event at the end', async () => {
    const request: RunRequest = {
      mode: 'demo',
      budgetUsd: 0.05,
    };

    const result = await runProcurement(request, 'http://localhost:3000');

    // Last event should be completion
    const lastEvent = result.events[result.events.length - 1];
    expect(lastEvent.kind).toBe('complete');
    expect(lastEvent.title).toContain('complete');
    expect(lastEvent.amountUsd).toBeDefined();
  });

  it('should have all event types expected in requirements 14.2', async () => {
    const request: RunRequest = {
      mode: 'demo',
      budgetUsd: 0.05,
    };

    const result = await runProcurement(request, 'http://localhost:3000');

    // Requirements 14.2 specifies these event types should appear
    const eventKinds = new Set(result.events.map((e) => e.kind));

    expect(eventKinds.has('discovery')).toBe(true);
    expect(eventKinds.has('quote')).toBe(true);
    expect(eventKinds.has('policy')).toBe(true);
    expect(eventKinds.has('payment')).toBe(true);
    expect(eventKinds.has('evidence')).toBe(true);
    expect(eventKinds.has('belief')).toBe(true);
    expect(eventKinds.has('decision')).toBe(true);
    expect(eventKinds.has('feedback')).toBe(true);
    expect(eventKinds.has('complete')).toBe(true);
  });
});
