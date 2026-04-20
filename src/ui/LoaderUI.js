/**
 * ui/LoaderUI.js
 */

import EventBus from "../core/EventBus.js";

export class LoaderUI {
  #fill;
  #pct;
  #filename;
  #overlay;

  constructor() {
    this.#fill = document.getElementById("progress-fill");
    this.#pct = document.getElementById("progress-pct");
    this.#filename = document.getElementById("loader-filename");
    this.#overlay = document.getElementById("loader");

    EventBus.on("load:progress", this.#onProgress);
    EventBus.on("load:complete", this.#onComplete);
  }

  #onProgress = ({ url, pct }) => {
    this.#fill.style.width = pct + "%";
    this.#pct.textContent = pct;
    this.#filename.textContent = "Fetching " + url.split("/").pop() + "…";
  };

  #onComplete = () => {
    this.#fill.style.width = "100%";
    this.#pct.textContent = "100";
    this.#filename.textContent = "Complete!";
    setTimeout(() => this.#overlay.classList.add("hidden"), 600);
  };

  dispose() {
    EventBus.off("load:progress", this.#onProgress);
    EventBus.off("load:complete", this.#onComplete);
  }
}
