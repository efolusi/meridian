'use client';
import React from 'react';
import { IconButton } from '../forms/IconButton.jsx';
import { injectEfCss, labelsFor } from '../runtime/runtime.jsx';
import { NativeSelect, NativeSelectOption } from '../forms/NativeSelect.jsx';
import { useDirection } from '../display/Direction.jsx';
import { chevronLeftGlyph, chevronRightGlyph } from '../runtime/glyphs.jsx';

const CSS = `
.ef-cal{width:max-content;min-width:280px;user-select:none;color:var(--text-primary)}
.ef-cal__months{display:flex;gap:var(--space-5);flex-wrap:wrap}
.ef-cal__month-wrap{width:280px}
.ef-cal__head{display:flex;min-height:34px;align-items:center;gap:var(--space-2);margin-bottom:var(--space-2)}
.ef-cal__caption{flex:1;text-align:center;font-size:var(--text-sm);font-weight:var(--weight-semibold)}
.ef-cal__dropdowns{display:flex;flex:1;justify-content:center;gap:var(--space-1)}.ef-cal__dropdowns .ef-native-select{width:auto}.ef-cal__dropdowns select{height:30px}
.ef-cal__grid{display:grid;grid-template-columns:repeat(7,36px);gap:var(--space-0-5)}
.ef-cal__row{display:contents}
.ef-cal__dow{text-align:center;font-size:var(--text-xs);font-weight:var(--weight-semibold);color:var(--text-muted);padding:var(--space-1) 0}
.ef-cal__day{position:relative;display:grid;width:36px;height:34px;place-items:center;border:1px solid transparent;border-radius:var(--radius-sm);background:none;color:var(--text-primary);font:inherit;font-size:var(--text-sm);cursor:pointer;transition:background-color var(--dur-fast) var(--ease-enter),filter var(--dur-fast) var(--ease-enter)}
@media (hover:hover){.ef-cal__day:hover:not(:disabled){background:var(--surface-sunken)}}
.ef-cal__day:focus-visible{outline:none;box-shadow:var(--focus-ring)}
.ef-cal__day:disabled{cursor:not-allowed;opacity:.35}
.ef-cal__day[data-outside="true"]{color:var(--text-muted)}
.ef-cal__day[data-today="true"]{border-color:var(--border-strong)}
.ef-cal__day[data-selected="true"]{background:var(--accent);border-color:var(--accent-edge);color:var(--accent-contrast);font-weight:var(--weight-semibold)}
.ef-cal__day[data-range-middle="true"]{border-radius:0;background:var(--accent-subtle);color:var(--text-primary)}
.ef-cal__day[data-range-start="true"]{border-start-end-radius:0;border-end-end-radius:0}
.ef-cal__day[data-range-end="true"]{border-start-start-radius:0;border-end-start-radius:0}
/* Touch: fixed-size targets grow to --tap-min; small glyph buttons keep their look and get a centred --tap-min hit area instead. */
@media (pointer:coarse){.ef-cal{min-width:0}.ef-cal__month-wrap{width:auto}.ef-cal__grid{grid-template-columns:repeat(7,var(--tap-min))}.ef-cal__day{width:var(--tap-min);height:var(--tap-min)}}
.ef-cal__day:not([data-selected="true"]):active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){background:var(--state-pressed)}
.ef-cal__day[data-selected="true"]:active:not(:is(:disabled,[aria-disabled="true"],[data-disabled])){filter:brightness(var(--ef-press-brightness))}
`;
const sameDay = (a, b) => !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const startDay = date => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const addDays = (date, amount) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
const addMonths = (date, amount) => new Date(date.getFullYear(), date.getMonth() + amount, 1);
const dayKey = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const normalizeLocale = locale => typeof locale === 'string' ? locale : locale?.code;
const matcherHit = (matcher, date) => {
  if (!matcher) return false;
  if (Array.isArray(matcher)) return matcher.some(item => matcherHit(item, date));
  if (typeof matcher === 'function') return !!matcher(date);
  if (matcher instanceof Date) return sameDay(matcher, date);
  if (matcher.before && date < startDay(matcher.before)) return true;
  if (matcher.after && date > startDay(matcher.after)) return true;
  if (matcher.from && matcher.to && date >= startDay(matcher.from) && date <= startDay(matcher.to)) return true;
  if (matcher.dayOfWeek?.includes(date.getDay())) return true;
  return false;
};

