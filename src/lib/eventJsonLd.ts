import type { TermEvent } from './content';
import { todayKey } from './events';

const SITE_URL = 'https://www.qweb.dev/';
const ORGANIZER_NAME = "Queen's Web Development Club";

export type EventJsonLd = {
  '@type': 'Event';
  name: string;
  description: string;
  startDate: string;
  eventStatus: 'https://schema.org/EventScheduled';
  eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode';
  location: {
    '@type': 'Place';
    name: string;
    address: {
      '@type': 'PostalAddress';
      addressLocality: 'Kingston';
      addressRegion: 'ON';
    };
  };
  organizer: {
    '@type': 'Organization';
    name: string;
    url: string;
  };
};

export type EventJsonLdGraph = {
  '@context': 'https://schema.org';
  '@graph': EventJsonLd[];
};

/**
 * Upcoming rows that have a location. Google requires `location` for event
 * results, so a row with no place is left out rather than published incomplete.
 * `event_time` is free text, so `startDate` stays a date.
 */
export function eventsToJsonLd(events: TermEvent[], today = todayKey()): EventJsonLd[] {
  return events.flatMap((event) => {
    const location = event.event_location?.trim();
    if (event.event_date < today || !location) return [];

    return [{
      '@type': 'Event',
      name: event.event_name,
      description: event.description,
      startDate: event.event_date,
      eventStatus: 'https://schema.org/EventScheduled',
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      location: {
        '@type': 'Place',
        name: location,
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Kingston',
          addressRegion: 'ON',
        },
      },
      organizer: {
        '@type': 'Organization',
        name: ORGANIZER_NAME,
        url: SITE_URL,
      },
    }];
  });
}

export function eventJsonLdGraph(events: TermEvent[], today = todayKey()): EventJsonLdGraph | null {
  const graph = eventsToJsonLd(events, today);
  return graph.length === 0 ? null : { '@context': 'https://schema.org', '@graph': graph };
}
