/** A reminder for a calendar app, which alerts even with this app closed. */
export type CalendarReminder = {
  id: string;
  title: string;
  details: string;
  start: Date;
  /** How long the calendar event lasts; the alert is at its start. */
  durationMinutes?: number;
};

/** "20261214T125900Z": UTC, as calendars expect. */
function utcStamp(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
}

/** Opens Google Calendar with the event filled in, ready to save. */
export function googleCalendarUrl({
  title,
  details,
  start,
  durationMinutes = 10,
}: CalendarReminder) {
  const end = new Date(start.getTime() + durationMinutes * 60_000);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    details,
    dates: `${utcStamp(start)}/${utcStamp(end)}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Escapes text for an iCalendar field. */
function icsText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

/** An .ics file (any calendar: iPhone, Outlook, Samsung…) with an alert at the start. */
export function icsFile(
  { id, title, details, start, durationMinutes = 10 }: CalendarReminder,
  now = new Date(),
) {
  const end = new Date(start.getTime() + durationMinutes * 60_000);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Calculadora Eletrica//PT-BR',
    'BEGIN:VEVENT',
    `UID:${id}@calculadora-eletrica`,
    `DTSTAMP:${utcStamp(now)}`,
    `DTSTART:${utcStamp(start)}`,
    `DTEND:${utcStamp(end)}`,
    `SUMMARY:${icsText(title)}`,
    `DESCRIPTION:${icsText(details)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsText(title)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
