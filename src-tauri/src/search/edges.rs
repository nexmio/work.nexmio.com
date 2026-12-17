//! The connections between things in a vault: page to page, task to page, epic to the page it was
//! made for, a page to the plan it is part of. They are kept in the table `edges` of the search
//! index (`.vault/index.db`). The table is only a cache of what the pages say: it is built when a
//! page is indexed and can be deleted and built again without losing anything. The pages stay
//! the truth.
//!
//! A thing is a `(type, id)`: a `page` (its vault-relative path) or a `task` (`path#title`).
//! A connection goes from one thing to another and has a kind:
//!
//! | kind              | from → to                                        |
//! | ----------------- | ------------------------------------------------ |
//! | `links-to`        | page → a page its text links to                  |
//! | `part-of-plan`    | page → the plan (a page tagged `plan`) linking it |
//! | `made-from`       | epic → the page it was made for (`source:`)       |
//! | `in-epic`         | task → the epic page it is written in             |
//! | `in-page`         | task → the ordinary page it is written in         |
//! | `task-links-page` | task → the page its line links to                 |

use super::{AppResult, LinkResolver};
use crate::markdown::links::parse_wikilinks;
use crate::tasks::{self, epics};
use rusqlite::{params, Connection};

/// A thing a connection can start or end at.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Thing {
    /// `page` or `task`.
    pub kind: &'static str,
    pub id: String,
}

impl Thing {
    /// A page, by its vault-relative path.
    pub fn page(path: &str) -> Self {
        Self {
            kind: "page",
            id: path.to_string(),
        }
    }

    /// A task, by the page it is written in and its title.
    pub fn task(path: &str, title: &str) -> Self {
        Self {
            kind: "task",
            id: task_id(path, title),
        }
    }
}

/// The id of a task: the page it is in and its title.
pub fn task_id(path: &str, title: &str) -> String {
    format!("{path}#{title}")
}

/// One connection.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Edge {
    pub from: Thing,
    pub to: Thing,
    pub kind: &'static str,
}

fn edge(from: Thing, to: Thing, kind: &'static str) -> Edge {
    Edge { from, to, kind }
}

/// The connections a page makes: what its text links to, the plan it is, the page an epic was
/// made for, and where each of its tasks is and what it links to.
pub fn page_edges(
    resolver: &LinkResolver,
    path: &str,
    content: &str,
    tags: &[String],
) -> Vec<Edge> {
    let mut out = Vec::new();
    let is_plan = tags.iter().any(|t| t == "plan");
    for l in parse_wikilinks(content) {
        let Some(target) = resolver.resolve(&l.target) else {
            continue;
        };
        if target == path {
            continue;
        }
        if is_plan {
            out.push(edge(
                Thing::page(&target),
                Thing::page(path),
                "part-of-plan",
            ));
        }
        out.push(edge(Thing::page(path), Thing::page(&target), "links-to"));
    }
    let is_epic = epics::is_epic_path(path) || tags.iter().any(|t| t == epics::EPIC_TAG);
    if is_epic {
        let source = epics::read_epic(path, content).source;
        if let Some(target) = source.and_then(|s| resolver.resolve(&s)) {
            if target != path {
                out.push(edge(Thing::page(path), Thing::page(&target), "made-from"));
            }
        }
    }
    let has_box = content.contains("[ ]") || content.contains("[x]") || content.contains("[X]");
    if has_box {
        for task in tasks::parse(path, content) {
            let me = Thing::task(path, &task.title);
            let kind = if is_epic { "in-epic" } else { "in-page" };
            out.push(edge(me.clone(), Thing::page(path), kind));
            if let Some(target) = task.link.as_deref().and_then(|l| resolver.resolve(l)) {
                out.push(edge(me, Thing::page(&target), "task-links-page"));
            }
        }
    }
    out
}

/// Keeps the connections a page makes (`owner` is the page), after removing the old ones.
pub fn store(conn: &Connection, owner: &str, edges: &[Edge]) -> AppResult<()> {
    conn.execute("DELETE FROM edges WHERE owner = ?1", [owner])?;
    let mut stmt = conn.prepare_cached(
        "INSERT INTO edges (src_type, src, dst_type, dst, kind, owner) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
    )?;
    for e in edges {
        stmt.execute(params![
            e.from.kind,
            e.from.id,
            e.to.kind,
            e.to.id,
            e.kind,
            owner
        ])?;
    }
    Ok(())
}

/// Forgets the connections a page made.
pub fn forget(conn: &Connection, owner: &str) -> AppResult<()> {
    conn.execute("DELETE FROM edges WHERE owner = ?1", [owner])?;
    Ok(())
}

