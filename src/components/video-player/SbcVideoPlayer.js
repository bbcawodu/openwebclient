import { BaseElement, ensureShadowRoot } from '../domUtils.js';
import { bindControlEvents } from './bindControlEvents.js';
import { bindVideoEvents } from './bindVideoEvents.js';
import { DEFAULT_PLAYER_STATE } from './constants.js';
import { loadPlayerMedia } from './loadMediaController.js';
import {
  syncBanners,
  syncCaption,
  syncQos,
  syncStatusAndButtons,
  syncTimeline,
  syncTrackSelectors,
} from './playerViewSync.js';
import { queryPlayerElements, renderPlayerMarkup } from './template.js';

export class SbcVideoPlayer extends BaseElement {
  constructor() {
    super();
    this._mounted = false;
    this._els = null;
    this._driver = null;
    this._unbindVideo = null;
    this._state = { ...DEFAULT_PLAYER_STATE };
    this._cues = [];
    this._bif = null;
    this._manualCaption = '';
    this._qos = null;
    this._errorMessage = '';
    this._showQos = true;
  }

  set playerState(val) {
    this._state = { ...this._state, ...(val || {}) };
    this.updateView();
  }

  get playerState() {
    return this._state;
  }

  set activeCaption(text) {
    this._manualCaption = text || '';
    this.updateCaption();
  }

  set qosMetrics(val) {
    this._qos = val || null;
    this.updateQos();
  }

  connectedCallback() {
    this.ensureDom();
    this.updateView();
  }

  disconnectedCallback() {
    if (this._unbindVideo) {
      this._unbindVideo();
      this._unbindVideo = null;
    }
    if (this._driver) {
      this._driver.destroy();
      this._driver = null;
    }
  }

  getVideoElement() {
    this.ensureDom();
    return this._els?.video || null;
  }

  loadMedia(options) {
    return loadPlayerMedia(this, options);
  }

  ensureDom() {
    if (this._mounted) return;
    const root = ensureShadowRoot(this);
    if (!root) return;

    root.innerHTML = renderPlayerMarkup();
    this._els = queryPlayerElements(root);
    this._unbindVideo = bindVideoEvents({ host: this, video: this._els.video });
    bindControlEvents({ host: this, els: this._els });
    this._mounted = true;
  }

  updateTimeline() {
    if (this._els) syncTimeline(this._els, this._state);
  }

  updateCaption() {
    if (this._els) {
      syncCaption(this._els, this._state, this._manualCaption, this._cues);
    }
  }

  updateStatusAndButtons() {
    if (this._els) syncStatusAndButtons(this._els, this._state);
  }

  updateTrackSelectors() {
    if (this._els) syncTrackSelectors(this._els, this._state);
  }

  updateBanners() {
    if (this._els) syncBanners(this._els, this._state, this._errorMessage);
  }

  updateQos() {
    if (this._els) {
      syncQos(this._els, this._state, this._qos, this._driver, this._showQos);
    }
  }

  updateView() {
    this.ensureDom();
    if (!this._els) return;
    this.updateStatusAndButtons();
    this.updateTimeline();
    this.updateTrackSelectors();
    this.updateCaption();
    this.updateBanners();
    this.updateQos();
  }
}
