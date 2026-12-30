const MS_PER_DAY = 86_400_000;

export class DateRange {
  readonly start: string;
  readonly end: string;

  constructor(start: string, end: string) {
    this.start = DateRange.dateForInput(start);
    this.end = DateRange.dateForInput(end);
  }


  static dateForInput(value: string): string {
    const match = /^(\d{4}-\d{2}-\d{2})(?:$|T)/.exec(value);
    if (!match) return "";
    const date = match[1];
    const time = Date.parse(date + "T00:00:00Z");
    if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== date) return "";
    return date;
  }

  static toUtcDate(value: string): Date {
    const date = DateRange.dateForInput(value);
    return new Date(date ? date + "T00:00:00Z" : NaN);
  }

  validate(): boolean {
    return Boolean(this.start && this.end && this.start <= this.end);
  }

  contains(other: DateRange): boolean {
    return this.validate() && other.validate() && this.start <= other.start && other.end <= this.end;
  }

  durationDays(): number {
    if (!this.validate()) return 0;
    return (DateRange.toUtcDate(this.end).getTime() - DateRange.toUtcDate(this.start).getTime()) / MS_PER_DAY + 1;
  }

  formatForInput(): { startDate: string; endDate: string } {
    return { startDate: this.start, endDate: this.end };
  }
}
