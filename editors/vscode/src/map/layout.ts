/**
 * Laying out a game's map: where each room goes, and the lines between
 * them, from the rooms and exits the language server gives
 * (`hexicon/map`). Pure functions, tested without VS Code.
 *
 * The rooms the compass's exits join are a floor, laid out as a
 * hand-drawn map is: north above, east to the right, the diagonals
 * between, a step of the grid for each, from the room the player starts
 * in. A room that would land where one is already goes to the nearest
 * free place from which its line to the room it is reached from passes no
 * other room. Floors are laid out apart, side by side, each aligned on
 * the room the way between them leads from; a way between two floors (up
 * and down, in and out) is no long line across the map but a labeled
 * mark at each end, as a map of a building's floors has. A room reached
 * by such a way alone, and no compass, is put beside the room it is
 * reached from, with a labeled line, as a lamp room up a stair is.
 */

export type ExitKind = "room" | "door" | "connector" | "refused" | "decided";

export interface MapRoom {
  name: string;
  title: string;
  uri: string;
  line: number;
  character: number;
  regions: string[];
  library: boolean;
}

export interface MapExit {
  from: string;
  direction: string;
  to: string | null;
  via: string | null;
  kind: ExitKind;
  text: string | null;
  uri: string;
  line: number;
  character: number;
}

/** What `hexicon/map` answers. */
export interface GameMap {
  rooms: MapRoom[];
  exits: MapExit[];
  start: string | null;
}

/** A room, placed: its column and row on the grid, and its floor. */
export interface PlacedRoom extends MapRoom {
  x: number;
  y: number;
  start: boolean;
  /** Its floor: the rooms the compass's exits join, counting from 0. */
  floor: number;
}

/** One end of a line: a room, and the way out of it the line leaves by. */
export interface End {
  room: string;
  direction: string;
}

/**
 * A line between two rooms of one floor: both ways (`back` is the way
 * back), or one way, as an arrow from `from` to `to`.
 */
export interface Line {
  from: End;
  to: End;
  /** The way back, if the other room gives it. */
  back: End | null;
  /** The exits it stands for: the way there, and the way back if any. */
  exits: MapExit[];
  /** Whether it goes through a door. */
  door: boolean;
  /** Whether the room it leads to is where the direction says. */
  straight: boolean;
}

/** A way to a room on another floor: a labeled mark on the room it leaves. */
export interface Portal {
  exit: MapExit;
}

/** An exit that leads nowhere the map knows: refused, decided as the game runs, or through a door with no other side. */
export interface Stub {
  exit: MapExit;
}

export interface Layout {
  rooms: PlacedRoom[];
  lines: Line[];
  portals: Portal[];
  stubs: Stub[];
  /** The grid's extent: its first and last columns and rows. */
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
}

/** The step of the grid each direction with a place of its own takes. */
const STEPS: Record<string, [number, number]> = {
  north: [0, -1],
  northeast: [1, -1],
  east: [1, 0],
  southeast: [1, 1],
  south: [0, 1],
  southwest: [-1, 1],
  west: [-1, 0],
  northwest: [-1, -1],
  // A ship's directions, as a ship's plan is drawn: fore at the top.
  fore: [0, -1],
  aft: [0, 1],
  port: [-1, 0],
  starboard: [1, 0],
};

/** Where a room reached by a way with no place of its own is first tried, beside. */
const BESIDE: Record<string, [number, number]> = {
  up: [1, -1],
  down: [-1, 1],
  in: [1, 1],
  out: [-1, -1],
};

const OPPOSITE: Record<string, string> = {
  north: "south",
  south: "north",
  east: "west",
  west: "east",
  northeast: "southwest",
  southwest: "northeast",
  northwest: "southeast",
  southeast: "northwest",
  up: "down",
  down: "up",
  in: "out",
  out: "in",
  fore: "aft",
  aft: "fore",
  port: "starboard",
  starboard: "port",
};

/** Whether a direction has a place on the grid (the compass's and a ship's do). */
export function placed(direction: string): boolean {
  return direction in STEPS;
}

export function opposite(direction: string): string | undefined {
  return OPPOSITE[direction];
}

/** The exits in the order a room's are placed: the compass's first, then the rest. */
function byDirection(a: MapExit, b: MapExit): number {
  const order = Object.keys(OPPOSITE);
  return order.indexOf(a.direction) - order.indexOf(b.direction);
}

const key = (x: number, y: number) => `${x},${y}`;

/** The places of the grid a straight line between two passes over, not counting its ends. */
function between(
  ax: number,
  ay: number,
  bx: number,
  by: number,
): [number, number][] {
  const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
  const found: [number, number][] = [];
  for (let i = 1; i < steps; i++) {
    const x = ax + ((bx - ax) * i) / steps;
    const y = ay + ((by - ay) * i) / steps;
    if (Number.isInteger(x) && Number.isInteger(y)) {
      found.push([x, y]);
    }
  }
  return found;
}

