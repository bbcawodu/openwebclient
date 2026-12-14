import { formatSubtitleStyleCss } from '../../media/subtitleParser.js';
import { BaseElement, emitComponentEvent, ensureShadowRoot } from '../domUtils.js';

export class SbcSubtitlePreviewer extends BaseElement {
  set subtitleStyle(val) {
    this._style = val || { fontSize: 'medium', backgroundOpacity: 0.75, edgeStyle: 'drop-shadow' };
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const st = this._style || { fontSize: 'medium', backgroundOpacity: 0.75, edgeStyle: 'drop-shadow' };
    const css = formatSubtitleStyleCss(st);

    root.innerHTML = `
      <style>
        .box { background: #0f172a; border: 1px solid #334155; border-radius: 10px; padding: 1rem; color: #f8fafc; font-family: system-ui, sans-serif; display: grid; gap: 0.65rem; }
        .preview { background: #020617; border-radius: 6px; padding: 1rem; text-align: center; }
        .caption { display: inline-block; padding: 0.25rem 0.6rem; border-radius: 4px; font-size: ${css.fontSize}; background: ${css.backgroundColor}; text-shadow: ${css.textShadow}; }
        .controls { display: flex; gap: 0.65rem; flex-wrap: wrap; }
        select { background: #1e293b; color: #f8fafc; border: 1px solid #475569; border-radius: 5px; padding: 0.3rem; }
      </style>
      <div class="box">
        <strong>Subtitle &amp; Closed Caption Previewer</strong>
        <div class="preview"><span class="caption">Sample Closed Caption Text (CC)</span></div>
        <div class="controls">
          <label>Size:
            <select data-prop="fontSize">
              <option value="small" ${st.fontSize === 'small' ? 'selected' : ''}>Small</option>
              <option value="medium" ${st.fontSize === 'medium' ? 'selected' : ''}>Medium</option>
              <option value="large" ${st.fontSize === 'large' ? 'selected' : ''}>Large</option>
            </select>
          </label>
          <label>Edge:
            <select data-prop="edgeStyle">
              <option value="drop-shadow" ${st.edgeStyle === 'drop-shadow' ? 'selected' : ''}>Drop Shadow</option>
              <option value="outline" ${st.edgeStyle === 'outline' ? 'selected' : ''}>Outline</option>
              <option value="none" ${st.edgeStyle === 'none' ? 'selected' : ''}>None</option>
            </select>
          </label>
        </div>
      </div>
    `;

    root.querySelectorAll('select[data-prop]').forEach((sel) => {
      sel.addEventListener('change', () => {
        emitComponentEvent(this, 'sbc-subtitle-style-change', {
          [sel.getAttribute('data-prop')]: sel.value,
        });
      });
    });
  }
}