/// One connection of a thing, seen from the thing.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Related {
    pub kind: String,
    /// True when the thing is where it starts (`links-to` out), false when it ends here.
    pub outgoing: bool,
    pub other_type: String,
    pub other: String,
}

/// The things connected straight to this one, in both directions, at most `limit`.
pub fn connections(conn: &Connection, thing: &Thing, limit: usize) -> AppResult<Vec<Related>> {
    let mut stmt = conn.prepare(
        "SELECT kind, 1, dst_type, dst FROM edges WHERE src_type = ?1 AND src = ?2
         UNION
         SELECT kind, 0, src_type, src FROM edges WHERE dst_type = ?1 AND dst = ?2
         ORDER BY 1, 2 DESC, 4
         LIMIT ?3",
    )?;
    let rows = stmt.query_map(params![thing.kind, thing.id, limit as i64], |r| {
        Ok(Related {
            kind: r.get(0)?,
            outgoing: r.get::<_, i64>(1)? == 1,
            other_type: r.get(2)?,
            other: r.get(3)?,
        })
    })?;
    Ok(rows.filter_map(Result::ok).collect())
}

/// What can be reached from a thing in at most `depth` steps along connections in either
/// direction (a recursive query), nearest first, at most `limit`: `(type, id, steps)`.
pub fn reach(
    conn: &Connection,
    thing: &Thing,
    depth: u32,
    limit: usize,
) -> AppResult<Vec<(String, String, u32)>> {
    let mut stmt = conn.prepare(
        "WITH RECURSIVE walk(t, id, d) AS (
             SELECT ?1, ?2, 0
             UNION
             SELECT CASE WHEN e.src_type = w.t AND e.src = w.id THEN e.dst_type ELSE e.src_type END,
                    CASE WHEN e.src_type = w.t AND e.src = w.id THEN e.dst ELSE e.src END,
                    w.d + 1
             FROM walk w
             JOIN edges e ON (e.src_type = w.t AND e.src = w.id) OR (e.dst_type = w.t AND e.dst = w.id)
             WHERE w.d < ?3
         )
         SELECT t, id, MIN(d) FROM walk WHERE d > 0 GROUP BY t, id ORDER BY MIN(d), t, id LIMIT ?4",
    )?;
    let rows = stmt.query_map(params![thing.kind, thing.id, depth, limit as i64], |r| {
        Ok((r.get(0)?, r.get(1)?, r.get::<_, u32>(2)?))
    })?;
    Ok(rows
        .filter_map(Result::ok)
        .filter(|(t, id, _)| !(t == thing.kind && *id == thing.id))
        .collect())
}

