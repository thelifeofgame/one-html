import { createPlayer } from "./player.js";

const stage = document.getElementById("embed-stage");
const btn = document.getElementById("embed-play-btn");
if (stage && btn) {
  const workId = stage.dataset.workId;
  const title = stage.dataset.workTitle || "OneHTML Sandbox";
  const sandboxOrigin = stage.dataset.sandboxOrigin;
  const coverHtml = stage.innerHTML;
  let activePlayer = null;

  function launchEmbed() {
    if (!sandboxOrigin) return;
    if (activePlayer?.phase === "loading") return;
    activePlayer?.destroy();
    const player = createPlayer({
      container: stage,
      title,
      playOrigin: sandboxOrigin,
      frameId: "embed-player",
      requestTicket: async (signal) => {
        const res = await fetch(`/api/works/${encodeURIComponent(workId)}/play`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not start player.");
        return data;
      },
      onState: (phase) => {
        if (activePlayer !== player) return;
        if (phase === "loading") {
          stage.innerHTML = `<div class="embed-overlay"><span class="embed-play-btn is-loading">Loading Sandbox…</span></div>`;
        } else if (phase === "idle" || phase === "error") {
          stage.innerHTML = coverHtml;
          const retryBtn = stage.querySelector("#embed-play-btn");
          if (retryBtn) {
            if (phase === "error") retryBtn.textContent = "▶ Retry in Sandbox";
            retryBtn.addEventListener("click", launchEmbed);
          }
        }
      },
    });
    activePlayer = player;
    player.start();
  }

  btn.addEventListener("click", launchEmbed);
}
