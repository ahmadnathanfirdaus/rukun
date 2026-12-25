import { UiState, ViewModel, mutableStateOf } from "compose-typescript";
import type { NewStory, StoryTray, UserSummary } from "rukun-contract";
import { withSeen, type StoryRepository } from "../../../domain/posts/story.ts";
import type { Notify } from "../store/notices.ts";

/** Stories of the viewer and their friends. Lives as long as the tab, next to the home feed. */
export class StoriesViewModel extends ViewModel {
  readonly trays = mutableStateOf<UiState<StoryTray[]>>(UiState.loading);

  constructor(private readonly repository: StoryRepository, private readonly notify: Notify) {
    super();
  }

  /** Runs on every visit of the home page. Stories already shown stay visible meanwhile. */
  load(): void {
    if (this.trays.value.status === "error") this.trays.value = UiState.loading;
    this.viewModelScope.launch(async (signal) => {
      try {
        const trays = await this.repository.trays(signal);
        if (!signal.aborted) this.trays.value = UiState.success(trays.filter((t) => t.stories.length));
      } catch (error) {
        if (!signal.aborted && this.trays.value.status !== "success") this.trays.value = UiState.error(error);
      }
    });
  }

  /** Not worth an error message: at worst the ring around the picture comes back later. */
  markSeen(storyId: number): void {
    const tray = this.list.find((t) => t.stories.some((s) => s.id === storyId && !s.isSeen));
    if (!tray) return;
    this.change((trays) => trays.map((t) => (t === tray ? withSeen(t, storyId) : t)));
    this.repository.markSeen(storyId).catch(() => {});
  }

  /** Rejects when the server refuses, so the open dialog can say so. */
  async create(story: NewStory, author: UserSummary): Promise<void> {
    const created = await this.repository.create(story);
    this.change((trays) => {
      const own = trays.find((t) => t.author.id === author.id);
      const stories = [...(own?.stories ?? []), created];
      return [{ author, stories, allSeen: stories.every((s) => s.isSeen) }, ...trays.filter((t) => t !== own)];
    });
    this.notify("notice_story_added");
  }

  async remove(storyId: number): Promise<void> {
    try {
      await this.repository.remove(storyId);
      this.change((trays) =>
        trays.map((t) => ({ ...t, stories: t.stories.filter((s) => s.id !== storyId) })).filter((t) => t.stories.length));
    } catch {
      this.notify("action_failed");
    }
  }

  private get list(): StoryTray[] {
    return this.trays.value.status === "success" ? this.trays.value.data : [];
  }
  private change(change: (trays: StoryTray[]) => StoryTray[]): void {
    this.trays.value = UiState.success(change(this.list));
  }
}
