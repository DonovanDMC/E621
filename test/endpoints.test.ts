import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";

import E621 from "../dist/lib/index.js";
import { Artist, ModAction, PostDeletion, PostVersion, SavedSearch, TagAutocomplete, TagSubscription, UploadURLRule, WrappedReport } from "../dist/lib/models/index.js";

type Handler = (request: Request) => Response;
let routes: Array<[method: string, path: string, handler: Handler]>;
let calls: Array<string>;
const originalFetch = globalThis.fetch;

before(() => {
    globalThis.fetch = ((input: Request) => {
        const { pathname } = new URL(input.url);
        calls.push(`${input.method} ${pathname}`);
        const route = routes.find(([method, path]) => method === input.method && path === pathname);
        assert.ok(route, `unexpected request: ${input.method} ${pathname}`);
        return Promise.resolve(route[2](input));
    }) as typeof fetch;
});

after(() => {
    globalThis.fetch = originalFetch;
});

beforeEach(() => {
    routes = [];
    calls = [];
});

function json(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function upload(status: string, extra: Record<string, unknown> = {}): Record<string, unknown> {
    return { id: 5, status, post_id: null, error_message: null, duplicate_post_id: null, ...extra };
}

const post = { id: 10, tags: ["tag1"] };

describe("response status codes", () => {
    it("post versions search reads the 200 array", async () => {
        const e621 = new E621();
        routes.push(["GET", "/post_versions.json", () => json([{ id: 1, post_id: 2 }])]);
        const versions = await e621.postVersions.search();
        assert.equal(versions.length, 1);
        assert.ok(versions[0] instanceof PostVersion);
    });

    it("redirecting endpoints return the location", async () => {
        const e621 = new E621();
        routes.push(["POST", "/tag_alias_request.json", () => new Response(null, { status: 302, headers: { Location: "https://e621.net/forum_topics/1" } })]);
        assert.equal(await e621.tagAliases.create({ antecedent_name: "a", consequent_name: "b", reason: "c" } as never), "https://e621.net/forum_topics/1");
    });
});

describe("uploads", () => {
    it("returns the post right away when the upload finished inline", async () => {
        const e621 = new E621();
        routes.push(
            ["POST", "/uploads.json", () => json({ success: true, location: "/posts/10", post_id: 10, upload_id: 5 })],
            ["GET", "/posts/10.json", () => json(post)],
        );
        const result = await e621.uploads.create({ direct_url: "https://example.com/a.png", tag_string: "a", rating: "s" } as never);
        assert.equal(result.id, 10);
        assert.deepEqual(calls, ["POST /uploads.json", "GET /posts/10.json"]);
    });

    it("waits for asynchronous processing before getting the post", async () => {
        const e621 = new E621();
        const statuses = [upload("queued"), upload("processing"), upload("completed", { post_id: 10 })];
        routes.push(
            ["POST", "/uploads.json", () => json({ success: true, location: "/uploads/5", upload_id: 5 })],
            ["GET", "/uploads/5.json", () => json(statuses.shift())],
            ["GET", "/posts/10.json", () => json(post)],
        );
        const result = await e621.uploads.create({ direct_url: "https://example.com/a.png", tag_string: "a", rating: "s" } as never, { interval: 0 });
        assert.equal(result.id, 10);
        assert.equal(calls.filter(call => call === "GET /uploads/5.json").length, 3);
    });

    it("throws when processing fails", async () => {
        const e621 = new E621();
        routes.push(["GET", "/uploads/5.json", () => json(upload("failed", { error_message: "bad file" }))]);
        await assert.rejects(() => e621.uploads.wait(5, { interval: 0 }), /failed: bad file/);
    });

    it("throws when the upload is a duplicate", async () => {
        const e621 = new E621();
        routes.push(["GET", "/uploads/5.json", () => json(upload("duplicate: 3", { duplicate_post_id: 3 }))]);
        await assert.rejects(() => e621.uploads.wait(5, { interval: 0 }), /duplicate of post #3/);
    });

    it("gives up after the timeout", async () => {
        const e621 = new E621();
        routes.push(["GET", "/uploads/5.json", () => json(upload("processing"))]);
        await assert.rejects(() => e621.uploads.wait(5, { interval: 0.01, timeout: 0.05 }), /did not finish processing in time/);
    });
});

describe("saved searches and tag subscriptions", () => {
    it("lists saved searches as models", async () => {
        const e621 = new E621();
        routes.push(["GET", "/saved_searches.json", () => json([{ id: 1, query: "fox", name: null, is_tracked: true, is_subscription: false }])]);
        const searches = await e621.savedSearches.list();
        assert.ok(searches[0] instanceof SavedSearch);
    });

    it("sends tags space separated and wraps added subscriptions", async () => {
        const e621 = new E621();
        let body = "";
        routes.push(["POST", "/tag_subscriptions.json", (request) => {
            void request.text().then((text) => {
                body = text;
            });
            return json({ added: [{ id: 1, tag_id: 2, tag_name: "fox", category: 5 }], skipped: [{ name: "nope", reason: "does not exist" }] });
        }]);
        const result = await e621.tagSubscriptions.create(["fox", "nope"]);
        assert.ok(result.added[0] instanceof TagSubscription);
        assert.equal(result.skipped[0]?.reason, "does not exist");
        assert.equal(new URLSearchParams(body).get("tag_names"), "fox nope");
    });
});

describe("mod actions", () => {
    it("keeps the action's values and narrows with is()", async () => {
        const e621 = new E621();
        routes.push(["GET", "/mod_actions/1.json", () => json({ id: 1, creator_id: 2, created_at: "", updated_at: "", action: "artist_delete", values: { artist_id: 3, artist_name: "foo" } })]);
        const modAction = await e621.modActions.get(1);
        assert.ok(modAction instanceof ModAction);
        assert.equal(modAction.is("pool_delete"), false);
        assert.ok(modAction.is("artist_delete"));
        assert.equal(modAction.values.artist_name, "foo");
        assert.equal(modAction.values.artist_id, 3);
    });
});

describe("artists", () => {
    it("getByName looks up by name and keeps domains and urls", async () => {
        const e621 = new E621();
        let name: string | null = null;
        routes.push(["GET", "/artists/show_or_new.json", (request) => {
            name = new URL(request.url).searchParams.get("name");
            return json({ id: 1, name: "123", domains: [["e621.net", 1]], urls: [{ id: 2, url: "https://e621.net" }] });
        }]);
        const artist = await e621.artists.getByName("123");
        assert.equal(name, "123");
        assert.ok(artist instanceof Artist);
        assert.deepEqual(artist.domains, [["e621.net", 1]]);
        assert.equal(artist.urls.length, 1);
    });

    it("getByName returns null on 404", async () => {
        const e621 = new E621();
        routes.push(["GET", "/artists/show_or_new.json", () => json({ success: false, reason: "not found" }, 404)]);
        assert.equal(await e621.artists.getByName("missing"), null);
    });
});

describe("upload url rules", () => {
    it("search returns UploadURLRule instances", async () => {
        const e621 = new E621();
        let handling: string | null = null;
        routes.push(["GET", "/upload_url_rules.json", (request) => {
            handling = new URL(request.url).searchParams.get("search[handling]");
            return json([{ id: 1, label: "a", pattern: "b", handling: "block" }]);
        }]);
        const rules = await e621.uploadUrlRules.search({ handling: "block" });
        assert.equal(handling, "block");
        assert.equal(rules.length, 1);
        assert.ok(rules[0] instanceof UploadURLRule);
    });

    it("check passes the url and returns the result", async () => {
        const e621 = new E621();
        let url: string | null = null;
        routes.push(["GET", "/upload_url_rules/check.json", (request) => {
            url = new URL(request.url).searchParams.get("url");
            return json({ match: true, handling: "recommend", suggested_url: "https://example.com/b" });
        }]);
        const result = await e621.uploadUrlRules.check("https://example.com/a");
        assert.equal(url, "https://example.com/a");
        assert.equal(result.match, true);
        assert.equal(result.suggested_url, "https://example.com/b");
    });
});

describe("post deletions", () => {
    it("search returns PostDeletion instances", async () => {
        const e621 = new E621();
        let undeleted: string | null = null;
        routes.push(["GET", "/post_deletions.json", (request) => {
            undeleted = new URL(request.url).searchParams.get("search[is_undeleted]");
            return json([{ id: 1, post_id: 2, deleter_id: 3, reason: "a", is_undeleted: false }]);
        }]);
        const deletions = await e621.postDeletions.search({ is_undeleted: "false" });
        assert.equal(undeleted, "false");
        assert.equal(deletions.length, 1);
        assert.ok(deletions[0] instanceof PostDeletion);
    });

    it("get returns null on 404", async () => {
        const e621 = new E621();
        routes.push(["GET", "/post_deletions/1.json", () => json({ success: false, reason: "not found" }, 404)]);
        assert.equal(await e621.postDeletions.get(1), null);
    });
});

describe("tags", () => {
    it("autocomplete sends name_matches and returns TagAutocomplete instances", async () => {
        const e621 = new E621();
        let name: string | null = null;
        routes.push(["GET", "/tags/autocomplete.json", (request) => {
            name = new URL(request.url).searchParams.get("search[name_matches]");
            return json([{ id: 1, name: "fox", post_count: 10, category: 5, antecedent_name: null }]);
        }]);
        const tags = await e621.tags.autocomplete("fox");
        assert.equal(name, "fox");
        assert.equal(tags.length, 1);
        assert.ok(tags[0] instanceof TagAutocomplete);
    });
});

describe("dmails", () => {
    it("bulkDelete sends the ids comma separated", async () => {
        const e621 = new E621();
        let sent: Request | null = null;
        routes.push(["PUT", "/dmails/bulk_delete.json", (request) => {
            sent = request;
            return json({ deleted: 2 });
        }]);
        const result = await e621.dmails.bulkDelete([1, 2]);
        assert.equal(result.deleted, 2);
        assert.equal(new URLSearchParams(await sent!.text()).get("ids"), "1,2");
    });
});

describe("tag alias requests", () => {
    it("check sends both names", async () => {
        const e621 = new E621();
        let query: URLSearchParams | null = null;
        routes.push(["GET", "/tag_alias_request/check.json", (request) => {
            query = new URL(request.url).searchParams;
            return json({ antecedent_name: "a", consequent_name: "b", antecedent: null, consequent: null, errors: [], warnings: [], related: [] });
        }]);
        const result = await e621.tagAliases.check("a", "b");
        assert.equal(result.antecedent_name, "a");
        assert.equal(query!.get("antecedent_name"), "a");
        assert.equal(query!.get("consequent_name"), "b");
    });
});

describe("wrapped reports", () => {
    it("returns a WrappedReport when it's ready", async () => {
        const e621 = new E621();
        routes.push(["GET", "/wrapped/2025.json", () => json({ schema_version: 1, year: 2025, final: true })]);
        assert.ok(await e621.wrappedReports.get(2025) instanceof WrappedReport);
    });

    it("returns the pending status while it's being built", async () => {
        const e621 = new E621();
        routes.push(["GET", "/wrapped/2025.json", () => json({ status: "pending", retry_after: 30 }, 202)]);
        assert.deepEqual(await e621.wrappedReports.get(2025), { status: "pending", retry_after: 30 });
    });
});
