// A game's map, drawn: the rooms the extension has laid out (src/map/
// layout.ts) and the lines between them, as SVG, in VS Code's colors.
// Dragging moves it, the wheel zooms it, and Fit shows it all. A click on
// a room, or a line, opens where it is written.
(function () {
  "use strict";

  const vscode = acquireVsCodeApi();
  const SVG = "http://www.w3.org/2000/svg";
  // A room's box, and the grid's step between rooms.
  const BOX_W = 132;
  const BOX_H = 52;
  const STEP_X = 196;
  const STEP_Y = 120;
  const STUB = 30;

  const svg = document.getElementById("map");
  const view = document.getElementById("view");
  const empty = document.getElementById("empty");
  let layout = null;
  let current = null;
  // The view: where its top left is, and how far it is zoomed.
  let pan = { x: 0, y: 0 };
  let zoom = 1;
  let fitted = false;

  const el = (name, attrs, parent) => {
    const node = document.createElementNS(SVG, name);
    for (const [key, value] of Object.entries(attrs || {})) {
      node.setAttribute(key, String(value));
    }
    if (parent) {
      parent.appendChild(node);
    }
    return node;
  };

  // The direction each way out leaves a room's box by, as a unit step.
  const DIRS = {
    north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0],
    northeast: [1, -1], northwest: [-1, -1], southeast: [1, 1], southwest: [-1, 1],
    fore: [0, -1], aft: [0, 1], port: [-1, 0], starboard: [1, 0],
    up: [0.6, -1], down: [-0.6, 1], in: [1, 0.6], out: [-1, -0.6],
  };
  const PLACED = new Set(["north", "south", "east", "west", "northeast", "northwest", "southeast", "southwest", "fore", "aft", "port", "starboard"]);

  function centre(room) {
    return [room.x * STEP_X, room.y * STEP_Y];
  }

  // Where a way out leaves a room's box: on its edge, toward the direction.
  function anchor(room, direction) {
    const [cx, cy] = centre(room);
    const [dx, dy] = DIRS[direction] || [1, 0];
    const sx = dx === 0 ? Infinity : BOX_W / 2 / Math.abs(dx);
    const sy = dy === 0 ? Infinity : BOX_H / 2 / Math.abs(dy);
    const s = Math.min(sx, sy);
    return [cx + dx * s, cy + dy * s];
  }

  // Whether a straight line from (x1, y1) to (x2, y2) passes over a room's
  // box other than its ends'.
  function crosses(x1, y1, x2, y2, ends, rooms) {
    const length = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(2, Math.ceil(length / 8));
    for (const room of rooms) {
      if (ends.includes(room.name)) {
        continue;
      }
      const [cx, cy] = centre(room);
      for (let i = 1; i < steps; i++) {
        const x = x1 + ((x2 - x1) * i) / steps;
        const y = y1 + ((y2 - y1) * i) / steps;
        if (Math.abs(x - cx) <= BOX_W / 2 + 6 && Math.abs(y - cy) <= BOX_H / 2 + 6) {
          return true;
        }
      }
    }
    return false;
  }

  // A path from one end to the other: straight, or, where that would pass
  // over another room, curved to the side with more room.
  function wayPath(x1, y1, x2, y2, ends, rooms) {
    if (!crosses(x1, y1, x2, y2, ends, rooms)) {
      return { d: `M${x1},${y1} L${x2},${y2}`, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 };
    }
    const length = Math.hypot(x2 - x1, y2 - y1) || 1;
    const nx = -(y2 - y1) / length;
    const ny = (x2 - x1) / length;
    const bulge = Math.max(40, length * 0.35);
    let best = null;
    for (const side of [1, -1]) {
      const qx = (x1 + x2) / 2 + nx * bulge * side;
      const qy = (y1 + y2) / 2 + ny * bulge * side;
      // How near the curve's middle comes to another room: the farther, the better.
      const mx = 0.25 * x1 + 0.5 * qx + 0.25 * x2;
      const my = 0.25 * y1 + 0.5 * qy + 0.25 * y2;
      let nearest = Infinity;
      for (const room of rooms) {
        if (!ends.includes(room.name)) {
          const [cx, cy] = centre(room);
          nearest = Math.min(nearest, Math.hypot(mx - cx, my - cy));
        }
      }
      if (!best || nearest > best.nearest) {
        best = { d: `M${x1},${y1} Q${qx},${qy} ${x2},${y2}`, mx, my, nearest };
      }
    }
    return best;
  }

  // Bring a room into the middle of the view, and mark it for a moment.
  function goTo(name) {
    const room = layout && layout.rooms.find((r) => r.name === name);
    if (!room) {
      return;
    }
    const [cx, cy] = centre(room);
    const box = svg.getBoundingClientRect();
    pan.x = box.width / 2 - cx * zoom;
    pan.y = box.height / 2 - cy * zoom;
    place();
    const node = view.querySelector(`.room[data-room="${CSS.escape(name)}"]`);
    if (node) {
      node.classList.add("flash");
      setTimeout(() => node.classList.remove("flash"), 1200);
    }
  }

  function open(place) {
    vscode.postMessage({ type: "open", uri: place.uri, line: place.line, character: place.character });
  }

  function tip(node, text) {
    el("title", {}, node).textContent = text;
  }

  // A room's title, in at most two lines that fit its box.
  function titleLines(title) {
    const most = 17;
    if (title.length <= most) {
      return [title];
    }
    const words = title.split(/\s+/);
    let first = "";
    while (words.length && (first + " " + words[0]).trim().length <= most) {
      first = (first + " " + words.shift()).trim();
    }
    if (!first) {
      first = words.shift().slice(0, most);
    }
    let second = words.join(" ");
    if (second.length > most) {
      second = second.slice(0, most - 1) + "…";
    }
    return second ? [first, second] : [first];
  }

  function draw() {
    view.replaceChildren();
    if (!layout || layout.rooms.length === 0) {
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    const rooms = new Map(layout.rooms.map((r) => [r.name, r]));
    const floors = el("g", { class: "floors" }, view);
    const floorNumbers = [...new Set(layout.rooms.map((r) => r.floor))];
    if (floorNumbers.length > 1) {
      for (const floor of floorNumbers) {
        const on = layout.rooms.filter((r) => r.floor === floor);
        const xs = on.map((r) => r.x * STEP_X);
        const ys = on.map((r) => r.y * STEP_Y);
        const pad = 22;
        el("rect", {
          class: "floor",
          x: Math.min(...xs) - BOX_W / 2 - pad,
          y: Math.min(...ys) - BOX_H / 2 - pad,
          width: Math.max(...xs) - Math.min(...xs) + BOX_W + 2 * pad,
          height: Math.max(...ys) - Math.min(...ys) + BOX_H + 2 * pad,
          rx: 12,
        }, floors);
      }
    }
    const lines = el("g", { class: "lines" }, view);
    const boxes = el("g", { class: "rooms" }, view);

    for (const line of layout.lines) {
      const from = rooms.get(line.from.room);
      const to = rooms.get(line.to.room);
      const [x1, y1] = anchor(from, line.from.direction);
      const [x2, y2] = anchor(to, line.to.direction);
      const group = el("g", { class: "line" + (line.door ? " door" : "") }, lines);
      const way = wayPath(x1, y1, x2, y2, [line.from.room, line.to.room], layout.rooms);
      const path = el("path", { d: way.d, class: "way" + (line.back ? "" : " one-way") }, group);
      if (!line.back) {
        path.setAttribute("marker-end", "url(#arrow)");
      }
      // A wider path, unseen, to click.
      el("path", { d: way.d, class: "hit" }, group);
      if (line.door) {
        const mx = way.mx;
        const my = way.my;
        const angle = Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2;
        el("line", {
          class: "door-mark",
          x1: mx - Math.cos(angle) * 9, y1: my - Math.sin(angle) * 9,
          x2: mx + Math.cos(angle) * 9, y2: my + Math.sin(angle) * 9,
        }, group);
      }
      // Ways with no place of their own are labeled where they leave.
      for (const end of [line.from, line.back].filter(Boolean)) {
        if (!PLACED.has(end.direction)) {
          const room = rooms.get(end.room);
          const [ax, ay] = anchor(room, end.direction);
          const [dx, dy] = DIRS[end.direction] || [1, 0];
          const label = el("text", { class: "dir", x: ax + dx * 14, y: ay + dy * 14 + 4, "text-anchor": "middle" }, group);
          label.textContent = end.direction;
        }
      }
      const via = line.exits.map((e) => e.via).filter(Boolean);
      tip(group, line.exits.map((e) => `${e.from} ${e.direction} to ${e.to}`).join(", ") + (via.length ? ` (through ${[...new Set(via)].join(" and ")})` : "") + (line.straight ? "" : ", not where its direction says"));
      group.addEventListener("click", (event) => {
        event.stopPropagation();
        open(line.exits[0]);
      });
    }

    for (const portal of layout.portals || []) {
      const exit = portal.exit;
      const room = rooms.get(exit.from);
      const to = rooms.get(exit.to);
      const [x1, y1] = anchor(room, exit.direction);
      const [dx, dy] = DIRS[exit.direction] || [1, 0];
      const length = Math.hypot(dx, dy) || 1;
      const x2 = x1 + (dx / length) * STUB;
      const y2 = y1 + (dy / length) * STUB;
      const group = el("g", { class: "portal" + (exit.kind === "door" ? " door" : "") }, lines);
      el("line", { x1, y1, x2, y2, class: "way" }, group);
      el("line", { x1, y1, x2, y2, class: "hit" }, group);
      const label = el("text", {
        class: "portal-label",
        x: x2 + (dx / length) * 6,
        y: y2 + (dy / length) * 6 + (dy > 0 ? 10 : dy < 0 ? -2 : 4),
        "text-anchor": dx > 0.2 ? "start" : dx < -0.2 ? "end" : "middle",
      }, group);
      label.textContent = `${exit.direction} to ${to ? to.title : exit.to}`;
      tip(group, `${exit.direction} to ${to ? to.title : exit.to}, on another part of the map: click to go there`);
      group.addEventListener("click", (event) => {
        event.stopPropagation();
        goTo(exit.to);
      });
    }

    for (const stub of layout.stubs) {
      const exit = stub.exit;
      const room = rooms.get(exit.from);
      const [x1, y1] = anchor(room, exit.direction);
      const [dx, dy] = DIRS[exit.direction] || [1, 0];
      const length = Math.hypot(dx, dy) || 1;
      const x2 = x1 + (dx / length) * STUB;
      const y2 = y1 + (dy / length) * STUB;
      const group = el("g", { class: "stub " + exit.kind }, lines);
      el("line", { x1, y1, x2, y2, class: "way" }, group);
      el("line", { x1, y1, x2, y2, class: "hit" }, group);
      const mark = el("text", { class: "stub-mark", x: x2 + (dx / length) * 8, y: y2 + (dy / length) * 8 + 4, "text-anchor": "middle" }, group);
      mark.textContent = exit.kind === "refused" ? "×" : "?";
      const said =
        exit.kind === "refused"
          ? `${exit.direction}: refused: ${exit.text ?? ""}`
          : exit.kind === "decided"
            ? `${exit.direction}: decided as the game runs`
            : `${exit.direction}: through ${exit.via ?? "a connector"}, which leads nowhere the map knows`;
      tip(group, said);
      group.addEventListener("click", (event) => {
        event.stopPropagation();
        open(exit);
      });
    }

    for (const room of layout.rooms) {
      const [cx, cy] = centre(room);
      const classes = ["room"];
      if (room.start) classes.push("start");
      if (room.library) classes.push("library");
      if (room.name === current) classes.push("current");
      const group = el("g", { class: classes.join(" "), "data-room": room.name }, boxes);
      el("rect", { x: cx - BOX_W / 2, y: cy - BOX_H / 2, width: BOX_W, height: BOX_H, rx: 6 }, group);
      const titles = titleLines(room.title);
      titles.forEach((text, i) => {
        const t = el("text", {
          x: cx,
          y: cy + 5 + (i - (titles.length - 1) / 2) * 16,
          "text-anchor": "middle",
        }, group);
        t.textContent = text;
      });
      tip(
        group,
        `${room.title} (${room.name})` +
          (room.start ? ", where the player starts" : "") +
          (room.regions.length ? `, in ${room.regions.join(", ")}` : "") +
          (room.library ? ", a library's" : ""),
      );
      group.addEventListener("click", (event) => {
        event.stopPropagation();
        open(room);
      });
    }
    place();
  }

  // ---- moving and zooming ----

  function place() {
    view.setAttribute("transform", `translate(${pan.x} ${pan.y}) scale(${zoom})`);
  }

  function fit() {
    if (!layout || layout.rooms.length === 0) {
      return;
    }
    const b = layout.bounds;
    const margin = 60;
    const left = b.minX * STEP_X - BOX_W / 2 - margin;
    const top = b.minY * STEP_Y - BOX_H / 2 - margin;
    const width = (b.maxX - b.minX) * STEP_X + BOX_W + 2 * margin;
    const height = (b.maxY - b.minY) * STEP_Y + BOX_H + 2 * margin;
    const box = svg.getBoundingClientRect();
    zoom = Math.min(1.5, Math.min(box.width / width, box.height / height));
    pan.x = (box.width - width * zoom) / 2 - left * zoom;
    pan.y = (box.height - height * zoom) / 2 - top * zoom;
    place();
  }

  let dragging = null;
  svg.addEventListener("pointerdown", (event) => {
    // Rooms and lines are for clicking; the rest, for dragging.
    if (event.target.closest(".room, .line, .stub, .portal")) {
      return;
    }
    dragging = { x: event.clientX, y: event.clientY, pan: { ...pan } };
    svg.setPointerCapture(event.pointerId);
  });
  svg.addEventListener("pointermove", (event) => {
    if (dragging) {
      pan.x = dragging.pan.x + event.clientX - dragging.x;
      pan.y = dragging.pan.y + event.clientY - dragging.y;
      place();
    }
  });
  svg.addEventListener("pointerup", () => {
    dragging = null;
  });
  svg.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      const box = svg.getBoundingClientRect();
      const px = event.clientX - box.left;
      const py = event.clientY - box.top;
      const next = Math.max(0.2, Math.min(3, zoom * Math.exp(-event.deltaY * 0.0015)));
      pan.x = px - ((px - pan.x) * next) / zoom;
      pan.y = py - ((py - pan.y) * next) / zoom;
      zoom = next;
      place();
    },
    { passive: false },
  );
  document.getElementById("fit").addEventListener("click", fit);
  window.addEventListener("resize", () => {
    if (!fitted) {
      fit();
    }
  });

  window.addEventListener("message", (event) => {
    const message = event.data;
    if (message.type === "map") {
      layout = message.layout;
      current = message.current ?? current;
      draw();
      if (!fitted) {
        fit();
        fitted = true;
      }
      vscode.postMessage({ type: "drawn", rooms: layout.rooms.length });
    } else if (message.type === "current") {
      current = message.room;
      for (const node of view.querySelectorAll(".room")) {
        node.classList.toggle("current", node.getAttribute("data-room") === current);
      }
    }
  });

  vscode.postMessage({ type: "ready" });
})();
