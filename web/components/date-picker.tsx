import Form from 'next/form';

interface Props {
  date: string;
  range: { first: string; latest: string };
}

export function DatePicker({ date, range }: Props) {
  return (
    <Form action="/" className="date-picker">
      <label htmlFor="date">Brief date</label>
      <input
        // Remount when the date changes, so the field always matches the brief on screen.
        key={date}
        id="date"
        type="date"
        name="date"
        defaultValue={date}
        min={range.first}
        max={range.latest}
        required
      />
      <button type="submit">Show</button>
    </Form>
  );
}
