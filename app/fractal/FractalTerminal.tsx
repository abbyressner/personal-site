"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Modal from "../Modal";
import { colorize, HIST_LEN, LayerRender, ORBIT_ITERS, presets, probe, type Preset } from "./engine";

/*
 * A pretend terminal for fractal-stack: pick a preset, "run" it on a GPU, see the picture.
 * The GPU, kernel launches and 2048² numbers are theatre; the image itself is really computed
 * in the browser by ./engine.ts from the repo's own demo configs.
 */

type Line = { text: string; dim?: boolean; ok?: boolean; bar?: number };
type Phase = "menu" | "running" | "done";

const BAR = 18;
const bar = (f: number) => "█".repeat(Math.round(f * BAR)) + "░".repeat(BAR - Math.round(f * BAR));
const fmt = (n: number) => n.toLocaleString("en-US");

function command(p: Preset) {
  const n = p.layers.length;
  return `./fractal-stack ${p.name}.png ${p.name}.txt -w ${p.name} ${n} ${p.layers.map((l) => l.renderCfg).join(" ")}`;
}

export function FractalTerminalButton() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button ref={trigger} type="button" className="card-link card-button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        try it in a terminal →
      </button>
      {open && (
        <Modal title="fractal-stack — zsh" onClose={close} returnFocus={trigger} className="modal-terminal">
          <FractalTerminal />
        </Modal>
      )}
    </>
  );
}

