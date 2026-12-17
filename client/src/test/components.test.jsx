// Unit tests for the key interactive UI components.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { describe, it, expect } from 'vitest';
import SeatMap from '../components/SeatMap';
import SearchForm from '../components/SearchForm';
import { money, duration, todayIso } from '../format';

// Search dates must be today or later, so tests use tomorrow rather than a fixed date.
const D = todayIso(1);

function SeatHarness({ taken = [] }) {
  const [sel, setSel] = useState([]);
  return (
    <>
      <SeatMap capacity={12} taken={taken} selected={sel} onChange={setSel} />
      <output data-testid="sel">{sel.join(',')}</output>
    </>
  );
}

describe('SeatMap (UI-01 to UI-03)', () => {
  it('UI-01 selects and deselects a seat', async () => {
    render(<SeatHarness />);
    await userEvent.click(screen.getByRole('button', { name: /Seat 5, available/ }));
    expect(screen.getByTestId('sel')).toHaveTextContent('5');
    await userEvent.click(screen.getByRole('button', { name: /Seat 5, selected/ }));
    expect(screen.getByTestId('sel')).toHaveTextContent('');
  });

  it('UI-02 disables seats that are already taken', () => {
    render(<SeatHarness taken={[2]} />);
    expect(screen.getByRole('button', { name: /Seat 2, unavailable/ })).toBeDisabled();
  });

  it('UI-03 caps selection at six seats', async () => {
    render(<SeatHarness />);
    for (const n of [1, 2, 3, 4, 5, 6, 7]) {
      await userEvent.click(screen.getByRole('button', { name: new RegExp(`Seat ${n},`) }));
    }
    expect(screen.getByTestId('sel')).toHaveTextContent('1,2,3,4,5,6');
  });
});

function Where() {
  const l = useLocation();
  return <p data-testid="where">{l.pathname + l.search}</p>;
}

const STATIONS = [{ code: 'IPS', name: 'Ipswich' }, { code: 'LST', name: 'London Liverpool Street' }, { code: 'NRW', name: 'Norwich' }];

describe('SearchForm (UI-04 to UI-05)', () => {
  it('UI-04 navigates to results with the chosen route and date', async () => {
    render(
      <MemoryRouter>
        <Routes><Route path="*" element={<><SearchForm stations={STATIONS} initial={{ date: D }} /><Where /></>} /></Routes>
      </MemoryRouter>,
    );
    await userEvent.selectOptions(screen.getByLabelText('To'), 'NRW');
    await userEvent.click(screen.getByRole('button', { name: 'Find trains' }));
    expect(screen.getByTestId('where')).toHaveTextContent(`/results?from=IPS&to=NRW&date=${D}`);
  });

  it('UI-05 blocks a search where both stations are the same', async () => {
    render(<MemoryRouter><SearchForm stations={STATIONS} initial={{ from: 'IPS', to: 'IPS', date: D }} /></MemoryRouter>);
    await userEvent.click(screen.getByRole('button', { name: 'Find trains' }));
    expect(screen.getByRole('alert')).toHaveTextContent('must be different');
  });
});

describe('Formatting helpers (UI-06)', () => {
  it('UI-06 formats prices in pounds and journey durations', () => {
    expect(money(3950)).toBe('£39.50');
    expect(duration('2026-12-16T08:00', '2026-12-16T09:10')).toBe('1h 10m');
    expect(duration('2026-12-16T08:00', '2026-12-16T08:40')).toBe('40m');
  });
});
