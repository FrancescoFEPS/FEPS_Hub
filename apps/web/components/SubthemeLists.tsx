import { THEMES, THEME_COLORS } from '@feps/core';
import { addSubthemeForm } from '@/app/actions';
import { textOn } from '@/lib/ui';
import { SubthemeRemove } from './SubthemeRemove';

/** Sub-themes of each portfolio: add or delete. */
export function SubthemeLists({ rows }: { rows: { id: number; value: string }[] }) {
  return <>{Object.keys(THEMES).map(t => {
    const mine = rows.filter(r => r.value.startsWith(t + ' › '));
    return (
      <div key={t} className="themeblock">
        <div className="themeband" style={{ background: THEME_COLORS[t], color: textOn(THEME_COLORS[t]) }}>{t}</div>
        <div className="tags" style={{ margin: '8px 0' }}>{mine.map(r => <SubthemeRemove key={r.id} id={r.id} name={r.value.slice(t.length + 3)} />)}{!mine.length && <span className="hint">No sub-theme yet.</span>}</div>
        <form action={addSubthemeForm} className="addline" style={{ marginTop: 0 }}>
          <input type="hidden" name="theme" value={t} />
          <input name="name" placeholder={`New sub-theme of ${t}`} aria-label={`New sub-theme of ${t}`} pattern="[^,›]+" title="No comma in the name" required />
          <button className="go" type="submit">Add</button>
        </form>
      </div>);
  })}</>;
}
