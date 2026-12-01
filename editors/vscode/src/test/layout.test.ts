import * as assert from "assert";
import { describe, it } from "mocha";

import { GameMap, layout, MapExit, MapRoom, roomAt } from "../map/layout";

function room(name: string, line = 0, library = false): MapRoom {
  return {
    name,
    title: name,
    uri: "file:///g/start.hxn",
    line,
    character: 0,
    regions: [],
    library,
  };
}

function exit(
  from: string,
  direction: string,
  to: string | null,
  kind: MapExit["kind"] = "room",
  via: string | null = null,
): MapExit {
  return {
    from,
    direction,
    to,
    via,
    kind,
    text: null,
    uri: "file:///g/start.hxn",
    line: 0,
    character: 0,
  };
}

const at = (map: GameMap, name: string) => {
  const r = layout(map).rooms.find((r) => r.name === name)!;
  return [r.x, r.y];
};

describe("Laying out a map", () => {
  // The Lighthouse, as hexicon/map gives it.
  const lighthouse: GameMap = {
    rooms: [
      room("shore", 22),
      room("lighthouseBase", 44),
      room("lampRoom", 81),
    ],
    exits: [
      exit("shore", "north", "lighthouseBase", "door", "lighthouseDoor"),
      exit("lighthouseBase", "south", "shore", "door", "insideDoor"),
      exit("lighthouseBase", "up", "lampRoom"),
      exit("lampRoom", "down", "lighthouseBase"),
    ],
    start: "shore",
  };

  it("puts rooms where their exits say, from where the player starts", () => {
    assert.deepStrictEqual(at(lighthouse, "shore"), [0, 0]);
    assert.deepStrictEqual(
      at(lighthouse, "lighthouseBase"),
      [0, -1],
      "north of the shore",
    );
    // Up has no place of its own: the room it leads to is put beside.
    assert.deepStrictEqual(at(lighthouse, "lampRoom"), [1, -2]);
    assert.ok(layout(lighthouse).rooms.find((r) => r.name === "shore")!.start);
  });

  it("makes a way and the way back one line, through a door if either is", () => {
    const { lines, stubs } = layout(lighthouse);
    assert.strictEqual(lines.length, 2);
    const door = lines.find((l) => l.door)!;
    assert.deepStrictEqual(door.from, { room: "shore", direction: "north" });
    assert.deepStrictEqual(door.back, {
      room: "lighthouseBase",
      direction: "south",
    });
    assert.ok(door.straight);
    const stairs = lines.find((l) => !l.door)!;
    assert.deepStrictEqual(
      [stairs.from.direction, stairs.back?.direction],
      ["up", "down"],
    );
    assert.ok(!stairs.straight, "up has no place of its own");
    assert.deepStrictEqual(stubs, []);
  });

  it("draws a way with no way back as an arrow", () => {
    const map: GameMap = {
      rooms: [room("cliff"), room("beach")],
      exits: [exit("cliff", "down", "beach")],
      start: "cliff",
    };
    const [line] = layout(map).lines;
    assert.strictEqual(line.back, null);
    assert.deepStrictEqual(line.to, { room: "beach", direction: "up" });
  });

  it("places a room only a way into another leads from", () => {
    const map: GameMap = {
      rooms: [room("hall"), room("cellar")],
      exits: [exit("cellar", "up", "hall")],
      start: "hall",
    };
    assert.deepStrictEqual(at(map, "hall"), [0, 0]);
    assert.deepStrictEqual(
      at(map, "cellar"),
      [1, -1].map((n) => -n),
      "beside, the other way",
    );
  });

  it("moves a room that would land where one is to the nearest free place", () => {
    // Two rooms both want the place northeast of the start.
    const map: GameMap = {
      rooms: ["a", "b", "c", "d", "e"].map((n) => room(n)),
      exits: [
        exit("a", "north", "b"),
        exit("a", "east", "c"),
        exit("c", "north", "d"),
        exit("b", "east", "e"),
      ],
      start: "a",
    };
    const { rooms, lines } = layout(map);
    const places = rooms.map((r) => `${r.x},${r.y}`);
    assert.strictEqual(
      new Set(places).size,
      rooms.length,
      `two rooms in one place: ${places}`,
    );
    assert.ok(
      lines.some((l) => !l.straight),
      "one line is not where its direction says",
    );
  });

  it("lays out apart the rooms no exit reaches", () => {
    const map: GameMap = {
      rooms: [
        room("a"),
        room("b"),
        room("island"),
        room("libraryRoom", 0, true),
      ],
      exits: [exit("a", "east", "b")],
      start: "a",
    };
    const [ix] = at(map, "island");
    assert.ok(ix >= 3, `the island is at ${ix}`);
    const [lx] = at(map, "libraryRoom");
    assert.ok(lx > ix, "a library's room after the game's");
  });

  it("draws exits that lead nowhere known as stubs", () => {
    const map: GameMap = {
      rooms: [room("hall")],
      exits: [
        {
          ...exit("hall", "west", null, "refused"),
          text: "The wall is solid.",
        },
        exit("hall", "east", null, "decided"),
        exit("hall", "north", null, "door", "brokenDoor"),
      ],
      start: "hall",
    };
    const { lines, stubs } = layout(map);
    assert.deepStrictEqual(lines, []);
    assert.deepStrictEqual(
      stubs.map((s) => s.exit.kind),
      ["refused", "decided", "door"],
    );
  });

  // Calder Ridge's shape: a ground floor, and a basement down from its lobby.
  const ridge: GameMap = {
    rooms: [
      "road",
      "fence",
      "pool",
      "hangar",
      "guard",
      "lobby",
      "records",
      "corridor",
      "lab",
      "cold",
    ].map((n) => room(n)),
    exits: [
      exit("road", "east", "fence"),
      exit("fence", "west", "road"),
      exit("fence", "north", "pool"),
      exit("pool", "north", "hangar"),
      exit("pool", "east", "guard"),
      exit("guard", "north", "lobby"),
      exit("lobby", "west", "records"),
      exit("records", "east", "lobby"),
      exit("lobby", "down", "corridor", "door", "hatch"),
      exit("corridor", "up", "lobby", "door", "hatch"),
      exit("corridor", "west", "lab"),
      exit("corridor", "east", "cold"),
    ],
    start: "road",
  };

  it("keeps a floor of rooms apart, joined to the rest by a mark at each end", () => {
    const laid = layout(ridge);
    const floor = (name: string) =>
      laid.rooms.find((r) => r.name === name)!.floor;
    assert.strictEqual(floor("lobby"), floor("road"));
    assert.notStrictEqual(floor("corridor"), floor("lobby"));
    assert.strictEqual(floor("lab"), floor("corridor"));
    // No line between the floors: a mark at each end, down and up.
    assert.ok(
      !laid.lines.some(
        (l) =>
          [l.from.room, l.to.room].includes("corridor") &&
          [l.from.room, l.to.room].includes("lobby"),
      ),
    );
    assert.deepStrictEqual(
      laid.portals
        .map((p) => `${p.exit.from} ${p.exit.direction} ${p.exit.to}`)
        .sort(),
      ["corridor up lobby", "lobby down corridor"],
    );
    // The basement is to the right of the ground floor, level with the lobby.
    const [lx, ly] = at(ridge, "lobby");
    const [cx, cy] = at(ridge, "corridor");
    const groundX = Math.max(
      ...laid.rooms.filter((r) => r.floor === floor("road")).map((r) => r.x),
    );
    assert.ok(cx > groundX, "beside the ground floor");
    assert.strictEqual(cy, ly);
    void lx;
  });

  it("puts a room pushed out of its place where its line passes no other room", () => {
    // The records office is west of the lobby, where the hangar is.
    const [rx, ry] = at(ridge, "records");
    const [lx, ly] = at(ridge, "lobby");
    const [hx, hy] = at(ridge, "hangar");
    assert.deepStrictEqual([hx, hy], [lx - 1, ly], "the hangar has the place");
    const steps = Math.max(Math.abs(rx - lx), Math.abs(ry - ly));
    for (let i = 1; i < steps; i++) {
      const x = lx + ((rx - lx) * i) / steps;
      const y = ly + ((ry - ly) * i) / steps;
      assert.ok(
        !(x === hx && y === hy),
        `the line from the lobby to (${rx}, ${ry}) passes the hangar`,
      );
    }
  });

  it("knows the room a place in a source is in", () => {
    assert.strictEqual(
      roomAt(lighthouse, "file:///g/start.hxn", 50),
      "lighthouseBase",
    );
    assert.strictEqual(
      roomAt(lighthouse, "file:///g/start.hxn", 81),
      "lampRoom",
    );
    assert.strictEqual(roomAt(lighthouse, "file:///g/start.hxn", 3), undefined);
    assert.strictEqual(
      roomAt(lighthouse, "file:///g/other.hxn", 50),
      undefined,
    );
  });
});
