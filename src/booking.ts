export type RequestDetails = {
  id: string;
  day: string;
  time: string;
  notes: string;
};

export const times = ['09:00', '11:00', '14:00', '16:30'];

const salonClock = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function localTime(now = new Date()) {
  const fields = Object.fromEntries(salonClock.formatToParts(now).map(part => [part.type, part.value]));
  return `${fields.year}-${fields.month}-${fields.day} ${fields.hour}:${fields.minute}`;
}

export function isFutureSlot(day: string, time: string, now = localTime()) {
  const date = new Date(day + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day
    && times.includes(time) && day + ' ' + time > now;
}

export function displayDay(day: string) {
  return day.split('-').reverse().join('/');
}

export function requestMessage(name: string, { day, time, notes }: RequestDetails) {
  const message = `Olá! Gostaria de solicitar ${name} para ${displayDay(day)} às ${time}. Há disponibilidade?`;
  return notes.trim() ? message + '\nObservações: ' + notes.trim() : message;
}
