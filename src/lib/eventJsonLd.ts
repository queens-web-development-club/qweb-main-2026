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
  location?: {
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

/** Upcoming rows only. `event_time` is free text, so `startDate` stays a date. */
export function eventsToJsonLd(events: TermEvent[], today = todayKey()): EventJsonLd[] {
  return events
    .filter((event) => event.event_date >= today)
    .map((event) => {
      const item: EventJsonLd = {
        '@type': 'Event',
        name: event.event_name,
        description: event.description,
        startDate: event.event_date,
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        organizer: {
          '@type': 'Organization',
          name: ORGANIZER_NAME,
          url: SITE_URL,
        },
      };

      const location = event.event_location?.trim();
      if (location) {
        item.location = {
          '@type': 'Place',
          name: location,
          address: {
            '@type': 'PostalAddress',
            addressLocality: 'Kingston',
            addressRegion: 'ON',
          },
        };
      }

      return item;
    });
}

export function eventJsonLdGraph(events: TermEvent[], today = todayKey()): EventJsonLdGraph | null {
  const graph = eventsToJsonLd(events, today);
  return graph.length === 0 ? null : { '@context': 'https://schema.org', '@graph': graph };
}
