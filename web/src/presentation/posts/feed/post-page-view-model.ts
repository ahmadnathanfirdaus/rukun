import { UiState, ViewModel, mutableStateOf } from "compose-typescript";
import type { PostRepository } from "../../../domain/posts/post.ts";
import type { PostEntry } from "../store/post-entry.ts";
import type { PostStore } from "../store/post-store.ts";

/** One post on its own page. null means it does not exist or may not be seen. */
export class PostPageViewModel extends ViewModel {
  readonly entry = mutableStateOf<UiState<PostEntry | null>>(UiState.loading);

  constructor(private readonly id: number, private readonly posts: PostRepository, private readonly store: PostStore) {
    super();
    // A post opened from a feed is shown right away and refreshed behind the scenes.
    const known = store.find(id);
    if (known) this.entry.value = UiState.success(known);
    this.load();
  }

  load(): void {
    if (!Number.isSafeInteger(this.id) || this.id <= 0) {
      this.entry.value = UiState.success(null);
      return;
    }
    if (this.entry.value.status === "error") this.entry.value = UiState.loading;
    this.viewModelScope.launch(async (signal) => {
      try {
        const post = await this.posts.find(this.id, signal);
        if (!signal.aborted) this.entry.value = UiState.success(post && this.store.track(post));
      } catch (error) {
        if (!signal.aborted && this.entry.value.status !== "success") this.entry.value = UiState.error(error);
      }
    });
  }
}
