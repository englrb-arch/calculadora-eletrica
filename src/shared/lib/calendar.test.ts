import { googleCalendarUrl, icsFile } from './calendar';

const reminder = {
  id: 'charge-1',
  title: 'Carga concluída',
  details: 'Recarga de 23% a 100%, vá desligar o carregador',
  start: new Date('2026-12-14T12:59:00Z'),
};

describe('calendar reminders', () => {
  it('builds a Google Calendar link with the time in UTC', () => {
    const url = new URL(googleCalendarUrl(reminder));
    expect(url.hostname).toBe('calendar.google.com');
    expect(url.searchParams.get('text')).toBe('Carga concluída');
    expect(url.searchParams.get('dates')).toBe('20261214T125900Z/20261214T130900Z');
  });

  it('builds an .ics file that alerts at the start', () => {
    const ics = icsFile(reminder, new Date('2026-12-13T23:57:00Z'));
    expect(ics).toContain('DTSTART:20261214T125900Z');
    expect(ics).toContain('TRIGGER:PT0M');
    // Commas are escaped in iCalendar text.
    expect(ics).toContain('DESCRIPTION:Recarga de 23% a 100%\\, vá desligar o carregador');
    expect(ics.split('\r\n')[0]).toBe('BEGIN:VCALENDAR');
  });
});