/**
 * The place for a room wanted at (x, y): there if it is free, or else the
 * nearest free place, ring by ring, from which a straight line to the
 * room it is reached from, at (fromX, fromY), passes no other room.
 */
function freePlace(
  taken: Set<string>,
  x: number,
  y: number,
  fromX: number,
  fromY: number,
): [number, number] {
  if (!taken.has(key(x, y))) {
    return [x, y];
  }
  let fallback: [number, number] | undefined;
  for (let ring = 1; ring < 64; ring++) {
    let best: [number, number] | undefined;
    let bestScore = Infinity;
    for (let dx = -ring; dx <= ring; dx++) {
      for (let dy = -ring; dy <= ring; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) {
          continue;
        }
        const [px, py] = [x + dx, y + dy];
        if (taken.has(key(px, py))) {
          continue;
        }
        const blocked = between(fromX, fromY, px, py).some(([bx, by]) =>
          taken.has(key(bx, by)),
        );
        const score = dx * dx + dy * dy;
        if (!blocked && score < bestScore) {
          bestScore = score;
          best = [px, py];
        }
        fallback ??= [px, py];
      }
    }
    if (best) {
      return best;
    }
  }
  return fallback ?? [x, y];
}

/** Lay out a game's map. */
export function layout(map: GameMap): Layout {
  const rooms = new Map(map.rooms.map((room) => [room.name, room]));
  const exits = map.exits.filter((exit) => rooms.has(exit.from));
  const leads = (exit: MapExit) => exit.to !== null && rooms.has(exit.to);

  // The compass's ways, each both ways, as steps of the grid; and the
  // others, between floors or to a room beside.
  const compass = new Map<string, [string, [number, number]][]>();
  const other = new Map<string, [string, string][]>();
  for (const exit of [...exits].sort(byDirection)) {
    if (!leads(exit)) {
      continue;
    }
    const to = exit.to!;
    const step = STEPS[exit.direction];
    if (step) {
      compass.set(exit.from, [...(compass.get(exit.from) ?? []), [to, step]]);
      compass.set(to, [
        ...(compass.get(to) ?? []),
        [exit.from, [-step[0], -step[1]]],
      ]);
    } else {
      other.set(exit.from, [
        ...(other.get(exit.from) ?? []),
        [to, exit.direction],
      ]);
      const back = OPPOSITE[exit.direction] ?? exit.direction;
      other.set(to, [...(other.get(to) ?? []), [exit.from, back]]);
    }
  }

  // The order rooms are begun from: the start, then the game's own rooms
  // as they are written, then the libraries'.
  const order = [
    ...(map.start && rooms.has(map.start) ? [map.start] : []),
    ...map.rooms.filter((r) => !r.library).map((r) => r.name),
    ...map.rooms.filter((r) => r.library).map((r) => r.name),
  ];

  // Each floor: the rooms the compass joins, laid out on a grid of its own.
  const floorOf = new Map<string, number>();
  const floors: { rooms: Map<string, [number, number]> }[] = [];
  for (const first of order) {
    if (floorOf.has(first)) {
      continue;
    }
    const at = new Map<string, [number, number]>();
    const taken = new Set<string>();
    at.set(first, [0, 0]);
    taken.add(key(0, 0));
    floorOf.set(first, floors.length);
    const queue = [first];
    while (queue.length > 0) {
      const name = queue.shift()!;
      const [x, y] = at.get(name)!;
      for (const [next, [dx, dy]] of compass.get(name) ?? []) {
        if (!floorOf.has(next)) {
          const [px, py] = freePlace(taken, x + dx, y + dy, x, y);
          at.set(next, [px, py]);
          taken.add(key(px, py));
          floorOf.set(next, floors.length);
          queue.push(next);
        }
      }
    }
    floors.push({ rooms: at });
  }

  // Where each room goes on the map, and its floor's number there (from
  // here, floorOf holds that, not the floor's index above).
  const placedAt = new Map<string, [number, number]>();
  const taken = new Set<string>();
  const floorNumber = new Map<number, number>();
  const bounds = {
    minX: Infinity,
    minY: Infinity,
    maxX: -Infinity,
    maxY: -Infinity,
  };
  const grow = (x: number, y: number) => {
    bounds.minX = Math.min(bounds.minX, x);
    bounds.minY = Math.min(bounds.minY, y);
    bounds.maxX = Math.max(bounds.maxX, x);
    bounds.maxY = Math.max(bounds.maxY, y);
  };
  const place = (name: string, x: number, y: number, floor: number) => {
    placedAt.set(name, [x, y]);
    taken.add(key(x, y));
    floorOf.set(name, floor);
    grow(x, y);
  };

  // Floors in the order the ways between them reach them, from the start's.
  const floorOrder: number[] = [];
  const reached = new Set<number>();
  const visit = (floor: number) => {
    if (reached.has(floor)) {
      return;
    }
    reached.add(floor);
    floorOrder.push(floor);
  };
  for (const name of order) {
    visit(floorOf.get(name)!);
    for (let i = 0; i < floorOrder.length; i++) {
      for (const room of floors[floorOrder[i]].rooms.keys()) {
        for (const [to] of other.get(room) ?? []) {
          visit(floorOf.get(to)!);
        }
      }
    }
  }

  let first = true;
  for (const index of floorOrder) {
    const floor = floors[index].rooms;
    const names = [...floor.keys()];
    // A room alone, reached from a placed room by a way with no place:
    // beside that room, on its floor.
    if (names.length === 1 && !first) {
      const name = names[0];
      const from = (other.get(name) ?? []).find(([to]) => placedAt.has(to));
      if (from) {
        const [anchor, back] = from;
        const [ax, ay] = placedAt.get(anchor)!;
        const way = OPPOSITE[back] ?? back;
        const [dx, dy] = BESIDE[way] ?? [1, 0];
        const [px, py] = freePlace(taken, ax + dx, ay + dy, ax, ay);
        place(name, px, py, floorOf.get(anchor)!);
        continue;
      }
    }
    // A floor: to the right of those placed, aligned on the room the way
    // to it leads to, level with the room that way leaves.
    const xs = [...floor.values()].map(([x]) => x);
    const ys = [...floor.values()].map(([, y]) => y);
    let offsetX = 0;
    let offsetY = 0;
    if (!first) {
      offsetX = bounds.maxX + 2 - Math.min(...xs);
      offsetY = bounds.minY - Math.min(...ys);
      for (const name of names) {
        const link = (other.get(name) ?? []).find(([to]) => placedAt.has(to));
        if (link) {
          offsetY = placedAt.get(link[0])![1] - floor.get(name)![1];
          break;
        }
      }
    }
    const number = floorNumber.size;
    floorNumber.set(index, number);
    for (const [name, [x, y]] of floor) {
      place(name, x + offsetX, y + offsetY, number);
    }
    first = false;
  }

  // The lines, and the marks for ways between floors: an exit and the way
  // back, if the other room gives it, are one line; an exit with none, an
  // arrow.
  const lines: Line[] = [];
  const portals: Portal[] = [];
  const stubs: Stub[] = [];
  const used = new Set<MapExit>();
  for (const exit of exits) {
    if (used.has(exit)) {
      continue;
    }
    used.add(exit);
    if (!leads(exit)) {
      stubs.push({ exit });
      continue;
    }
    const to = exit.to!;
    if (floorOf.get(exit.from) !== floorOf.get(to)) {
      portals.push({ exit });
      continue;
    }
    const back =
      exits.find(
        (o) =>
          !used.has(o) &&
          o.from === to &&
          o.to === exit.from &&
          o.direction === OPPOSITE[exit.direction],
      ) ??
      exits.find((o) => !used.has(o) && o.from === to && o.to === exit.from);
    if (back) {
      used.add(back);
    }
    const [fx, fy] = placedAt.get(exit.from)!;
    const [tx, ty] = placedAt.get(to)!;
    const step = STEPS[exit.direction];
    lines.push({
      from: { room: exit.from, direction: exit.direction },
      to: {
        room: to,
        direction:
          back?.direction ?? OPPOSITE[exit.direction] ?? exit.direction,
      },
      back: back ? { room: back.from, direction: back.direction } : null,
      exits: back ? [exit, back] : [exit],
      door: exit.kind === "door" || back?.kind === "door",
      straight:
        step !== undefined && fx + step[0] === tx && fy + step[1] === ty,
    });
  }

  const placedRooms: PlacedRoom[] = map.rooms
    .filter((room) => placedAt.has(room.name))
    .map((room) => {
      const [x, y] = placedAt.get(room.name)!;
      return {
        ...room,
        x,
        y,
        start: room.name === map.start,
        floor: floorOf.get(room.name)!,
      };
    });
  if (placedRooms.length === 0) {
    Object.assign(bounds, { minX: 0, minY: 0, maxX: 0, maxY: 0 });
  }
  return { rooms: placedRooms, lines, portals, stubs, bounds };
}

/** The room whose declaration a place in a file is in: the nearest above it, in that file. */
export function roomAt(
  map: GameMap,
  uri: string,
  line: number,
): string | undefined {
  let found: MapRoom | undefined;
  for (const room of map.rooms) {
    if (
      room.uri === uri &&
      room.line <= line &&
      (!found || room.line > found.line)
    ) {
      found = room;
    }
  }
  return found?.name;
}
