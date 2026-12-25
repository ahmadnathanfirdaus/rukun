import { createHttpClient } from "compose-typescript/network";
import { describe, expect, it, vi } from "vitest";
import { createPostApiRepository } from "../src/data/posts/post-api-repository.ts";
import { EMPTY_DRAFT, findProblem, toNewPost } from "../src/domain/posts/post-draft.ts";
import { foldText, splitText } from "../src/domain/posts/post-text.ts";
import { withReaction } from "../src/domain/posts/reaction.ts";

describe("withReaction", () => {
  it("adds, switches, and removes the reaction of the viewer", () => {
    const liked = withReaction({ total: 0, top: [], mine: null }, "like");
    expect(liked).toEqual({ total: 1, top: ["like"], mine: "like" });
    expect(withReaction(liked, "love")).toEqual({ total: 1, top: ["love"], mine: "love" });
    expect(withReaction(liked, null)).toEqual({ total: 0, top: [], mine: null });
  });
  it("keeps a kind that others may have used too, and shows at most three", () => {
    expect(withReaction({ total: 9, top: ["like", "love"], mine: "love" }, null)).toEqual({ total: 8, top: ["like", "love"], mine: null });
    expect(withReaction({ total: 9, top: ["like", "love", "wow"], mine: null }, "sad").top).toEqual(["like", "love", "wow"]);
  });
});

describe("post text", () => {
  it("finds addresses and hashtags, and leaves punctuation in the sentence", () => {
    expect(splitText("See https://example.org/a#b. Fun #holiday_2026!")).toEqual([
      { kind: "text", text: "See " }, { kind: "link", text: "https://example.org/a#b" }, { kind: "text", text: ". Fun " },
      { kind: "hashtag", text: "#holiday_2026" }, { kind: "text", text: "!" },
    ]);
  });
  it("folds long text between words, and text with many lines", () => {
    expect(foldText("short")).toBeNull();
    const folded = foldText("word ".repeat(200))!;
    expect(folded.length).toBeLessThan(421);
    expect(folded.endsWith("word")).toBe(true);
    expect(foldText("a\n".repeat(20))!.split("\n")).toHaveLength(7);
  });
});

describe("post draft", () => {
  it("needs text or photos, and waits for uploads", () => {
    expect(findProblem(EMPTY_DRAFT, [])).toBe("empty");
    expect(findProblem(EMPTY_DRAFT, [{ mediaId: 4 }])).toBeNull();
    expect(findProblem({ ...EMPTY_DRAFT, text: "a" }, [{ mediaId: null }])).toBe("uploading");
    expect(findProblem({ ...EMPTY_DRAFT, text: "a".repeat(5001) }, [])).toBe("too_long");
  });
  it("only keeps the background for short text without photos", () => {
    const draft = { ...EMPTY_DRAFT, text: "Hello", background: "ocean" as const };
    expect(toNewPost(draft, []).background).toBe("ocean");
    expect(toNewPost(draft, [1]).background).toBeNull();
    expect(toNewPost({ ...draft, text: "a".repeat(200) }, []).background).toBeNull();
  });
});

describe("post repository", () => {
  const create = (status: number, body: unknown = {}) => {
    const fetch = vi.fn(async (_url: string, _init: RequestInit) => Response.json(body, { status }));
    return { fetch, repository: createPostApiRepository(createHttpClient({ baseUrl: "http://api.test", fetch, retries: 0 })) };
  };
  it("turns 404 into null, and other failures into errors", async () => {
    expect(await create(404).repository.find(1)).toBeNull();
    await expect(create(500).repository.find(1)).rejects.toThrow();
  });
  it("takes a reaction back with DELETE", async () => {
    const { fetch, repository } = create(200);
    await repository.react(7, "love");
    await repository.react(7, null);
    expect(fetch.mock.calls.map(([url, init]) => [init.method, url, init.body])).toEqual([
      ["PUT", "http://api.test/api/posts/7/reaction", '{"kind":"love"}'], ["DELETE", "http://api.test/api/posts/7/reaction", undefined],
    ]);
  });
});
