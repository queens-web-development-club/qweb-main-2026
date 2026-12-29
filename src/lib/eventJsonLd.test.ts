import { describe, expect, it } from 'vitest';
import type { TermEvent } from './content';
import { eventJsonLdGraph, eventsToJsonLd } from './eventJsonLd';

const event = (overrides: Partial<TermEvent> & Pick<TermEvent, 'id' | 'event_date'>): TermEvent => ({
  event_name: overrides.id,
  description: `${overrides.id} description`,
  event_time: '6:00 to 7:00 pm',
  event_location: 'Kinesiology Building, Room 100',
  ...overrides,
});

const term = [
  event({ id: 'past', event_date: '2026-09-01' }),
  event({ id: 'today', event_date: '2026-09-12' }),
  event({ id: 'later', event_date: '2026-10-17' }),
  event({ id: 'unplaced', event_date: '2026-10-24', event_location: null }),
  event({ id: 'blank', event_date: '2026-10-31', event_location: '   ' }),
];

describe('eventsToJsonLd', () => {
  it('keeps today and later events and drops finished ones', () => {
    expect(eventsToJsonLd(term, '2026-09-12').map((item) => item.name)).toEqual(['today', 'later']);
  });

  it('drops upcoming events that have no location', () => {
    expect(eventsToJsonLd(term, '2026-09-12').map((item) => item.name)).not.toContain('unplaced');
    expect(eventsToJsonLd(term, '2026-09-12').map((item) => item.name)).not.toContain('blank');
  });

  it('uses the date alone as startDate when the time is free text', () => {
    const [mapped] = eventsToJsonLd([term[1]], '2026-09-12');
    expect(mapped.startDate).toBe('2026-09-12');
    expect(mapped.startDate).not.toContain('6:00');
  });

  it('publishes the stored location for every included event', () => {
    const mapped = eventsToJsonLd(term, '2026-09-12');
    expect(mapped).toHaveLength(2);
    expect(mapped.every((item) => item.location.name === 'Kinesiology Building, Room 100')).toBe(true);
  });

  it('returns an empty list when every event is finished', () => {
    expect(eventsToJsonLd(term, '2026-12-01')).toEqual([]);
  });
});

describe('eventJsonLdGraph', () => {
  it('wraps upcoming events in a schema.org graph', () => {
    expect(eventJsonLdGraph(term, '2026-09-12')).toEqual({
      '@context': 'https://schema.org',
      '@graph': eventsToJsonLd(term, '2026-09-12'),
    });
  });

  it('returns null when there is nothing upcoming to publish', () => {
    expect(eventJsonLdGraph(term, '2026-12-01')).toBeNull();
    expect(eventJsonLdGraph([], '2026-09-12')).toBeNull();
  });
});
