//! A game's world, as a map draws it (`hexicon/map`): its rooms, and the
//! ways out of each, from what [`document`] reads, so that the map is the
//! game the editor has.
//!
//! A room is an object built on `Room`, however far down. Its exits are
//! the direction properties it has, or a class of the game's own gives it
//! (not a library's: Hexad's `Room` says of every direction only that it
//! is none). An exit is told by its value: a room; a door, or another
//! connector with an other side, which leads to the room its other side is
//! in; another connector, which leads to whichever of its two rooms the
//! exit is not from, or to its destination; a string, which is what the
//! player is told, and refuses; or code, which decides as the game runs. A
//! symmetric connector (`SymConnector`, `SymDoor`) gives the room it leads
//! to the way back, as Hexad does when the game starts.
//!
//! [`document`]: hexicon_compiler::document

use std::collections::{HashMap, HashSet};

use hexicon_compiler::{DocObject, DocPlace, Documented};

use crate::defs::{chain_of, objects_of};
use crate::outline::anonymous_name;

/// The directions, by their properties' names, in the order a map lists
/// them.
pub(crate) const DIRECTIONS: [&str; 16] = [
    "north",
    "northeast",
    "east",
    "southeast",
    "south",
    "southwest",
    "west",
    "northwest",
    "up",
    "down",
    "in",
    "out",
    "port",
    "starboard",
    "fore",
    "aft",
];

/// A room.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) struct Room {
    /// Its object's name, or for one with none, as the outline calls it.
    pub(crate) name: String,
    /// Its title: its `roomTitle`, its first single-quoted value, or its
    /// name.
    pub(crate) title: String,
    /// Where it is declared, and the name to find on that line.
    pub(crate) place: DocPlace,
    pub(crate) written: String,
    /// The regions it is in, by their names.
    pub(crate) regions: Vec<String>,
    /// It is a library's.
    pub(crate) library: bool,
}

/// A way out of a room.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) struct Exit {
    pub(crate) from: String,
    pub(crate) direction: &'static str,
    pub(crate) to: Option<String>,
    /// The door or connector it goes through.
    pub(crate) via: Option<String>,
    /// `room`, `door`, `connector`, `refused`, or `decided`.
    pub(crate) kind: &'static str,
    /// What the player is told, for one that refuses.
    pub(crate) text: Option<String>,
    /// Where it is written, and the word to find on that line.
    pub(crate) place: DocPlace,
    pub(crate) written: String,
}

/// A game's map.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub(crate) struct Map {
    pub(crate) rooms: Vec<Room>,
    pub(crate) exits: Vec<Exit>,
    /// The room the player starts in.
    pub(crate) start: Option<String>,
}