function FractalTerminal() {
  const [sel, setSel] = useState(0);
  const [phase, setPhase] = useState<Phase>("menu");
  const [lines, setLines] = useState<Line[]>([]);
  const [png, setPng] = useState<string | null>(null);
  const [image, setImage] = useState<ImageData | null>(null);
  const runId = useRef(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const save = useRef<HTMLAnchorElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const preset = presets[sel];
  const selRef = useRef(sel);
  selRef.current = sel;
  const move = (d: number) => {
    const i = (selRef.current + d + presets.length) % presets.length;
    setSel(i);
    items.current[i]?.focus();
  };

  const run = useCallback(async (p: Preset) => {
    const id = ++runId.current;
    const live = () => runId.current === id;
    const fast = window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.getAttribute("data-motion") === "reduced";
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, fast ? ms / 6 : ms));
    const frame = () => new Promise((r) => requestAnimationFrame(r));
    const out: Line[] = [];
    const push = (l: Line) => { out.push(l); setLines([...out]); return out.length - 1; };
    const set = (i: number, l: Line) => { out[i] = l; setLines([...out]); };

    setPhase("running");
    setPng(null);
    setImage(null);
    setLines([]);

    // type the command
    const cmd = command(p);
    const ci = push({ text: "$ " });
    for (let k = 0; k <= cmd.length; k += 3) {
      if (!live()) return;
      set(ci, { text: "$ " + cmd.slice(0, k) });
      await sleep(14);
    }
    set(ci, { text: "$ " + cmd });
    await sleep(350);

    const seed = Math.floor(Date.now() / 1000);
    push({ text: "cuda   device 0: NVIDIA T1000 · 14 SMs · 896 cores · 4 GiB", dim: true });
    push({ text: `cfg    color-configs/${p.name}.txt: ${p.layers.length} layer${p.layers.length > 1 ? "s" : ""}, background #${p.background}`, dim: true });
    push({ text: `seed   ${seed}`, dim: true });
    await sleep(300);

    const renders: LayerRender[] = [];
    for (let li = 0; li < p.layers.length; li++) {
      const layer = p.layers[li];
      const ts = layer.transforms.filter((t) => t.weight > 0);
      push({ text: "" });
      push({ text: `layer ${li + 1}/${p.layers.length}  render-configs/${layer.renderCfg}` });
      push({ text: `  ${ts.map((t, i) => `T${i + 1} ${t.variation}`).join("  ")}`, dim: true });
      await sleep(250);
      if (!live()) return;

      const w = probe(layer.transforms, seed + 256 * li);
      push({ text: `  probe   render_probe<<<1, 256>>>  ${fmt(16384)} pts` });
      await sleep(300);
      push({ text: `  window  x₀ ${w.xMin.toFixed(2)}  y₀ ${w.yMin.toFixed(2)}  scale ${((w.scale * 2048) / HIST_LEN).toFixed(1)} px/u`, dim: true });
      await sleep(200);

      const r = new LayerRender(layer.transforms, w, seed + 256 * li + 1);
      renders.push(r);
      const label = "  render  render_orbit<<<256, 256>>> ";
      const bi = push({ text: label, bar: 0 });
      const t0 = performance.now();
      const dur = fast ? 250 : 1100 + 300 * Math.random();
      let f = 0;
      while (f < 1) {
        await frame();
        if (!live()) return;
        const target = Math.min(1, (performance.now() - t0) / dur);
        f = r.run(Math.max(0, Math.ceil(target * ORBIT_ITERS) - r.done));
        set(bi, { text: label, bar: f });
      }
      const ms = (performance.now() - t0).toFixed(0);
      set(bi, { text: label, bar: 1 });
      push({ text: `  ${fmt(65536)} orbits × ${fmt(6400)} iters · ${ms} ms`, dim: true });
      push({ text: `  wrote   dmaps/${layer.dmap} (2048×2048, 32 MiB)`, ok: true });
      await sleep(200);
    }

    push({ text: "" });
    push({ text: `colorize  log-density · ${p.layers.length} layer${p.layers.length > 1 ? "s" : ""} · weights normalized` });
    await sleep(350);
    if (!live()) return;
    const img = colorize(p, renders);
    push({ text: `wrote     images/${p.name}.png ✓`, ok: true });
    setImage(img);
    setPhase("done");
  }, []);

  // paint once the canvas has mounted with the "done" phase
  useEffect(() => {
    const c = canvas.current;
    if (phase !== "done" || !image || !c) return;
    c.getContext("2d")!.putImageData(image, 0, 0);
    setPng(c.toDataURL("image/png"));
  }, [phase, image]);

  // keyboard: ↑/↓ + enter in the menu; r / m after a run
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (phase === "menu") {
        if (e.key === "ArrowDown" || e.key === "j") { e.preventDefault(); move(1); }
        else if (e.key === "ArrowUp" || e.key === "k") { e.preventDefault(); move(-1); }
        else if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); run(presets[sel]); }
      } else if (phase === "done") {
        if (e.key === "r") run(presets[sel]);
        else if (e.key === "m") setPhase("menu");
        else if (e.key === "s") save.current?.click();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [phase, sel, run]);

  // roving focus in the menu, so enter runs the highlighted preset. Deferred a tick because the
  // Modal's own effect (which runs after ours) puts focus on its close button first.
  useEffect(() => {
    if (phase !== "menu") return;
    const t = setTimeout(() => items.current[selRef.current]?.focus(), 0);
    return () => clearTimeout(t);
  }, [phase]);

  // cancel any run in flight on unmount
  useEffect(() => () => { runId.current++; }, []);

  // keep the newest line in view
  useEffect(() => {
    const s = screen.current;
    if (s) s.scrollTop = s.scrollHeight;
  }, [lines, phase, png]);

  return (
    <div className="ft-screen" ref={screen}>
      {phase === "menu" ? (
        <>
          <p className="ft-line"><span className="ft-prompt">$</span> ./fractal-stack config</p>
          <p className="ft-line ft-dim">pick a preset (↑/↓, enter):</p>
          <ul className="ft-presets" aria-label="presets">
            {presets.map((p, i) => (
              <li key={p.name}>
                <button
                  ref={(el) => { items.current[i] = el; }}
                  type="button"
                  className="ft-preset"
                  data-active={i === sel || undefined}
                  onClick={() => { setSel(i); run(p); }}
                  onFocus={() => setSel(i)}
                >
                  <span aria-hidden="true">{i === sel ? "›" : " "}</span> {p.name.padEnd(9)}
                  <span className="ft-dim">{p.blurb}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="ft-table" aria-label={`${preset.name} color config`}>
            <p className="ft-line ft-dim">background <Swatch hex={preset.background} /></p>
            <p className="ft-line ft-head">layer  weight  c1         c2         transforms</p>
            {preset.layers.map((l, i) => (
              <p key={i} className="ft-line">
                {String(i + 1).padEnd(7)}{l.weight.toFixed(2).padEnd(8)}
                <Swatch hex={l.c1} /> <Swatch hex={l.c2} /> <span className="ft-dim">{l.transforms.filter((t) => t.weight > 0).map((t) => t.variation.slice(0, 3)).join("·")}</span>
              </p>
            ))}
          </div>
        </>
      ) : (
        <>
          <div role="log" aria-live="polite">
            {lines.map((l, i) => (
              <p key={i} className={`ft-line${l.dim ? " ft-dim" : ""}${l.ok ? " ft-ok" : ""}`}>
                {l.text || "\u00a0"}
                {l.bar !== undefined && (
                  <>
                    <span className="ft-bar" aria-hidden="true">{bar(l.bar)}</span>
                    <span className="ft-dim"> {Math.round(l.bar * 100)}%</span>
                  </>
                )}
              </p>
            ))}
          </div>
          {phase === "running" && <p className="ft-line"><span className="ft-caret" aria-hidden="true" /></p>}
          {phase === "done" && (
            <>
              <canvas
                ref={canvas}
                width={HIST_LEN}
                height={HIST_LEN}
                className="ft-image"
                data-ready={png ? "" : undefined}
                role="img"
                aria-label={`fractal flame rendered from the ${preset.name} preset`}
              />
              <p className="ft-line ft-actions">
                <button type="button" onClick={() => run(preset)}>[r] re-roll</button>
                <button type="button" onClick={() => setPhase("menu")}>[m] menu</button>
                {png && <a ref={save} href={png} download={`${preset.name}.png`}>[s] save png</a>}
              </p>
            </>
          )}
        </>
      )}
    </div>
  );
}

function Swatch({ hex }: { hex: string }) {
  return (
    <span className="ft-swatch">
      <span style={{ background: `#${hex}` }} aria-hidden="true" />#{hex}
    </span>
  );
}
