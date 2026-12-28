import { useState } from 'react';
import Lights from './Lights.jsx';
import Snow from './Snow.jsx';
import { isFestive, readOff, writeOff } from './season.js';
import './seasonal.css';

// The festive-season module. Place <Seasonal /> once, above the site header.
// Outside 1 Dec to 6 Jan it renders nothing at all. Inside, it shows the lights and banner above the header,
// snow over the page, and a small switch so any visitor can turn it all off (and back on).
export default function Seasonal() {
  const [festive] = useState(() => isFestive());
  const [off, setOff] = useState(readOff);
  if (!festive) return null;

  const toggle = () => { const next = !off; setOff(next); writeOff(next); };
  return (
    <>
      {!off && (
        <>
          <div className="festive-top">
            <Lights />
            <p className="festive-banner" role="note"><span aria-hidden="true">🎄</span> Merry Christmas &amp; Happy New Year <span aria-hidden="true">🎁</span></p>
          </div>
          <Snow />
        </>
      )}
      <button type="button" className="festive-switch" onClick={toggle} aria-pressed={!off} title={off ? 'Turn the festive decorations on' : 'Turn the festive decorations off'}>
        <span aria-hidden="true">❄</span> Festive: {off ? 'off' : 'on'}
      </button>
    </>
  );
}