/// The map of what `documented` says a game is.
pub(crate) fn map(documented: &Documented) -> Map {
    let objects = objects_of(documented);
    let is_a = |object: &DocObject, class: &str| {
        chain_of(&objects, object)
            .iter()
            .any(|o| o.name == class && o.is_class)
    };
    let all = || documented.objects.iter().chain(&documented.anonymous);
    let name_of = |object: &DocObject| {
        if object.name.is_empty() {
            anonymous_name(object)
        } else {
            object.name.clone()
        }
    };
    let rooms: Vec<&DocObject> = all().filter(|o| !o.is_class && is_a(o, "Room")).collect();
    let is_room = |name: &str| {
        objects
            .get(name)
            .is_some_and(|o| !o.is_class && is_a(o, "Room"))
    };

    // Where an object is, followed outward to a room.
    let room_of = |name: &str| -> Option<String> {
        let mut at = name.to_owned();
        for _ in 0..32 {
            if is_room(&at) {
                return Some(at);
            }
            at = objects.get(at.as_str())?.value("location")?.to_owned();
        }
        None
    };
    // A door's other side: its own, or the door whose other side it is.
    let other_side = |door: &DocObject| -> Option<String> {
        if let Some(side) = door.value("otherSide").filter(|v| *v != "nil") {
            return Some(side.to_owned());
        }
        all()
            .find(|o| !o.name.is_empty() && o.value("otherSide") == Some(door.name.as_str()))
            .map(|o| o.name.clone())
    };

    let mut map = Map::default();
    let mut reached: Vec<String> = Vec::new();
    for room in rooms.iter().filter(|r| !r.from_library) {
        let from = name_of(room);
        // The room, and the classes of the game's own it is built on.
        let own: Vec<&DocObject> = chain_of(&objects, room)
            .into_iter()
            .filter(|o| !o.from_library)
            .collect();
        for direction in DIRECTIONS {
            let Some(giver) = own.iter().find(|o| {
                o.value(direction).is_some() || o.members.iter().any(|m| m.name == direction)
            }) else {
                continue;
            };
            let value = giver.value(direction);
            if value == Some("nil") {
                continue;
            }
            let place = giver
                .members
                .iter()
                .find(|m| m.name == direction)
                .map_or_else(|| giver.place.clone(), |m| m.place.clone());
            let mut exit = Exit {
                from: from.clone(),
                direction,
                to: None,
                via: None,
                kind: "decided",
                text: None,
                place,
                written: direction.to_owned(),
            };
            match value {
                Some(text) if text.starts_with(['\'', '"']) => {
                    exit.kind = "refused";
                    exit.text = Some(unquoted(text));
                }
                Some(name) if is_room(name) => {
                    exit.kind = "room";
                    exit.to = Some(name.to_owned());
                }
                Some(name) => match objects.get(name) {
                    Some(target) if is_a(target, "TravelConnector") => {
                        exit.via = Some(name.to_owned());
                        let is_door = is_a(target, "Door");
                        connect(
                            &mut exit,
                            target,
                            is_door,
                            &from,
                            &other_side,
                            &room_of,
                            &is_room,
                        );
                    }
                    // Something that is no room or connector: worked out
                    // as the game runs.
                    _ => {}
                },
                // Code, or a value not written out whole.
                None => {}
            }
            if let Some(to) = &exit.to {
                reached.push(to.clone());
            }
            map.exits.push(exit);
        }
    }

    // A symmetric connector (`SymConnector`, `SymDoor`) gives the room it
    // leads to the way back, as Hexad does when the game starts, unless
    // that room has a way that way, or through it, already.
    let mut back: Vec<Exit> = Vec::new();
    for exit in &map.exits {
        let (Some(via), Some(to)) = (&exit.via, &exit.to) else {
            continue;
        };
        let Some(connector) = objects.get(via.as_str()) else {
            continue;
        };
        if !(is_a(connector, "SymConnector") || is_a(connector, "SymDoor")) {
            continue;
        }
        let Some(direction) = opposite(exit.direction) else {
            continue;
        };
        let has =
            map.exits.iter().chain(&back).any(|e| {
                e.from == *to && (e.direction == direction || e.via.as_deref() == Some(via))
            });
        if !has && objects.get(to.as_str()).is_some_and(|r| !r.from_library) {
            back.push(Exit {
                from: to.clone(),
                direction,
                to: Some(exit.from.clone()),
                via: Some(via.clone()),
                kind: exit.kind,
                text: None,
                place: connector.place.clone(),
                written: connector.name.clone(),
            });
        }
    }
    map.exits.extend(back);

    // The rooms: the game's own, and those of its libraries it leads to.
    let reached: HashSet<String> = reached.into_iter().collect();
    for room in rooms {
        let name = name_of(room);
        if room.from_library && !reached.contains(&name) {
            continue;
        }
        let title = room
            .value("roomTitle")
            .or_else(|| {
                room.values
                    .iter()
                    .map(|(_, v)| v.as_str())
                    .find(|v| v.starts_with('\''))
            })
            .map_or_else(|| name.clone(), unquoted);
        map.rooms.push(Room {
            regions: regions_of(documented, room),
            written: room.name.clone(),
            title,
            name,
            place: room.place.clone(),
            library: room.from_library,
        });
    }

    // The room the player starts in.
    map.start = all()
        .filter(|o| !o.from_library)
        .find_map(|o| o.value("protagonist"))
        .and_then(room_of);
    map
}

