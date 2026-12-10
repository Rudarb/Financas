import { monthLong, shiftMonth } from '../format.js';
import { IconChevron } from './Icons.jsx';

export default function MonthPicker({ value, onChange }) {
  return (
    <div className="month-picker">
      <button className="icon-btn" onClick={() => onChange(shiftMonth(value, -1))} aria-label="Mês anterior">
        <IconChevron dir="left" />
      </button>
      <span>{monthLong(value)}</span>
      <button className="icon-btn" onClick={() => onChange(shiftMonth(value, 1))} aria-label="Próximo mês">
        <IconChevron dir="right" />
      </button>
    </div>
  );
}