/// The ids of the tasks that belong to a page: the ones whose line links to it, and the ones in
/// the epic that was made for it. The tasks written in the page itself are not counted (they are
/// on the page).
pub fn tasks_for_page(conn: &Connection, page: &str) -> AppResult<Vec<String>> {
    let mut stmt = conn.prepare(
        "SELECT src FROM edges WHERE kind = 'task-links-page' AND dst = ?1
         UNION
         SELECT t.src FROM edges m
         JOIN edges t ON t.kind = 'in-epic' AND t.dst = m.src
         WHERE m.kind = 'made-from' AND m.dst = ?1
         ORDER BY 1",
    )?;
    let rows = stmt.query_map([page], |r| r.get::<_, String>(0))?;
    Ok(rows.filter_map(Result::ok).collect())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::search::{index_note, open_memory};

    fn resolver(files: &[&str]) -> LinkResolver {
        LinkResolver::new(&files.iter().map(|f| (*f).to_string()).collect::<Vec<_>>())
    }

    const EPIC: &str = "---\ntags: [epic]\nsource: \"[[IT/VPN guide]]\"\n---\n# VPN guide\n\n- [ ] Test the client made:2026-12-01\n- [ ] Write the policy [[Security/Policy]] made:2026-12-01\n";

    fn index(files: &[&str], notes: &[(&str, &str)]) -> Connection {
        let conn = open_memory().unwrap();
        let r = resolver(files);
        for (p, c) in notes {
            index_note(&conn, &r, p, c, 1).unwrap();
        }
        conn
    }

    const FILES: &[&str] = &[
        "IT/VPN guide.md",
        "Security/Policy.md",
        "Tasks/VPN guide.md",
        "Plans/Rollout.md",
    ];

    #[test]
    fn a_page_links_a_plan_and_an_epic_make_connections() {
        let conn = index(
            FILES,
            &[
                (
                    "IT/VPN guide.md",
                    "# VPN guide\n\nSee [[Security/Policy]].\n",
                ),
                ("Security/Policy.md", "# Policy\n"),
                ("Tasks/VPN guide.md", EPIC),
                (
                    "Plans/Rollout.md",
                    "---\ntags: [plan]\n---\n# Rollout\n\n- Roll out [[IT/VPN guide]]\n",
                ),
            ],
        );
        let got = connections(&conn, &Thing::page("IT/VPN guide.md"), 50).unwrap();
        let has = |kind: &str, out: bool, other: &str| {
            got.iter()
                .any(|c| c.kind == kind && c.outgoing == out && c.other == other)
        };
        assert!(has("links-to", true, "Security/Policy.md"));
        assert!(has("made-from", false, "Tasks/VPN guide.md"));
        assert!(has("part-of-plan", true, "Plans/Rollout.md"));
        assert!(has("links-to", false, "Plans/Rollout.md"));
    }

    #[test]
    fn the_tasks_of_a_page_are_the_ones_that_link_to_it_and_the_ones_of_its_epic() {
        let conn = index(
            FILES,
            &[
                ("IT/VPN guide.md", "# VPN guide\n"),
                ("Security/Policy.md", "# Policy\n"),
                ("Tasks/VPN guide.md", EPIC),
            ],
        );
        let of_guide = tasks_for_page(&conn, "IT/VPN guide.md").unwrap();
        assert_eq!(
            of_guide,
            vec![
                "Tasks/VPN guide.md#Test the client".to_string(),
                "Tasks/VPN guide.md#Write the policy".to_string()
            ]
        );
        let of_policy = tasks_for_page(&conn, "Security/Policy.md").unwrap();
        assert_eq!(
            of_policy,
            vec!["Tasks/VPN guide.md#Write the policy".to_string()]
        );
        assert!(tasks_for_page(&conn, "Plans/Rollout.md")
            .unwrap()
            .is_empty());
    }

    #[test]
    fn reindexing_a_page_replaces_its_connections_and_removing_it_forgets_them() {
        let conn = index(
            FILES,
            &[
                ("IT/VPN guide.md", "[[Security/Policy]]"),
                ("Security/Policy.md", "# P"),
            ],
        );
        assert_eq!(
            connections(&conn, &Thing::page("IT/VPN guide.md"), 10)
                .unwrap()
                .len(),
            1
        );
        index_note(&conn, &resolver(FILES), "IT/VPN guide.md", "no links", 2).unwrap();
        assert!(connections(&conn, &Thing::page("IT/VPN guide.md"), 10)
            .unwrap()
            .is_empty());
        index_note(
            &conn,
            &resolver(FILES),
            "IT/VPN guide.md",
            "[[Security/Policy]]",
            3,
        )
        .unwrap();
        crate::search::remove_note(&conn, "IT/VPN guide.md").unwrap();
        assert!(connections(&conn, &Thing::page("Security/Policy.md"), 10)
            .unwrap()
            .is_empty());
    }

    #[test]
    fn reach_follows_connections_in_both_directions_nearest_first() {
        let conn = index(
            FILES,
            &[
                ("IT/VPN guide.md", "# VPN guide\n"),
                ("Security/Policy.md", "# Policy\n"),
                ("Tasks/VPN guide.md", EPIC),
            ],
        );
        let near = reach(&conn, &Thing::page("Security/Policy.md"), 1, 20).unwrap();
        let ids: Vec<&str> = near.iter().map(|(_, id, _)| id.as_str()).collect();
        assert_eq!(
            ids,
            vec!["Tasks/VPN guide.md", "Tasks/VPN guide.md#Write the policy"]
        );
        assert!(near.iter().all(|(_, _, d)| *d == 1));
        let two = reach(&conn, &Thing::page("Security/Policy.md"), 2, 20).unwrap();
        assert!(two
            .iter()
            .any(|(t, id, d)| t == "page" && id == "IT/VPN guide.md" && *d == 2));
        assert!(!two.iter().any(|(_, id, _)| id == "Security/Policy.md"));
    }

    #[test]
    fn an_ordinary_page_has_its_tasks_in_page_not_in_epic() {
        let conn = index(FILES, &[("IT/VPN guide.md", "# G\n\n- [ ] Do it\n")]);
        let got = connections(&conn, &Thing::task("IT/VPN guide.md", "Do it"), 10).unwrap();
        assert_eq!(got.len(), 1);
        assert_eq!(got[0].kind, "in-page");
    }

    #[test]
    fn an_index_made_before_the_connections_is_built_again() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("index.db");
        {
            let old = Connection::open(&path).unwrap();
            old.execute_batch("CREATE TABLE notes (path TEXT); PRAGMA user_version = 1;")
                .unwrap();
        }
        let conn = crate::search::open_index(&path).unwrap();
        conn.query_row("SELECT count(*) FROM edges", [], |r| r.get::<_, i64>(0))
            .unwrap();
    }
}
