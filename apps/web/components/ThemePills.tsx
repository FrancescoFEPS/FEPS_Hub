import { themeInfo } from '@feps/core';
import { rgba, textOn, themeColor } from '@/lib/ui';

/** Main theme in its colour, then the other themes (outlined in the colour of their main theme) and the sub-themes (tinted, with an arrow). */
export function ThemePills({ main, others }: { main: string; others: string }) {
  const list = others.split(',').map(x => x.trim()).filter(Boolean);
  return (
    <div className="tpills">
      {main.split(',').map(m => m.trim()).filter(Boolean).map(m => <span key={m} className="pill" style={{ background: themeColor(m), color: textOn(themeColor(m)) }} title="Main theme">{m}</span>)}
      {list.map(t => {
        const i = themeInfo(t), c = i.main ? themeColor(i.main) : '#b6bfcf';
        return <span key={t} className={'pill2' + (i.sub ? ' sub' : '')} style={{ borderColor: c, background: i.sub ? rgba(c, 0.18) : 'transparent' }}
          title={i.sub ? `Sub-theme of ${i.main}` : i.main ? 'Other theme' : 'Theme not in the list of the statistics'}>{i.sub ? '↳ ' : ''}{t}</span>;
      })}
    </div>
  );
}