export const CalendarDayButton = React.forwardRef(function CalendarDayButton({ day, modifiers = {}, locale, className, children, ...props }, ref) {
  const date = day?.date || day;
  return <button {...props} ref={ref} type="button" data-day={date?.toLocaleDateString(normalizeLocale(locale))} data-selected={modifiers.selected || undefined} data-today={modifiers.today || undefined} data-outside={modifiers.outside || undefined} data-range-start={modifiers.range_start || undefined} data-range-middle={modifiers.range_middle || undefined} data-range-end={modifiers.range_end || undefined} className={`ef-cal__day${className ? ` ${className}` : ''}`}>{children ?? date?.getDate()}</button>;
});

const LABELS = {
  en: { previous: 'Previous month', next: 'Next month', month: 'Month', year: 'Year' },
  id: { previous: 'Bulan sebelumnya', next: 'Bulan berikutnya', month: 'Bulan', year: 'Tahun' },
};
export function Calendar({
  lang = 'en',
  labels,
  mode = 'single', selected, onSelect, month: controlledMonth, defaultMonth, onMonthChange,
  disabled, required = false, showOutsideDays = true, fixedWeeks = true, numberOfMonths = 1,
  captionLayout = 'label', startMonth, endMonth, locale, dir, className, classNames = {},
  formatters = {}, components = {}, buttonVariant, style, ...rest
}) {
  injectEfCss('ef-css-cal', CSS);
  const contextDirection = useDirection();
  const direction = dir || contextDirection;
  const text = labelsFor(LABELS, lang, labels);
  const localeCode = normalizeLocale(locale);
  const selectedMonth = mode === 'range' ? selected?.from : mode === 'multiple' ? selected?.[0] : selected;
  const initial = controlledMonth || defaultMonth || selectedMonth || new Date();
  const [innerMonth, setInnerMonth] = React.useState(() => new Date(initial.getFullYear(), initial.getMonth(), 1));
  const visibleMonth = controlledMonth || innerMonth;
  const DayButton = components.DayButton || CalendarDayButton;
  const monthsRef = React.useRef(null);
  // Set by keyboard navigation only, so the calendar never pulls focus to
  // itself on mount or when a month button changes the view.
  const keyboardMove = React.useRef(false);
  const selectedStart = mode === 'range' ? selected?.from : mode === 'multiple' ? selected?.[0] : selected;
  const [focusDate, setFocusDate] = React.useState(() => startDay(selectedStart || new Date()));
  const setMonth = next => {
    const bounded = startMonth && next < new Date(startMonth.getFullYear(), startMonth.getMonth(), 1) ? new Date(startMonth.getFullYear(), startMonth.getMonth(), 1)
      : endMonth && next > new Date(endMonth.getFullYear(), endMonth.getMonth(), 1) ? new Date(endMonth.getFullYear(), endMonth.getMonth(), 1) : next;
    if (!controlledMonth) setInnerMonth(bounded);
    onMonthChange?.(bounded);
  };
  const pick = date => {
    if (matcherHit(disabled, date)) return;
    setFocusDate(date);
    if (mode === 'range') {
      const from = selected?.from;
      const to = selected?.to;
      if (!from || to) onSelect?.({ from: date, to: undefined }, date, {}, null);
      else if (date < from) onSelect?.({ from: date, to: from }, date, {}, null);
      else onSelect?.({ from, to: date }, date, {}, null);
    } else if (mode === 'multiple') {
      const values = selected || [];
      const exists = values.some(item => sameDay(item, date));
      onSelect?.(exists ? (required && values.length === 1 ? values : values.filter(item => !sameDay(item, date))) : [...values, date], date, {}, null);
    } else onSelect?.(sameDay(selected, date) && !required ? undefined : date, date, {}, null);
  };
  const isSelected = date => mode === 'range' ? sameDay(date, selected?.from) || sameDay(date, selected?.to) : mode === 'multiple' ? (selected || []).some(item => sameDay(item, date)) : sameDay(date, selected);
  const monthViews = Array.from({ length: numberOfMonths }, (_, index) => addMonths(visibleMonth, index));
  const monthIndex = date => date.getFullYear() * 12 + date.getMonth();
  const firstShown = monthIndex(visibleMonth);
  const lastShown = firstShown + numberOfMonths - 1;
  const isShown = date => monthIndex(date) >= firstShown && monthIndex(date) <= lastShown;
  const usable = date => isShown(date) && !matcherHit(disabled, date);
  // The one day that carries tabIndex=0. It has to be a real, enabled day in
  // a shown month, or the grid drops out of the tab order altogether.
  const tabDate = (() => {
    if (usable(focusDate)) return focusDate;
    const picked = mode === 'range' ? [selected?.from, selected?.to] : mode === 'multiple' ? (selected || []) : [selected];
    const candidate = picked.filter(Boolean).map(startDay).find(usable) || [startDay(new Date())].find(usable);
    if (candidate) return candidate;
    for (let day = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1); isShown(day); day = addDays(day, 1)) if (!matcherHit(disabled, day)) return day;
    return focusDate;
  })();
  const inBounds = date => (!startMonth || monthIndex(date) >= monthIndex(startMonth)) && (!endMonth || monthIndex(date) <= monthIndex(endMonth));
  // Move to `target`, stepping on by `skip` days past disabled ones, and page
  // the view only when the day falls outside every shown month.
  const focusOn = (target, skip) => {
    let next = target;
    for (let tries = 0; matcherHit(disabled, next) && tries < 62; tries += 1) next = addDays(next, skip);
    if (matcherHit(disabled, next) || !inBounds(next)) return;
    keyboardMove.current = true;
    setFocusDate(next);
    if (monthIndex(next) < firstShown) setMonth(new Date(next.getFullYear(), next.getMonth(), 1));
    else if (monthIndex(next) > lastShown) setMonth(new Date(next.getFullYear(), next.getMonth() - numberOfMonths + 1, 1));
  };
  React.useEffect(() => {
    if (!keyboardMove.current) return;
    keyboardMove.current = false;
    const key = dayKey(focusDate);
    const target = monthsRef.current?.querySelector(`[data-key="${key}"]:not([data-outside="true"])`) || monthsRef.current?.querySelector(`[data-key="${key}"]`);
    target?.focus();
  }, [focusDate, visibleMonth]);
  const keydown = event => {
    const from = tabDate;
    const horizontal = direction === 'rtl' ? { ArrowLeft: 1, ArrowRight: -1 } : { ArrowLeft: -1, ArrowRight: 1 };
    if (horizontal[event.key]) { event.preventDefault(); focusOn(addDays(from, horizontal[event.key]), horizontal[event.key]); }
    else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') { const amount = event.key === 'ArrowUp' ? -7 : 7; event.preventDefault(); focusOn(addDays(from, amount), amount); }
    else if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); focusOn(addDays(from, (event.key === 'Home' ? 0 : 6) - from.getDay()), event.key === 'Home' ? 1 : -1); }
    else if (event.key === 'PageUp' || event.key === 'PageDown') { event.preventDefault(); const next = addMonths(from, event.key === 'PageUp' ? -1 : 1); focusOn(new Date(next.getFullYear(), next.getMonth(), Math.min(from.getDate(), new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate())), 1); }
  };
  const monthLabel = date => formatters.formatCaption?.(date) || new Intl.DateTimeFormat(localeCode, { month: 'long', year: 'numeric' }).format(date);
  const weekday = date => formatters.formatWeekdayName?.(date) || new Intl.DateTimeFormat(localeCode, { weekday: 'short' }).format(date);
  const years = Array.from({ length: (endMonth?.getFullYear() || visibleMonth.getFullYear() + 10) - (startMonth?.getFullYear() || visibleMonth.getFullYear() - 100) + 1 }, (_, i) => (startMonth?.getFullYear() || visibleMonth.getFullYear() - 100) + i);
  return (
    <div {...rest} dir={direction} data-slot="calendar" className={`ef-cal${className ? ` ${className}` : ''}`} style={style}>
      <div ref={monthsRef} className={`ef-cal__months${classNames.months ? ` ${classNames.months}` : ''}`}>
        {monthViews.map((view, viewIndex) => {
          const first = new Date(view.getFullYear(), view.getMonth(), 1);
          const nextDisabled = !!endMonth && view.getTime() >= new Date(endMonth.getFullYear(), endMonth.getMonth(), 1).getTime();
          const start = addDays(first, -first.getDay());
          const count = fixedWeeks ? 42 : Math.ceil((first.getDay() + new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate()) / 7) * 7;
          const cells = Array.from({ length: count }, (_, index) => addDays(start, index));
          return <div className="ef-cal__month-wrap" key={dayKey(view)}>
            <div className="ef-cal__head">
              {viewIndex === 0 ? <IconButton icon={direction === 'rtl' ? chevronRightGlyph : chevronLeftGlyph} label={text.previous} size="sm" disabled={!!startMonth && view <= new Date(startMonth.getFullYear(), startMonth.getMonth(), 1)} onClick={() => setMonth(addMonths(visibleMonth, -1))} /> : null}
              {captionLayout === 'dropdown' || captionLayout === 'dropdown-months' || captionLayout === 'dropdown-years' ? <div className="ef-cal__dropdowns">
                {captionLayout !== 'dropdown-years' ? <NativeSelect aria-label={text.month} value={String(view.getMonth())} onChange={event => setMonth(new Date(view.getFullYear(), Number(event.target.value), 1))}>{Array.from({ length: 12 }, (_, index) => <NativeSelectOption key={index} value={String(index)}>{new Intl.DateTimeFormat(localeCode, { month: 'short' }).format(new Date(2024, index, 1))}</NativeSelectOption>)}</NativeSelect> : null}
                {captionLayout !== 'dropdown-months' ? <NativeSelect aria-label={text.year} value={String(view.getFullYear())} onChange={event => setMonth(new Date(Number(event.target.value), view.getMonth(), 1))}>{years.map(year => <NativeSelectOption key={year} value={String(year)}>{year}</NativeSelectOption>)}</NativeSelect> : null}
              </div> : <div className="ef-cal__caption" aria-live="polite">{monthLabel(view)}</div>}
              {viewIndex === monthViews.length - 1 ? (
                <IconButton
                  icon={direction === 'rtl' ? chevronLeftGlyph : chevronRightGlyph}
                  label={text.next}
                  size="sm"
                  disabled={nextDisabled}
                  onClick={() => setMonth(addMonths(visibleMonth, 1))}
                />
              ) : null}
            </div>
            <div role="grid" onKeyDown={keydown} aria-label={monthLabel(view)} className="ef-cal__grid">
              <div role="row" className="ef-cal__row">{Array.from({ length: 7 }, (_, index) => { const date = addDays(new Date(2024, 0, 7), index); return <span key={index} role="columnheader" className="ef-cal__dow">{weekday(date)}</span>; })}</div>
              {Array.from({ length: count / 7 }, (_, row) => <div role="row" className="ef-cal__row" key={row}>{cells.slice(row * 7, row * 7 + 7).map(date => {
                const outside = date.getMonth() !== view.getMonth();
                if (outside && !showOutsideDays) return <span key={dayKey(date)} />;
                const rangeStart = mode === 'range' && sameDay(date, selected?.from);
                const rangeEnd = mode === 'range' && sameDay(date, selected?.to);
                const rangeMiddle = mode === 'range' && selected?.from && selected?.to && date > startDay(selected.from) && date < startDay(selected.to);
                const modifiers = { selected: isSelected(date), today: sameDay(date, new Date()), outside, disabled: matcherHit(disabled, date), range_start: rangeStart, range_end: rangeEnd, range_middle: rangeMiddle };
                return <DayButton key={dayKey(date)} day={{ date }} modifiers={modifiers} locale={locale} role="gridcell" data-key={dayKey(date)} tabIndex={!outside && sameDay(date, tabDate) ? 0 : -1} aria-label={date.toLocaleDateString(localeCode, { dateStyle: 'long' })} aria-selected={modifiers.selected || undefined} disabled={modifiers.disabled} onClick={() => pick(date)}>{date.getDate()}</DayButton>;
              })}</div>)}
            </div>
          </div>;
        })}
      </div>
    </div>
  );
}