/// Where an exit through a connector leads: through a door (or a
/// connector with an other side) to the room its other side is in;
/// through a two-sided connector to whichever of its rooms the exit is
/// not from; or to its destination.
#[allow(clippy::too_many_arguments)]
fn connect(
    exit: &mut Exit,
    target: &DocObject,
    is_door: bool,
    from: &str,
    other_side: &dyn Fn(&DocObject) -> Option<String>,
    room_of: &dyn Fn(&str) -> Option<String>,
    is_room: &dyn Fn(&str) -> bool,
) {
    if let Some(side) = other_side(target) {
        exit.kind = "door";
        exit.to = room_of(&side);
        return;
    }
    exit.kind = if is_door { "door" } else { "connector" };
    // Its two rooms, as `room1` and `room2`, or its `rooms`; or where it
    // leads.
    let listed = target.value("rooms").map(names_in).unwrap_or_default();
    let room1 = target.value("room1").or(listed.first().map(String::as_str));
    let room2 = target.value("room2").or(listed.get(1).map(String::as_str));
    exit.to = match (room1, room2) {
        (Some(room1), Some(room2)) => Some(if room1 == from { room2 } else { room1 }),
        _ => target.value("destination"),
    }
    .filter(|room| is_room(room))
    .map(str::to_owned);
}

/// The regions a room is in: those its `regions` lists, and those whose
/// `rooms` list it.
fn regions_of(documented: &Documented, room: &DocObject) -> Vec<String> {
    let mut regions: Vec<String> = room.value("regions").map(names_in).unwrap_or_default();
    if !room.name.is_empty() {
        for region in &documented.objects {
            let lists = region
                .value("rooms")
                .is_some_and(|rooms| names_in(rooms).contains(&room.name));
            if lists && !regions.contains(&region.name) {
                regions.push(region.name.clone());
            }
        }
    }
    regions
}

/// The names in a list as the source writes it: `[a, b]`.
fn names_in(list: &str) -> Vec<String> {
    list.trim()
        .strip_prefix('[')
        .and_then(|l| l.strip_suffix(']'))
        .map(|l| {
            l.split(',')
                .map(str::trim)
                .filter(|n| !n.is_empty() && !n.starts_with(['\'', '"']))
                .map(str::to_owned)
                .collect()
        })
        .unwrap_or_default()
}

/// A string's text, without its quotes.
fn unquoted(text: &str) -> String {
    let text = text.trim();
    for quote in ['\'', '"'] {
        if let Some(inner) = text.strip_prefix(quote).and_then(|t| t.strip_suffix(quote)) {
            return inner.to_owned();
        }
    }
    text.to_owned()
}

/// The way back.
fn opposite(direction: &'static str) -> Option<&'static str> {
    let pairs: HashMap<&str, &str> = [
        ("north", "south"),
        ("northeast", "southwest"),
        ("east", "west"),
        ("southeast", "northwest"),
        ("up", "down"),
        ("in", "out"),
        ("port", "starboard"),
        ("fore", "aft"),
    ]
    .into_iter()
    .flat_map(|(a, b)| [(a, b), (b, a)])
    .collect();
    pairs.get(direction).copied()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_list_s_names_a_string_and_a_direction_are_read() {
        assert_eq!(names_in("[harbor, town]"), ["harbor", "town"]);
        assert_eq!(names_in("[]"), Vec::<String>::new());
        assert_eq!(unquoted("\"The way is blocked. \""), "The way is blocked. ");
        assert_eq!(unquoted("'Rocky Shore'"), "Rocky Shore");
        assert_eq!(opposite("up"), Some("down"));
        assert_eq!(opposite("starboard"), Some("port"));
    }
}
