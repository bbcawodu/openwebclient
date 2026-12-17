import { formatSubtitleStyleCss } from '@openwebclient/media-core/subtitleParser';
import type { SubtitleStyleOptions } from '@openwebclient/media-core/types';
import { BaseElement, emitComponentEvent, ensureShadowRoot } from '@openwebclient/ui-kit/dom-utils';
import { SBC_INTERACTIVE_CSS } from '@openwebclient/ui-kit/tokens';

export class SbcSubtitlePreviewer extends BaseElement {
  private _style: SubtitleStyleOptions = {
    fontSize: 'medium',
    backgroundOpacity: 0.75,
    edgeStyle: 'drop-shadow',
  };

  set subtitleStyle(val: SubtitleStyleOptions | null | undefined) {
    this._style = val || { fontSize: 'medium', backgroundOpacity: 0.75, edgeStyle: 'drop-shadow' };
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const st = this._style || { fontSize: 'medium', backgroundOpacity: 0.75, edgeStyle: 'drop-shadow' };
    const css = formatSubtitleStyleCss(st);

    root.innerHTML = `<style>${SBC_INTERACTIVE_CSS}
.box{background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:12px;padding:1rem;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:.65rem}
.preview{background:var(--sbc-surface-deep);border:1px solid var(--sbc-border);border-radius:8px;padding:1rem;text-align:center}
.caption{display:inline-block;padding:.25rem .6rem;border-radius:4px;font-size:${css.fontSize};background:${css.backgroundColor};text-shadow:${css.textShadow}}
.controls{display:flex;gap:.65rem;flex-wrap:wrap}
select{background:var(--sbc-surface-alt);color:var(--sbc-text);border:1px solid var(--sbc-border-strong);border-radius:6px;padding:.3rem .5rem}
</style><div class="box"><strong>Subtitle &amp; Closed Caption Previewer</strong><div class="preview"><span class="caption">Sample Closed Caption Text (CC)</span></div><div class="controls"><label>Size:<select data-prop="fontSize"><option value="small" ${st.fontSize === 'small' ? 'selected' : ''}>Small</option><option value="medium" ${st.fontSize === 'medium' ? 'selected' : ''}>Medium</option><option value="large" ${st.fontSize === 'large' ? 'selected' : ''}>Large</option></select></label><label>Edge:<select data-prop="edgeStyle"><option value="drop-shadow" ${st.edgeStyle === 'drop-shadow' ? 'selected' : ''}>Drop Shadow</option><option value="outline" ${st.edgeStyle === 'outline' ? 'selected' : ''}>Outline</option><option value="none" ${st.edgeStyle === 'none' ? 'selected' : ''}>None</option></select></label></div></div>`;

    root.querySelectorAll('select[data-prop]').forEach((el) => {
      el.addEventListener('change', () => {
        const sel = el as HTMLSelectElement;
        const prop = sel.getAttribute('data-prop');
        if (prop) emitComponentEvent(this, 'sbc-subtitle-style-change', { [prop]: sel.value });
      });
    });
  }
}
