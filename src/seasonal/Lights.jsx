const COLOURS = ['#e53935', '#fbbf24', '#2e9e5b', '#1e88e5', '#f57c00'];

// A string of bulbs along the top of the page. The count follows the width (CSS repeats the pattern),
// so this only needs a short run of bulbs; each twinkles on its own delay.
export default function Lights() {
  const bulbs = Array.from({ length: 60 }, (_, i) => i);
  return (
    <div className="festive-lights" aria-hidden="true">
      {bulbs.map((i) => (
        <span key={i} className="bulb" style={{ '--c': COLOURS[i % COLOURS.length], '--d': `${((i * 37) % 21) / 10}s`, '--dur': `${1.4 + ((i * 13) % 9) / 10}s` }} />
      ))}
    </div>
  );
}
