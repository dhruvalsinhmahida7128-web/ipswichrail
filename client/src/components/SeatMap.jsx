// Interactive seat map: 4 seats per row (A B | aisle | C D), up to 6 selectable.
export const MAX_SEATS = 6;

export default function SeatMap({ capacity, taken = [], selected, onChange, mine = [] }) {
  const takenSet = new Set(taken.filter((n) => !mine.includes(n)));
  const rows = Math.ceil(capacity / 4);

  const toggle = (n) => {
    if (takenSet.has(n)) return;
    if (selected.includes(n)) onChange(selected.filter((s) => s !== n));
    else if (selected.length < MAX_SEATS) onChange([...selected, n].sort((a, b) => a - b));
  };

  const seat = (n) => {
    if (n > capacity) return <span key={n} className="seat placeholder" />;
    const isTaken = takenSet.has(n);
    const isSel = selected.includes(n);
    return (
      <button
        key={n}
        type="button"
        className={`seat ${isTaken ? 'taken' : ''} ${isSel ? 'selected' : ''}`}
        disabled={isTaken}
        aria-pressed={isSel}
        aria-label={`Seat ${n}${isTaken ? ', unavailable' : isSel ? ', selected' : ', available'}`}
        onClick={() => toggle(n)}
      >
        {n}
      </button>
    );
  };

  return (
    <div className="seatmap-wrap">
      <div className="seatmap" role="group" aria-label="Seat map">
        <div className="coach-front">Front of coach</div>
        {Array.from({ length: rows }, (_, r) => {
          const b = r * 4;
          return (
            <div className="seat-row" key={r}>
              {seat(b + 1)}{seat(b + 2)}
              <span className="aisle" aria-hidden="true">{r + 1}</span>
              {seat(b + 3)}{seat(b + 4)}
            </div>
          );
        })}
      </div>
      <ul className="seat-legend">
        <li><span className="seat demo" /> Available</li>
        <li><span className="seat demo selected" /> Selected</li>
        <li><span className="seat demo taken" /> Taken</li>
      </ul>
    </div>
  );
}
